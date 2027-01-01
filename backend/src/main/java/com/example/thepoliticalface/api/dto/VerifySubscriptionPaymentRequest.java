package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifySubscriptionPaymentRequest(
		@NotBlank String planId,
		@NotBlank String razorpayOrderId,
		@NotBlank String razorpayPaymentId,
		@NotBlank String razorpaySignature) {
}
