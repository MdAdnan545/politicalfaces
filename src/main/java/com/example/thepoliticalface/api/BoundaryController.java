package com.example.thepoliticalface.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public/boundaries")
public class BoundaryController {

	private final GeographyService geographyService;

	public BoundaryController(GeographyService geographyService) {
		this.geographyService = geographyService;
	}

	@GetMapping
	public Map<String, Object> boundaries(@RequestParam(required = false) String level,
			@RequestParam(required = false) String parentCode) {
		List<Map<String, Object>> features = geographyService.children(parentCode, level);
		return Map.of("type", "FeatureCollection", "features", features);
	}
}
