package com.example.thepoliticalface.api;

import lombok.Data;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Document(collection = "subscriptions")

public class SubscriptionRecord {

    @Id
    private String id;
    private String ownerEmail;
    private String representativeId;
    private String planId;
    private String planCode;
    private int amountInRupees;

    private String razorpayOrderId;

    @Indexed(unique = true)
    private String razorpayPaymentId;

    private String paymentStatus; // "PAID"
    private Instant paidAt;
    private Instant expiresAt;
}
