package com.shreejal.exchange.service;

import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.AssetRepository;
import com.shreejal.exchange.repository.TransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SignupBonusServiceTest {

    @Mock
    private BalanceService balanceService;

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private TransactionRepository transactionRepository;

    private SignupBonusService signupBonusService;

    private User user;
    private Wallet wallet;
    private Asset btc;
    private Asset usdt;

    @BeforeEach
    void setUp() {
        signupBonusService = new SignupBonusService(balanceService, assetRepository, transactionRepository);
        ReflectionTestUtils.setField(signupBonusService, "enabled", true);

        user = new User();
        user.setId(10L);
        user.setUsername("bonus_user");

        wallet = new Wallet();
        wallet.setId(20L);
        wallet.setUser(user);

        btc = new Asset();
        btc.setId(1L);
        btc.setSymbol("BTC");

        usdt = new Asset();
        usdt.setId(2L);
        usdt.setSymbol("USDT");
    }

    @Test
    @DisplayName("grantIfEnabled credits BTC and USDT and records audit transactions")
    void grantIfEnabled_CreditsBalancesAndRecordsTransactions() {
        when(assetRepository.findBySymbol("BTC")).thenReturn(Optional.of(btc));
        when(assetRepository.findBySymbol("USDT")).thenReturn(Optional.of(usdt));

        signupBonusService.grantIfEnabled(user, wallet);

        verify(balanceService, times(1)).credit(eq(wallet), eq(btc), any(BigDecimal.class));
        verify(balanceService, times(1)).credit(eq(wallet), eq(usdt), any(BigDecimal.class));

        ArgumentCaptor<Transaction> txCaptor = ArgumentCaptor.forClass(Transaction.class);
        verify(transactionRepository, times(2)).save(txCaptor.capture());

        var savedTxs = txCaptor.getAllValues();
        assertEquals(2, savedTxs.size());
        for (Transaction tx : savedTxs) {
            assertEquals(TransactionType.SIGNUP_BONUS, tx.getTransactionType());
            assertEquals("SIGNUP", tx.getReferenceType());
            assertEquals(10L, tx.getReferenceId());
        }
    }

    @Test
    @DisplayName("grantIfEnabled does nothing when disabled")
    void grantIfEnabled_WhenDisabled_Skips() {
        ReflectionTestUtils.setField(signupBonusService, "enabled", false);

        signupBonusService.grantIfEnabled(user, wallet);

        verify(assetRepository, never()).findBySymbol(any());
        verify(balanceService, never()).credit(any(), any(), any());
        verify(transactionRepository, never()).save(any());
    }
}
