package com.example.thepoliticalface.api.service;


import com.example.thepoliticalface.api.AuthService;
import com.example.thepoliticalface.api.MongoMediaService;
import com.example.thepoliticalface.api.SubscriptionRecord;
import com.example.thepoliticalface.api.dto.ProfileSubmission;
import com.example.thepoliticalface.api.dto.VerifyRepresentativeProfileRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.model.SubscriptionPlan;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import com.example.thepoliticalface.api.repository.SubscriptionPlanRepository;
import com.example.thepoliticalface.api.repository.SubscriptionRecordRepository;
import com.razorpay.Utils;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
public class SubscriptionService {

    private final SubscriptionPlanRepository planRepo;
    private final SubscriptionRecordRepository subscriptionRepo;
    private final RepresentativeRepository representatives;
    private final AuthService authService;
    private final MongoMediaService mediaService;
    private final String razorpayKeySecret;

    public SubscriptionService(
            SubscriptionPlanRepository planRepo,
            SubscriptionRecordRepository subscriptionRepo,
            RepresentativeRepository representatives,
            AuthService authService,
            MongoMediaService mediaService,
            @Value("wPAZ4fzJRdT8eQ0WO2KBcXjq") String razorpayKeySecret) {
        this.planRepo = planRepo;
        this.subscriptionRepo = subscriptionRepo;
        this.representatives = representatives;
        this.authService = authService;
        this.mediaService = mediaService;
        this.razorpayKeySecret = razorpayKeySecret;
    }

    public Map<String, Object> verifySignatureAndSaveProfile(
            String accountId,
            VerifyRepresentativeProfileRequest req) {

        AccountDocument account = authService.requireAccount(accountId);
        if (req == null || req.profile() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile payload is required.");
        }

        // 1. Verify Razorpay signature
        JSONObject options = new JSONObject();
        options.put("razorpay_order_id", safe(req.razorpayOrderId()));
        options.put("razorpay_payment_id", safe(req.razorpayPaymentId()));
        options.put("razorpay_signature", safe(req.razorpaySignature()));

        boolean valid;
        try {
            valid = Utils.verifyPaymentSignature(options, razorpayKeySecret);
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Signature verification failed.");
        }
        if (!valid) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Razorpay payment signature.");
        }

        // 2. Prevent duplicate processing on retries
        SubscriptionRecord existing = subscriptionRepo
                .findByRazorpayPaymentId(req.razorpayPaymentId())
                .orElse(null);

        if (existing != null) {
            if (!Objects.equals(existing.getOwnerEmail(), account.email)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Payment ID already used by another account.");
            }
            return Map.of(
                    "message", "Payment already verified. Profile is in review.",
                    "alreadyProcessed", true,
                    "subscriptionExpiresAt", existing.getExpiresAt()
            );
        }

        // 3. Load active plan
        SubscriptionPlan plan = planRepo.findById(safe(req.planId()))
                .filter(SubscriptionPlan::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or inactive plan."));

        // 4. Validate & save RepresentativeDocument (same logic as ProfileController.submitProfile)
        ProfileSubmission submission = req.profile();
        if (!Set.of("Serving", "Former").contains(submission.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be Serving or Former.");
        }
        if (submission.photoUrl() != null && !submission.photoUrl().isBlank()
                && !mediaService.ownsMedia(account.id, submission.photoUrl())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile photo must be uploaded through the media service.");
        }

        RepresentativeDocument profile = representatives.findByAccountId(account.id).orElseGet(() -> {
            RepresentativeDocument created = new RepresentativeDocument();
            created.id = UUID.randomUUID().toString();
            created.accountId = account.id;
            created.reviewStatus = "PENDING";
            return created;
        });

        if (profile.pendingRevision != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A profile update is already waiting for review.");
        }

        if (!"APPROVED".equals(profile.reviewStatus)) {
            apply(submission, profile);
        } else {
            profile.pendingRevision = submission;
        }
        profile.reviewStatus = "APPROVED".equals(profile.reviewStatus) ? "APPROVED" : "PENDING";
        profile.reviewNote = null;
        profile.updatedAt = Instant.now();
        representatives.save(profile);

        // 5. Save subscription audit record
        Instant now = Instant.now();
        Instant baseExpiry = subscriptionRepo.findTopByOwnerEmailOrderByExpiresAtDesc(account.email)
                .map(SubscriptionRecord::getExpiresAt)
                .filter(exp -> exp != null && exp.isAfter(now))
                .orElse(now);

        SubscriptionRecord sub = new SubscriptionRecord();
        sub.setOwnerEmail(account.email);
        sub.setRepresentativeId(profile.id);
        sub.setPlanId(plan.getId());
        sub.setPlanCode(plan.getCode());
        sub.setAmountInRupees(plan.getAmountInRupees());
        sub.setRazorpayOrderId(req.razorpayOrderId());
        sub.setRazorpayPaymentId(req.razorpayPaymentId());
        sub.setPaymentStatus("PAID");
        sub.setPaidAt(now);
        sub.setExpiresAt(baseExpiry.plus(plan.getDurationMonths() * 30L, ChronoUnit.DAYS));
        subscriptionRepo.save(sub);

        return Map.of(
                "status", "PENDING",
                "message", "Payment verified. Profile submitted for administrator review.",
                "alreadyProcessed", false,
                "profileId", profile.id,
                "subscriptionExpiresAt", sub.getExpiresAt()
        );
    }

    private void apply(ProfileSubmission submission, RepresentativeDocument profile) {
        profile.name = submission.name().trim();
        profile.photoUrl = blankToNull(submission.photoUrl());
        profile.state = submission.state().trim();
        profile.district = submission.district().trim();
        profile.constituency = blankToNull(submission.constituency());
        profile.municipality = blankToNull(submission.municipality());
        profile.ward = blankToNull(submission.ward());
        profile.office = submission.office().trim();
        profile.party = blankToNull(submission.party());
        profile.status = submission.status().trim();
        profile.bio = blankToNull(submission.bio());
        profile.publicContact = blankToNull(submission.publicContact());
        profile.previousRoles = submission.previousRoles() == null ? List.of() : submission.previousRoles();
        profile.education = submission.education() == null ? List.of() : submission.education();
        profile.intendedContests = submission.intendedContests() == null ? List.of() : submission.intendedContests();
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}