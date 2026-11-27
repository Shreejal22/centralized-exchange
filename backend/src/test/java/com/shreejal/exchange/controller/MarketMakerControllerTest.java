package com.shreejal.exchange.controller;

import com.shreejal.exchange.service.MarketMakerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.util.Map;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class MarketMakerControllerTest {

    @Mock
    private MarketMakerService marketMakerService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        MarketMakerController controller = new MarketMakerController(marketMakerService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    @DisplayName("GET /api/market-maker/status returns current operational metrics")
    void getStatus_ReturnsOk() throws Exception {
        when(marketMakerService.getStatus()).thenReturn(Map.of(
                "running", true,
                "symbol", "BTC_USDT",
                "midPrice", new BigDecimal("64500.00"),
                "totalQuotesPlaced", 120
        ));

        mockMvc.perform(get("/api/market-maker/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.running").value(true))
                .andExpect(jsonPath("$.symbol").value("BTC_USDT"))
                .andExpect(jsonPath("$.midPrice").value(64500.00))
                .andExpect(jsonPath("$.totalQuotesPlaced").value(120));
    }

    @Test
    @DisplayName("POST /api/market-maker/start starts the daemon")
    void start_ReturnsOk() throws Exception {
        when(marketMakerService.getStatus()).thenReturn(Map.of("running", true));

        mockMvc.perform(post("/api/market-maker/start"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.running").value(true));

        verify(marketMakerService).start();
    }

    @Test
    @DisplayName("POST /api/market-maker/stop stops the daemon")
    void stop_ReturnsOk() throws Exception {
        when(marketMakerService.getStatus()).thenReturn(Map.of("running", false));

        mockMvc.perform(post("/api/market-maker/stop"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.running").value(false));

        verify(marketMakerService).stop();
    }

    @Test
    @DisplayName("POST /api/market-maker/step triggers a manual quoting step")
    void step_ReturnsOk() throws Exception {
        when(marketMakerService.step()).thenReturn(Map.of(
                "symbol", "BTC_USDT",
                "quotesPlaced", 10,
                "takerTradeExecuted", true
        ));

        mockMvc.perform(post("/api/market-maker/step"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.symbol").value("BTC_USDT"))
                .andExpect(jsonPath("$.quotesPlaced").value(10))
                .andExpect(jsonPath("$.takerTradeExecuted").value(true));

        verify(marketMakerService).step();
    }
}
