package com.example.thepoliticalface.api;

import java.time.Instant;
import java.util.List;

public record Representative(
		String id,
		String name,
		String title,
		String party,
		String state,
		String district,
		String constituency,
		String municipality,
		String ward,
		String photoUrl,
		String status,
		String bio,
		String publicContact,
		List<String> previousRoles,
		List<String> education,
		List<String> intendedContests,
		int citizenPoints,
		int complaintsRaised,
		int complaintsAddressed,
		List<String> badges,
		Instant updatedAt,
		String partyLogoUrl) {



}
