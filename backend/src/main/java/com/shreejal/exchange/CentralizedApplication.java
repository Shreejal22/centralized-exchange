package com.shreejal.exchange;

import com.shreejal.exchange.model.Asset;
import com.shreejal.exchange.model.Balance;
import com.shreejal.exchange.model.TradingPair;
import com.shreejal.exchange.model.User;
import com.shreejal.exchange.model.Wallet;
import com.shreejal.exchange.repository.AssetRepository;
import com.shreejal.exchange.repository.BalanceRepository;
import com.shreejal.exchange.repository.TradingPairRepository;
import com.shreejal.exchange.repository.UserRepository;
import com.shreejal.exchange.repository.WalletRepository;
import com.shreejal.exchange.config.ContractProperties;
import com.shreejal.exchange.config.ExchangeProperties;
import com.shreejal.exchange.config.Web3Properties;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties({ExchangeProperties.class, ContractProperties.class, Web3Properties.class})
public class CentralizedApplication {

	public static void main(String[] args) {
		SpringApplication.run(CentralizedApplication.class, args);
	}

	@Bean
	public CommandLineRunner initTestData(
			UserRepository userRepository,
			WalletRepository walletRepository,
			AssetRepository assetRepository,
			TradingPairRepository tradingPairRepository,
			BalanceRepository balanceRepository,
			PlatformTransactionManager transactionManager
	) {
		return args -> {
			try {
				new TransactionTemplate(transactionManager).execute(status -> {
					Asset btc = assetRepository.findBySymbol("BTC").orElseGet(() -> {
						Asset a = new Asset();
						a.setSymbol("BTC");
						a.setName("Bitcoin");
						return assetRepository.save(a);
					});

					Asset usdt = assetRepository.findBySymbol("USDT").orElseGet(() -> {
						Asset a = new Asset();
						a.setSymbol("USDT");
						a.setName("Tether");
						return assetRepository.save(a);
					});

					tradingPairRepository.findBySymbol("BTC_USDT").orElseGet(() -> {
						TradingPair p = new TradingPair();
						p.setSymbol("BTC_USDT");
						p.setBaseAsset(btc);
						p.setQuoteAsset(usdt);
						return tradingPairRepository.save(p);
					});

					seedUser("testuser", "test@example.com", userRepository, walletRepository, balanceRepository, btc, usdt);
					seedUser("testuser2", "test2@example.com", userRepository, walletRepository, balanceRepository, btc, usdt);
					seedUser("user1", "user1@example.com", userRepository, walletRepository, balanceRepository, btc, usdt, new BigDecimal("100.00"), BigDecimal.ZERO);
					seedUser("user2", "user2@example.com", userRepository, walletRepository, balanceRepository, btc, usdt, new BigDecimal("200.00"), BigDecimal.ZERO);
					seedUser("user3", "user3@example.com", userRepository, walletRepository, balanceRepository, btc, usdt, new BigDecimal("300.00"), BigDecimal.ZERO);
					seedUser("user4", "user4@example.com", userRepository, walletRepository, balanceRepository, btc, usdt, new BigDecimal("400.00"), BigDecimal.ZERO);
					return null;
				});
			} catch (Exception e) {
				org.slf4j.LoggerFactory.getLogger(CentralizedApplication.class)
						.warn("Seed test data initialization encountered an issue (safe to ignore if already seeded): {}", e.getMessage());
			}
		};
	}

	private void seedUser(
			String username,
			String email,
			UserRepository userRepository,
			WalletRepository walletRepository,
			BalanceRepository balanceRepository,
			Asset btc,
			Asset usdt
	) {
		seedUser(username, email, userRepository, walletRepository, balanceRepository, btc, usdt, new BigDecimal("100000.00"), new BigDecimal("10.00"));
	}

	private void seedUser(
			String username,
			String email,
			UserRepository userRepository,
			WalletRepository walletRepository,
			BalanceRepository balanceRepository,
			Asset btc,
			Asset usdt,
			BigDecimal usdtBalance,
			BigDecimal btcBalance
	) {
		User user = userRepository.findByUsername(username).orElseGet(() -> {
			User u = new User();
			u.setUsername(username);
			u.setEmail(email);
			u.setPasswordHash("$2a$10$dummyhashformmbot0000000000000000000000000000000000000");
			return userRepository.save(u);
		});

		Wallet wallet = walletRepository.findByUser_Id(user.getId()).orElseGet(() -> {
			Wallet w = new Wallet();
			w.setUser(user);
			return walletRepository.save(w);
		});

		balanceRepository.findByWalletAndAsset(wallet, usdt).ifPresentOrElse(b -> {
			if (b.getAvailable().compareTo(BigDecimal.ZERO) == 0 && b.getReserved().compareTo(BigDecimal.ZERO) == 0) {
				b.setAvailable(usdtBalance);
				balanceRepository.save(b);
			}
		}, () -> {
			Balance b = new Balance();
			b.setWallet(wallet);
			b.setAsset(usdt);
			b.setAvailable(usdtBalance);
			b.setReserved(BigDecimal.ZERO);
			balanceRepository.save(b);
		});

		balanceRepository.findByWalletAndAsset(wallet, btc).ifPresentOrElse(b -> {
			if (b.getAvailable().compareTo(BigDecimal.ZERO) == 0 && b.getReserved().compareTo(BigDecimal.ZERO) == 0) {
				b.setAvailable(btcBalance);
				balanceRepository.save(b);
			}
		}, () -> {
			Balance b = new Balance();
			b.setWallet(wallet);
			b.setAsset(btc);
			b.setAvailable(btcBalance);
			b.setReserved(BigDecimal.ZERO);
			balanceRepository.save(b);
		});
	}
}