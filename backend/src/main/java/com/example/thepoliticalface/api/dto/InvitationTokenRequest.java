package com.example.thepoliticalface.api.dto;

import jakarta.validation.constraints.NotBlank;

public record InvitationTokenRequest(@NotBlank String token) {

}
