package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

import java.util.List;

public record ProfileSubmission(
		@NotBlank @Size(max = 160) String name,
		@Size(max = 500) String photoUrl,
		@NotBlank @Size(max = 100) String state,
		@NotBlank @Size(max = 100) String district,
		@Size(max = 120) String constituency,
		@Size(max = 120) String municipality,
		@Size(max = 120) String ward,
		@NotBlank @Size(max = 120) String office,
		@Size(max = 120) String party,
		@NotBlank @Size(max = 20) String status,
		@Size(max = 3000) String bio,
		@Size(max = 254) String publicContact,
		@Size(max = 20) List<@Size(max = 160) String> previousRoles,
		@Size(max = 20) List<@Size(max = 160) String> education,
		@Size(max = 20) List<@Size(max = 160) String> intendedContests,
		@Min(0) @Max(100000000) int citizenPoints,
		@Min(0) @Max(100000000) int complaintsRaised,
		@Min(0) @Max(100000000) int complaintsAddressed,
		@Size(max = 20) List<@Size(max = 80) String> badges,
		@NotNull @AssertTrue Boolean accuracyConfirmed) {
}
