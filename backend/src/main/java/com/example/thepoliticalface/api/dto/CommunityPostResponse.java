package com.example.thepoliticalface.api.dto;

public record CommunityPostResponse(
		String id,
		String message,
		String wardCode,
		String wardName,
		String districtCode,
		String districtName) {
}
