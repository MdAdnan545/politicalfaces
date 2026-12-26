package com.example.thepoliticalface.api.repository;


import com.example.thepoliticalface.api.Representative;
import com.example.thepoliticalface.api.model.SubscriptionPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionPlanRepository extends MongoRepository<SubscriptionPlan, String> {
    List<SubscriptionPlan> findByActiveTrueOrderByDurationMonthsAsc();

}
