package com.example.thepoliticalface.api.service;

import com.example.thepoliticalface.api.AuthService;
import com.example.thepoliticalface.api.SubscriptionRecord;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.dto.VerifySubscriptionPaymentRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.SubscriptionPlan;
import com.example.thepoliticalface.api.repository.SubscriptionPlanRepository;
import com.example.thepoliticalface.api.repository.SubscriptionRecordRepository;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Objects;

@Service
public class SubscriptionService {

	private final SubscriptionPlanRepository planRepo;
	private final SubscriptionRecordRepository subscriptionRepo;
	private final AuthService authService;
	private final String razorpayKeyId;
	private final String razorpayKeySecret;

	public SubscriptionService(
			SubscriptionPlanRepository planRepo,
			SubscriptionRecordRepository subscriptionRepo,
			AuthService authService,
			@Value("${razorpay.key-id}") String razorpayKeyId,
			@Value("${razorpay.key-secret}") String razorpayKeySecret) {
		this.planRepo = planRepo;
		this.subscriptionRepo = subscriptionRepo;
		this.authService = authService;
		this.razorpayKeyId = razorpayKeyId;
		this.razorpayKeySecret = razorpayKeySecret;
	}

	public Map<String, Object> verifyAndActivate(String accountId, VerifySubscriptionPaymentRequest request) {
		AccountDocument account = authService.requireAccount(accountId);
		if (!"USER".equals(account.role) && !"REPRESENTATIVE".equals(account.role)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account cannot activate a representative subscription.");
		}
		SubscriptionPlan plan = planRepo.findById(request.planId())
				.filter(SubscriptionPlan::isActive)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or inactive plan."));

		if (razorpayKeyId.isBlank() || razorpayKeySecret.isBlank()) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Payment verification is not configured.");
		}
		JSONObject signatureData = new JSONObject();
		signatureData.put("razorpay_order_id", request.razorpayOrderId());
		signatureData.put("razorpay_payment_id", request.razorpayPaymentId());
		signatureData.put("razorpay_signature", request.razorpaySignature());
		try {
			if (!Utils.verifyPaymentSignature(signatureData, razorpayKeySecret)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay payment signature.");
			}
		} catch (ResponseStatusException exception) {
			throw exception;
		} catch (Exception exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Signature verification failed.");
		}

		try {
			RazorpayClient razorpay = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
			Order order = razorpay.orders.fetch(request.razorpayOrderId());
			Object notesValue = order.get("notes");
			if (!(notesValue instanceof JSONObject notes)
					|| !account.id.equals(notes.optString("accountId"))
					|| !plan.getId().equals(notes.optString("planId"))
					|| !"INR".equals(order.get("currency").toString())
					|| ((Number) order.get("amount")).intValue() != plan.getAmountInRupees() * 100
					|| !"paid".equals(order.get("status").toString())
					|| ((Number) order.get("amount_paid")).intValue() != plan.getAmountInRupees() * 100) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment does not match the selected plan.");
			}
		} catch (ResponseStatusException exception) {
			throw exception;
		} catch (RazorpayException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not confirm payment with Razorpay.");
		}

		SubscriptionRecord existing = subscriptionRepo
				.findByRazorpayPaymentId(request.razorpayPaymentId())
				.orElse(null);
		if (existing != null) {
			if (!Objects.equals(existing.getOwnerEmail(), account.email)
					|| !Objects.equals(existing.getRazorpayOrderId(), request.razorpayOrderId())) {
				throw new ResponseStatusException(HttpStatus.CONFLICT, "Payment ID already used by another account.");
			}
			LoginResponse auth = authService.promoteToRepresentative(account.id);
			return activatedResponse(auth, existing, true);
		}

		Instant now = Instant.now();
		Instant baseExpiry = subscriptionRepo.findTopByOwnerEmailOrderByExpiresAtDesc(account.email)
				.map(SubscriptionRecord::getExpiresAt)
				.filter(expiry -> expiry != null && expiry.isAfter(now))
				.orElse(now);

		SubscriptionRecord record = new SubscriptionRecord();
		record.setOwnerEmail(account.email);
		record.setPlanId(plan.getId());
		record.setPlanCode(plan.getCode());
		record.setAmountInRupees(plan.getAmountInRupees());
		record.setRazorpayOrderId(request.razorpayOrderId());
		record.setRazorpayPaymentId(request.razorpayPaymentId());
		record.setPaymentStatus("PAID");
		record.setPaidAt(now);
		record.setExpiresAt(baseExpiry.plus(plan.getDurationMonths() * 30L, ChronoUnit.DAYS));
		subscriptionRepo.save(record);
		LoginResponse auth = authService.promoteToRepresentative(account.id);

		return Map.of(
				"message", "Payment verified. Your representative account is active.",
				"alreadyProcessed", false,
				"subscriptionExpiresAt", record.getExpiresAt(),
				"accessToken", auth.accessToken(),
				"role", auth.role(),
				"status", auth.status());
	}

	private Map<String, Object> activatedResponse(LoginResponse auth, SubscriptionRecord record, boolean alreadyProcessed) {
		return Map.of(
				"message", "Payment already verified. Your representative account is active.",
				"alreadyProcessed", alreadyProcessed,
				"subscriptionExpiresAt", record.getExpiresAt(),
				"accessToken", auth.accessToken(),
				"role", auth.role(),
				"status", auth.status());
	}
}
