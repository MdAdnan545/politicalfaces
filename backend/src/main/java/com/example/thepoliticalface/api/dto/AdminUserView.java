package com.example.thepoliticalface.api.dto;

import java.time.Instant;

public record AdminUserView(
		String id,
		String email,
		String firstName,
		String lastName,
		String role,
		String status,
		Instant createdAt,
		String country,
		String city,
		String profileId,
		String profileName,
		boolean profileRemoved,
		String removalReason,
		Instant profileRemovedAt) {
}
