package com.shreejal.exchange.repository;

import com.shreejal.exchange.model.Asset;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.model.Wallet;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BalanceRepository extends JpaRepository<Balance, Long> {

    Optional<Balance> findByWalletAndAsset(Wallet wallet, Asset asset);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Balance b WHERE b.wallet = :wallet AND b.asset = :asset")
    Optional<Balance> findByWalletAndAssetForUpdate(
            @Param("wallet") Wallet wallet,
            @Param("asset") Asset asset);

    @Query("SELECT b FROM Balance b JOIN FETCH b.asset WHERE b.wallet.user.id = :userId")
    List<Balance> findByWalletUserId(@Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Balance b WHERE b.wallet.user.id = :userId")
    List<Balance> findByWalletUserIdForUpdate(@Param("userId") Long userId);

    /**
     * All balance rows for one wallet. Used by AccountService to build
     * a complete balance response without N+1.
     */
    List<Balance> findAllByWallet(Wallet wallet);
}