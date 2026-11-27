package com.shreejal.exchange.service;

import com.shreejal.exchange.exception.BalanceNotFoundException;
import com.shreejal.exchange.exception.InsufficientBalanceException;
import com.shreejal.exchange.exception.InvalidAmountException;
import com.shreejal.exchange.model.Asset;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.model.Wallet;
import com.shreejal.exchange.repository.BalanceRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class BalanceService {

    private final BalanceRepository balanceRepository;

    public BalanceService(BalanceRepository balanceRepository) {
        this.balanceRepository = balanceRepository;
    }

    // ---------- read side ----------

    @Transactional(readOnly = true)
    public Balance getBalance(Wallet wallet, Asset asset) {
        return balanceRepository.findByWalletAndAsset(wallet, asset)
                .orElseThrow(() -> new BalanceNotFoundException(
                        "Balance not found for wallet=" + wallet.getId()
                                + ", asset=" + asset.getSymbol()));
    }

    // ---------- provisioning ----------

    /**
     * Ensures a zeroed balance row exists for (wallet, asset). Idempotent,
     * and safe under concurrent calls thanks to the unique constraint on
     * (wallet_id, asset_id) plus the catch-and-requery fallback.
     */
    @Transactional
    public Balance initialise(Wallet wallet, Asset asset) {
        if (wallet == null || asset == null) {
            throw new IllegalArgumentException("Wallet and asset are required");
        }
        return balanceRepository.findByWalletAndAsset(wallet, asset)
                .orElseGet(() -> createSafely(wallet, asset));
    }

    private Balance createSafely(Wallet wallet, Asset asset) {
        try {
            Balance b = new Balance();
            b.setWallet(wallet);
            b.setAsset(asset);
            b.setAvailable(BigDecimal.ZERO);
            b.setReserved(BigDecimal.ZERO);
            return balanceRepository.saveAndFlush(b);
        } catch (DataIntegrityViolationException e) {
            // Lost a race — another thread created it. Re-read and return it.
            return balanceRepository.findByWalletAndAsset(wallet, asset)
                    .orElseThrow(() -> new IllegalStateException(
                            "Balance creation conflict but row not found", e));
        }
    }

    // ---------- write side ----------

    @Transactional
    public Balance credit(Wallet wallet, Asset asset, BigDecimal amount) {
        requirePositive(amount);
        Balance balance = balanceRepository.findByWalletAndAsset(wallet, asset)
                .orElseGet(() -> initialise(wallet, asset));
        balance.setAvailable(balance.getAvailable().add(amount));
        return balanceRepository.save(balance);
    }

    @Transactional
    public Balance debit(Wallet wallet, Asset asset, BigDecimal amount) {
        requirePositive(amount);
        Balance balance = require(wallet, asset);
        if (balance.getAvailable().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient " + asset.getSymbol()
                            + ": requested " + amount
                            + ", available " + balance.getAvailable());
        }
        balance.setAvailable(balance.getAvailable().subtract(amount));
        return balanceRepository.save(balance);
    }

    /**
     * Moves funds from available -> reserved.
     * Used when an order is placed and the balance is committed to it.
     */
    @Transactional
    public void lock(Wallet wallet, Asset asset, BigDecimal amount) {
        requirePositive(amount);
        Balance balance = require(wallet, asset);
        if (balance.getAvailable().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient available " + asset.getSymbol()
                            + ": requested " + amount
                            + ", available " + balance.getAvailable());
        }
        balance.setAvailable(balance.getAvailable().subtract(amount));
        balance.setReserved(balance.getReserved().add(amount));
        balanceRepository.save(balance);
    }

    /**
     * Moves funds from reserved -> available. Cancellation path.
     */
    @Transactional
    public void unlock(Wallet wallet, Asset asset, BigDecimal amount) {
        requirePositive(amount);
        Balance balance = require(wallet, asset);
        if (balance.getReserved().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient reserved " + asset.getSymbol()
                            + ": requested " + amount
                            + ", reserved " + balance.getReserved());
        }
        balance.setReserved(balance.getReserved().subtract(amount));
        balance.setAvailable(balance.getAvailable().add(amount));
        balanceRepository.save(balance);
    }

    /**
     * Removes reserved funds entirely (settlement: trade filled).
     * Funds leave the wallet — they are no longer available OR reserved.
     */
    @Transactional
    public void consumeReserved(Wallet wallet, Asset asset, BigDecimal amount) {
        requirePositive(amount);
        Balance balance = require(wallet, asset);
        if (balance.getReserved().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient reserved " + asset.getSymbol()
                            + " for settlement: requested " + amount
                            + ", reserved " + balance.getReserved());
        }
        balance.setReserved(balance.getReserved().subtract(amount));
        balanceRepository.save(balance);
    }

    // ---------- helpers ----------

    private void requirePositive(BigDecimal amount) {
        if (amount == null || amount.signum() <= 0) {
            throw new InvalidAmountException("Amount must be positive: " + amount);
        }
    }

    private Balance require(Wallet wallet, Asset asset) {
        return balanceRepository.findByWalletAndAsset(wallet, asset)
                .orElseThrow(() -> new BalanceNotFoundException(
                        "Balance not found for wallet=" + wallet.getId()
                                + ", asset=" + asset.getSymbol()));
    }
}