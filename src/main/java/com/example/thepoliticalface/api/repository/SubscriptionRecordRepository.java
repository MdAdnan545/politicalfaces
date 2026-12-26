package com.example.thepoliticalface.api.repository;


import com.example.thepoliticalface.api.SubscriptionRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface SubscriptionRecordRepository extends MongoRepository<SubscriptionRecord, String> {
    Optional<SubscriptionRecord> findByRazorpayPaymentId(String razorpayPaymentId);
    Optional<SubscriptionRecord> findTopByOwnerEmailOrderByExpiresAtDesc(String ownerEmail);
}