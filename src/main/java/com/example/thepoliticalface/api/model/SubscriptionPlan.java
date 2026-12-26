package com.example.thepoliticalface.api.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import lombok.Data;

    @Data
    @Document(collection = "subscription_plans")
    public class SubscriptionPlan {
        @Id
        private String id;
        private String code;          // e.g., "BASE_6M", "MID_1Y", "STD_3Y"
        private String name;          // e.g., "Base Subscription"
        private int durationMonths;   // 6, 12, 36
        private int amountInRupees;   // e.g., 499, 899, 1999
        private String description;
        private boolean active = true;
    }
