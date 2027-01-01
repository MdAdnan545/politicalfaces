package com.example.thepoliticalface.api.dto;

import java.time.Instant;

public record AdminRemovedProfileView(
		String profileId,
		String profileName,
		String accountEmail,
		String reason,
		String removedByAccountId,
		Instant removedAt) {
}
