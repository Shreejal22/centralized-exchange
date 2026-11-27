package com.shreejal.exchange.contract;

import org.web3j.abi.TypeReference;
import org.web3j.abi.datatypes.Function;
import org.web3j.abi.datatypes.generated.Bytes32;
import org.web3j.abi.datatypes.generated.Uint256;
import org.web3j.crypto.Credentials;
import org.web3j.protocol.Web3j;
import org.web3j.protocol.core.RemoteFunctionCall;
import org.web3j.protocol.core.methods.response.TransactionReceipt;
import org.web3j.tx.Contract;
import org.web3j.tx.TransactionManager;
import org.web3j.tx.gas.ContractGasProvider;

import java.math.BigInteger;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/**
 * Web3j Smart Contract wrapper for PoRRegistry.
 */
public class PoRRegistry extends Contract {

    public static final String BINARY = "";

    public static final String FUNC_PUBLISHROOT = "publishRoot";
    public static final String FUNC_LATESTROOT = "latestRoot";
    public static final String FUNC_TOTALASSETS = "totalAssets";
    public static final String FUNC_TOTALLIABILITIES = "totalLiabilities";

    protected PoRRegistry(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, credentials, contractGasProvider);
    }

    protected PoRRegistry(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        super(BINARY, contractAddress, web3j, transactionManager, contractGasProvider);
    }

    public static PoRRegistry load(String contractAddress, Web3j web3j, Credentials credentials, ContractGasProvider contractGasProvider) {
        return new PoRRegistry(contractAddress, web3j, credentials, contractGasProvider);
    }

    public static PoRRegistry load(String contractAddress, Web3j web3j, TransactionManager transactionManager, ContractGasProvider contractGasProvider) {
        return new PoRRegistry(contractAddress, web3j, transactionManager, contractGasProvider);
    }

    public RemoteFunctionCall<TransactionReceipt> publishRoot(byte[] newRoot, BigInteger assets, BigInteger liabilities) {
        Function function = new Function(
                FUNC_PUBLISHROOT,
                Arrays.asList(new Bytes32(newRoot), new Uint256(assets), new Uint256(liabilities)),
                Collections.emptyList()
        );
        return executeRemoteCallTransaction(function);
    }

    public RemoteFunctionCall<byte[]> latestRoot() {
        Function function = new Function(
                FUNC_LATESTROOT,
                Collections.emptyList(),
                List.of(new TypeReference<Bytes32>() {})
        );
        return executeRemoteCallSingleValueReturn(function, byte[].class);
    }

    public RemoteFunctionCall<BigInteger> totalAssets() {
        Function function = new Function(
                FUNC_TOTALASSETS,
                Collections.emptyList(),
                List.of(new TypeReference<Uint256>() {})
        );
        return executeRemoteCallSingleValueReturn(function, BigInteger.class);
    }

    public RemoteFunctionCall<BigInteger> totalLiabilities() {
        Function function = new Function(
                FUNC_TOTALLIABILITIES,
                Collections.emptyList(),
                List.of(new TypeReference<Uint256>() {})
        );
        return executeRemoteCallSingleValueReturn(function, BigInteger.class);
    }
}
