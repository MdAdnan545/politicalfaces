package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.VerifySubscriptionPaymentRequest;
import com.example.thepoliticalface.api.model.SubscriptionPlan;
import com.example.thepoliticalface.api.repository.SubscriptionPlanRepository;
import com.example.thepoliticalface.api.service.SubscriptionService;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import jakarta.validation.Valid;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

	private final SubscriptionPlanRepository planRepo;
	private final SubscriptionService subscriptionService;
	private final String razorpayKeyId;
	private final String razorpayKeySecret;

	public SubscriptionController(
			SubscriptionPlanRepository planRepo,
			SubscriptionService subscriptionService,
			@Value("${razorpay.key-id}") String razorpayKeyId,
			@Value("${razorpay.key-secret}") String razorpayKeySecret) {
		this.planRepo = planRepo;
		this.subscriptionService = subscriptionService;
		this.razorpayKeyId = razorpayKeyId;
		this.razorpayKeySecret = razorpayKeySecret;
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
	public ResponseEntity<Map<String, Object>> createOrder(
			@RequestBody Map<String, String> payload,
			@AuthenticationPrincipal Jwt jwt)
			throws RazorpayException {
		if (razorpayKeyId.isBlank() || razorpayKeySecret.isBlank()) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Payment checkout is not configured.");
		}
		String planId = payload.get("planId");
		SubscriptionPlan plan = planRepo.findById(planId)
				.filter(SubscriptionPlan::isActive)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or inactive plan."));

		RazorpayClient razorpay = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
		JSONObject orderRequest = new JSONObject();
		orderRequest.put("amount", plan.getAmountInRupees() * 100);
		orderRequest.put("currency", "INR");
		orderRequest.put("receipt", "rcpt_" + System.currentTimeMillis());
		JSONObject notes = new JSONObject();
		notes.put("accountId", jwt.getSubject());
		notes.put("planId", plan.getId());
		orderRequest.put("notes", notes);
		Order order = razorpay.orders.create(orderRequest);
		return ResponseEntity.ok(Map.of(
				"orderId", order.get("id").toString(),
				"amount", order.get("amount"),
				"currency", order.get("currency").toString(),
				"keyId", razorpayKeyId));
	}

	@PostMapping("/verify-payment")
	public ResponseEntity<Map<String, Object>> verifyPayment(
			@Valid @RequestBody VerifySubscriptionPaymentRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		return ResponseEntity.ok(subscriptionService.verifyAndActivate(jwt.getSubject(), request));
	}
}
