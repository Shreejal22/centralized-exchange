package com.shreejal.exchange.controller;

import com.shreejal.exchange.dto.BalancesResponse;
import com.shreejal.exchange.dto.DepositRequest;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.security.UserPrincipal;
import com.shreejal.exchange.service.AccountService;
import com.shreejal.exchange.service.DepositService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/account")
public class AccountController {

    private final AccountService accountService;
    private final DepositService depositService;

    public AccountController(AccountService accountService, DepositService depositService) {
        this.accountService = accountService;
        this.depositService = depositService;
    }

    @GetMapping("/balances")
    public BalancesResponse balances(
            @AuthenticationPrincipal UserPrincipal me,
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @RequestParam(value = "userId", required = false) Long paramUserId
    ) {
        Long userId = (me != null) ? me.getId() : (xUserId != null ? xUserId : (paramUserId != null ? paramUserId : 1L));
        return accountService.getBalances(userId);
    }

    @PostMapping("/deposit")
    public ResponseEntity<Balance> deposit(
            @RequestHeader(value = "X-User-Id", required = false) Long xUserId,
            @AuthenticationPrincipal UserPrincipal me,
            @RequestBody DepositRequest req
    ) {
        Long userId = (xUserId != null) ? xUserId : (me != null ? me.getId() : 1L);
        String key = (req.idempotencyKey() != null && !req.idempotencyKey().isBlank())
                ? req.idempotencyKey()
                : UUID.randomUUID().toString();
        Balance balance = depositService.deposit(userId, req.symbol(), req.amount(), key);
        return ResponseEntity.ok(balance);
    }
}