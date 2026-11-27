package com.shreejal.exchange.service;

import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.AssetRepository;
import com.shreejal.exchange.repository.TransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class SignupBonusService {

    private static final Logger log = LoggerFactory.getLogger(SignupBonusService.class);

    private final BalanceService balanceService;
    private final AssetRepository assets;
    private final TransactionRepository transactions;

    @Value("${app.signup-bonus.enabled:true}")
    private boolean enabled;

    private static final BigDecimal INITIAL_BTC = new BigDecimal("0.50000000");
    private static final BigDecimal INITIAL_USDT = new BigDecimal("10000.00000000");

    public SignupBonusService(
            BalanceService balanceService,
            AssetRepository assets,
            TransactionRepository transactions
    ) {
        this.balanceService = balanceService;
        this.assets = assets;
        this.transactions = transactions;
    }

    @Transactional
    public void grantIfEnabled(User user, Wallet wallet) {
        if (!enabled) {
            return;
        }
        grant(user, wallet, "BTC", INITIAL_BTC);
        grant(user, wallet, "USDT", INITIAL_USDT);
    }

    private void grant(User user, Wallet wallet, String symbol, BigDecimal amount) {
        Asset asset = assets.findBySymbol(symbol)
                .orElseThrow(() -> new IllegalStateException(symbol + " asset not seeded - run asset migration"));

        balanceService.credit(wallet, asset, amount);

        Transaction tx = new Transaction();
        tx.setTransactionType(TransactionType.SIGNUP_BONUS);
        tx.setReferenceType("SIGNUP");
        tx.setReferenceId(user.getId());
        tx.setDescription("Signup bonus: " + amount.toPlainString() + " " + symbol);
        transactions.save(tx);
        log.info("Granted signup bonus of {} {} to user {}", amount, symbol, user.getUsername());
    }
}
