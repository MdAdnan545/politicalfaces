package com.example.thepoliticalface.api.dto;

public record AccountMeResponse(
		String email,
		String role,
		String status,
		String stateCode,
		String stateName,
		String districtCode,
		String districtName,
		String constituencyCode,
		String constituencyName,
		String municipalityCode,
		String municipalityName,
		String wardCode,
		String wardName) {
}
