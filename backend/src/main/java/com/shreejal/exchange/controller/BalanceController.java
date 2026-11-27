package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.BalanceResponse;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.repository.BalanceRepository;
import com.shreejal.exchange.security.UserPrincipal;
import com.shreejal.exchange.service.WalletService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/balances")
public class BalanceController {

    private final BalanceRepository balanceRepository;
    private final WalletService walletService;

    public BalanceController(BalanceRepository balanceRepository, WalletService walletService) {
        this.balanceRepository = balanceRepository;
        this.walletService = walletService;
    }

    @GetMapping
    public ResponseEntity<List<BalanceResponse>> getBalances(
            @AuthenticationPrincipal UserPrincipal me,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId
    ) {
        Long userId = (xUserId != null) ? xUserId : (paramUserId != null ? paramUserId : (me != null ? me.getId() : 1L));

        walletService.getOrCreateWallet(userId);
        List<Balance> balances = balanceRepository.findByWalletUserId(userId);

        List<BalanceResponse> response = balances.stream()
                .map(b -> new BalanceResponse(
                        b.getAsset().getSymbol(),
                        b.getAvailable(),
                        b.getReserved(),
                        b.getAvailable().add(b.getReserved())
                ))
                .toList();

        return ResponseEntity.ok(response);
    }
}