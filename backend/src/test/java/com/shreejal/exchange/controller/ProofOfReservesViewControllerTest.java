package com.shreejal.exchange.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProofOfReservesViewControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void testVerifyPageForwarding() throws Exception {
        mockMvc.perform(get("/verify.html"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/verify.html"));

        mockMvc.perform(get("/verify"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/verify.html"));
    }

    @Test
    void testDashboardPageForwarding() throws Exception {
        mockMvc.perform(get("/dashboard.html"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/dashboard.html"));

        mockMvc.perform(get("/dashboard"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/dashboard.html"));
    }
}
