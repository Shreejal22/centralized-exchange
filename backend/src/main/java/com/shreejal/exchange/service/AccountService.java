package com.shreejal.exchange.service;

import com.shreejal.exchange.dto.BalancesResponse;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.repository.BalanceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AccountService {

    private final BalanceRepository balanceRepository;

    public AccountService(BalanceRepository balanceRepository) {
        this.balanceRepository = balanceRepository;
    }

    @Transactional(readOnly = true)
    public BalancesResponse getBalances(Long userId) {
        List<Balance> rows = balanceRepository.findByWalletUserId(userId);
        return BalancesResponse.from(rows);
    }
}