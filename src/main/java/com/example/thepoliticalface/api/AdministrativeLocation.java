package com.example.thepoliticalface.api;

public record AdministrativeLocation(
		BoundaryReference state,
		BoundaryReference district,
		BoundaryReference constituency,
		BoundaryReference municipality,
		BoundaryReference ward) {
	public record BoundaryReference(String code, String name) {}
}
