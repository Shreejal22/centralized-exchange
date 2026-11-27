package com.shreejal.exchange.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "contract")
public class ContractProperties {

    private PoRRegistry poRRegistry = new PoRRegistry();
    private HotWallet hotWallet = new HotWallet();
    private ColdVault coldVault = new ColdVault();

    public PoRRegistry getPoRRegistry() {
        return poRRegistry;
    }

    public void setPoRRegistry(PoRRegistry poRRegistry) {
        this.poRRegistry = poRRegistry;
    }

    public HotWallet getHotWallet() {
        return hotWallet;
    }

    public void setHotWallet(HotWallet hotWallet) {
        this.hotWallet = hotWallet;
    }

    public ColdVault getColdVault() {
        return coldVault;
    }

    public void setColdVault(ColdVault coldVault) {
        this.coldVault = coldVault;
    }

    public static class PoRRegistry {
        private String address;

        public String getAddress() {
            return address;
        }

        public void setAddress(String address) {
            this.address = address;
        }
    }

    public static class HotWallet {
        private String address;

        public String getAddress() {
            return address;
        }

        public void setAddress(String address) {
            this.address = address;
        }
    }

    public static class ColdVault {
        private String address;

        public String getAddress() {
            return address;
        }

        public void setAddress(String address) {
            this.address = address;
        }
    }
}
