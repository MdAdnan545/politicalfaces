package com.example.thepoliticalface.api;
import com.example.thepoliticalface.api.dto.VerifyRepresentativeProfileRequest;
import com.example.thepoliticalface.api.model.SubscriptionPlan;
import com.example.thepoliticalface.api.repository.SubscriptionPlanRepository;
import com.example.thepoliticalface.api.service.SubscriptionService;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import jakarta.validation.Valid;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
@CrossOrigin(origins = "http://localhost:5173")

public class SubscriptionController {

    private final SubscriptionPlanRepository planRepo;
    private final SubscriptionService subscriptionService;

    @Value("rzp_live_TTXGfztWOI8ljx")
    private String razorpayKeyId;

    @Value("wPAZ4fzJRdT8eQ0WO2KBcXjq")
    private String razorpayKeySecret;

    public SubscriptionController(
            SubscriptionPlanRepository planRepo,
            SubscriptionService subscriptionService) {
        this.planRepo = planRepo;
        this.subscriptionService = subscriptionService;
    }

    @PostMapping("/plans")
    public ResponseEntity<SubscriptionPlan> createPlan(@RequestBody SubscriptionPlan plan) {
        return ResponseEntity.ok(planRepo.save(plan));
    }

    @GetMapping("/plans")
    public ResponseEntity<List<SubscriptionPlan>> getPlans() {
        return ResponseEntity.ok(planRepo.findByActiveTrueOrderByDurationMonthsAsc());
    }

    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(@RequestBody Map<String, String> payload) {
        try {
            String planId = payload.get("planId");
            SubscriptionPlan plan = planRepo.findById(planId)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid plan ID"));

            RazorpayClient razorpay = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", plan.getAmountInRupees() * 100);
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "rcpt_" + System.currentTimeMillis());

            Order order = razorpay.orders.create(orderRequest);
            Object amountObj = order.get("amount");
            Object idObj = order.get("id");
            Object currencyObj = order.get("currency");

            return ResponseEntity.ok(Map.of(
                    "orderId", idObj != null ? idObj.toString() : "",
                    "amount", amountObj != null ? amountObj : (plan.getAmountInRupees() * 100),
                    "currency", currencyObj != null ? currencyObj.toString() : "INR",
                    "keyId", razorpayKeyId
            ));
        } catch (Exception e) {
            e.printStackTrace(); // Shows the exact Razorpay / MongoDB error in console
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Order creation failed"));

        }
    }

    @PostMapping("/verify-and-submit-profile")
    public ResponseEntity<?> verifyAndSubmitProfile(
            @Valid @RequestBody VerifyRepresentativeProfileRequest req,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(
                subscriptionService.verifySignatureAndSaveProfile(jwt.getSubject(), req)
        );
    }
}
