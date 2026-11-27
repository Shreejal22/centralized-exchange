package com.shreejal.exchange.dto.por;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProofItem {
    private String position; // "left" or "right"
    private BufferData data;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BufferData {
        private String type = "Buffer";
        private List<Integer> data;
    }
}
