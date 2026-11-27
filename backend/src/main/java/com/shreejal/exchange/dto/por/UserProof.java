package com.shreejal.exchange.dto.por;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserProof {
    private String balanceStr;
    private List<ProofItem> proof;
}
