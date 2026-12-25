package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PostSubmission(
		@NotBlank @Size(max = 160) String title,
		@NotBlank @Size(max = 5000) String description,
		@NotBlank @Size(max = 80) String category,
		@Size(max = 8) List<@Size(max = 500) String> mediaUrls,
		@NotNull @AssertTrue Boolean accuracyConfirmed) {
}
