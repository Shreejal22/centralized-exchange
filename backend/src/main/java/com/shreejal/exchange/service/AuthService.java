package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.AuthResponse;
import com.shreejal.exchange.dto.LoginRequest;
import com.shreejal.exchange.dto.RegisterRequest;
import com.shreejal.exchange.exception.ConflictException;
import com.shreejal.exchange.model.*;
import com.shreejal.exchange.repository.AssetRepository;
import com.shreejal.exchange.repository.TransactionRepository;
import com.shreejal.exchange.repository.UserRepository;
import com.shreejal.exchange.security.JWTService;
import com.shreejal.exchange.security.UserPrincipal;
import jakarta.transaction.Transactional;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
@Service
public class AuthService {
    private static final BigDecimal INITIAL_BTC = new BigDecimal("1");
    private static final BigDecimal INITIAL_USDT = new BigDecimal("100000");
    private final UserRepository users;
    private final TransactionRepository transactions;
    private final AssetRepository assets;
    private final WalletService walletService;
    private final BalanceService balanceService;
    private final PasswordEncoder passwordEncoder;
    private final JWTService jwtService;
    private final AuthenticationManager authenticationManager;
    public AuthService(
            UserRepository users,
            TransactionRepository transactions,
            AssetRepository assets,
            WalletService walletService,
            BalanceService balanceService,
            PasswordEncoder passwordEncoder,
            JWTService jwtService,
            AuthenticationManager authenticationManager
    ) {
        this.users = users;
        this.transactions = transactions;
        this.assets = assets;
        this.walletService = walletService;
        this.balanceService = balanceService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (users.existsByUsername(req.username())) {
            throw new ConflictException("Username already taken");
        }
        if (users.existsByEmail(req.email())) {
            throw new ConflictException("Email already registered");
        }
        User user = new User();
        user.setUsername(req.username());
        user.setEmail(req.email());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.USER);
        users.save(user);
        Wallet wallet = walletService.getOrCreateWallet(user.getId());

        Asset btc = assets.findBySymbol("BTC")
                .orElseThrow(() -> new IllegalStateException("BTC asset not seeded"));

        Asset usdt = assets.findBySymbol("USDT")
                .orElseThrow(() -> new IllegalStateException("USDT asset not seeded"));


        balanceService.credit(wallet, btc, INITIAL_BTC);
        balanceService.credit(wallet, usdt, INITIAL_USDT);
        recordDeposit(user, "BTC", INITIAL_BTC);
        recordDeposit(user, "USDT", INITIAL_USDT);
        return buildAuthResponse(user);
    }
        private void recordDeposit(User user, String assetSymbol, BigDecimal amount) {
            Transaction tx = new Transaction();
            tx.setTransactionType(TransactionType.DEPOSIT);
            tx.setReferenceType("SIGNUP_BONUS");
            tx.setReferenceId(user.getId());
            tx.setDescription(
                    "Initial " + assetSymbol + " deposit: " + amount.toPlainString() + " " + assetSymbol
            );
            transactions.save(tx);
        }
    public AuthResponse login(LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.username(), req.password())
        );
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return buildAuthResponse(principal.getUser());

    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse("Bearer", token, jwtService.getExpirationMs() / 1000);
    }
}
