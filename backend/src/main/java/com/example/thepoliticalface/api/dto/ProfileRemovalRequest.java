package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProfileRemovalRequest(
		@NotBlank @Size(max = 500) String reason) {
}
