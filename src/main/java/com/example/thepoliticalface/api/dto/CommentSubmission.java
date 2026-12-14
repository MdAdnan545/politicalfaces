package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentSubmission(@NotBlank @Size(max = 1200) String body) {
}
