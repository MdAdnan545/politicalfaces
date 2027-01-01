package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CommunityPostSubmission(
		@NotBlank @Size(max = 160) String title,
		@NotBlank @Size(max = 5000) String description,
		@NotBlank @Size(max = 80) String category,
		@Size(max = 8) List<@Size(max = 500) String> mediaUrls,
		@DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
		@DecimalMin("-180.0") @DecimalMax("180.0") Double longitude) {
}
