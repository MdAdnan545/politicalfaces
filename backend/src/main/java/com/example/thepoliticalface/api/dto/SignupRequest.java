package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;

public record SignupRequest(
		@NotBlank @Email @Size(max = 254) String email,
		@NotBlank @Size(min = 12, max = 72) String password,
		@NotBlank @Size(max = 100) String firstName,
		@NotBlank @Size(max = 100) String lastName,
		@NotBlank @Size(max = 100) String country,
		@NotBlank @Size(max = 120) String city,
		@DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
		@DecimalMin("-180.0") @DecimalMax("180.0") Double longitude) {
	public SignupRequest(String email, String password, String firstName, String lastName, String country, String city) {
		this(email, password, firstName, lastName, country, city, null, null);
	}
}
