package com.shreejal.exchange.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.http.HttpService;

@Slf4j
@Configuration
public class Web3Config {

    private static final String DEFAULT_DEV_KEY = "0000000000000000000000000000000000000000000000000000000000000001";
    private final Web3Properties web3Properties;

    public Web3Config(Web3Properties web3Properties) {
        this.web3Properties = web3Properties;
    }

    @Bean
    public Web3j web3j() {
        String rpc = (web3Properties.getRpcUrl() != null && !web3Properties.getRpcUrl().isBlank())
                ? web3Properties.getRpcUrl()
                : "https://ethereum-sepolia-rpc.publicnode.com";
        return Web3j.build(new HttpService(rpc));
    }

    @Bean
    public Credentials credentials() {
        String pk = web3Properties.getPrivateKey();
        if (pk == null || pk.isBlank() || pk.contains("replace") || pk.length() < 32) {
            log.warn("Web3 private key not configured or placeholder detected; using dev fallback key.");
            return Credentials.create(DEFAULT_DEV_KEY);
        }
        try {
            return Credentials.create(pk);
        } catch (Exception e) {
            log.warn("Invalid Web3 private key provided ('{}'). Falling back to dev fallback key.", e.getMessage());
            return Credentials.create(DEFAULT_DEV_KEY);
        }
    }
}