package com.example.thepoliticalface.api.dto;

    public record VerifyRepresentativeProfileRequest(
            String planId,
            String razorpayOrderId,
            String razorpayPaymentId,
            String razorpaySignature,
            ProfileSubmission profile
    ) {}

