package com.shreejal.exchange.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ProofOfReservesViewController {

    @GetMapping({"/verify", "/verify.html"})
    public String verifyPage() {
        return "forward:/verify.html";
    }

    @GetMapping({"/dashboard", "/dashboard.html"})
    public String dashboardPage() {
        return "forward:/dashboard.html";
    }
}
