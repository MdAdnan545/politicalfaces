package com.example.thepoliticalface.api;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/boundaries")
public class BoundaryImportController {

	private final GeographyService geographyService;
	private final BoundaryImportJobService importJobs;

	public BoundaryImportController(GeographyService geographyService, BoundaryImportJobService importJobs) {
		this.geographyService = geographyService;
		this.importJobs = importJobs;
	}

	@PostMapping("/import")
	public Map<String, Object> importBoundaries(@RequestParam("file") MultipartFile file,
			@RequestParam String sourceUrl, @RequestParam String license, @AuthenticationPrincipal Jwt jwt) throws IOException {
		int imported = geographyService.importGeoJson(file, sourceUrl, license, jwt.getSubject());
		return Map.of("imported", imported, "sourceUrl", sourceUrl, "license", license,
				"importedBy", jwt.getSubject());
	}

	@PostMapping("/import/bharatlas-sbm-wards")
	public ResponseEntity<BoundaryImportJobService.ImportJobSnapshot> importBharatlasWards(
			@AuthenticationPrincipal Jwt jwt) {
		return ResponseEntity.accepted().body(importJobs.start(jwt.getSubject()));
	}

	@GetMapping("/import/jobs/{jobId}")
	public BoundaryImportJobService.ImportJobSnapshot importJob(@PathVariable String jobId) {
		return importJobs.find(jobId);
	}
}
