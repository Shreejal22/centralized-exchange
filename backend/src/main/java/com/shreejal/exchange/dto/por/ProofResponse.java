package com.shreejal.exchange.dto.por;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProofResponse {
    private String user;
    private UserProof proof;
}
