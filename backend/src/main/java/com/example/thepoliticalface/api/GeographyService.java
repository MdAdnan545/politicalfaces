package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.BoundaryDocument;
import com.example.thepoliticalface.api.repository.BoundaryRepository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class GeographyService {

	private static final Set<String> LEVELS = Set.of("STATE", "DISTRICT", "CONSTITUENCY", "MUNICIPALITY", "WARD");
	private static final int MAX_FILE_BYTES = 25 * 1024 * 1024;
	private static final int MAX_FEATURES = 5000;
	private static final int MAX_VERTICES_PER_FEATURE = 100_000;

	private final BoundaryRepository boundaries;
	private final ObjectMapper objectMapper;

	public GeographyService(BoundaryRepository boundaries, ObjectMapper objectMapper) {
		this.boundaries = boundaries;
		this.objectMapper = objectMapper;
	}

	public List<Map<String, Object>> children(String parentCode, String level) {
		List<BoundaryDocument> results;
		if (parentCode != null && !parentCode.isBlank()) {
			results = boundaries.findByParentCodeOrderByNameAsc(parentCode);
		} else if (level != null && LEVELS.contains(level.toUpperCase(Locale.ROOT))) {
			results = boundaries.findByLevelOrderByNameAsc(level.toUpperCase(Locale.ROOT));
		} else {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a supported administrative level or parent code.");
		}
		return results.stream().map(this::toFeature).toList();
	}

	public int importGeoJson(MultipartFile file, String sourceUrl, String license, String importedBy) throws IOException {
		if (file.isEmpty() || file.getSize() > MAX_FILE_BYTES) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GeoJSON imports must be between 1 byte and 25 MB.");
		}
		if (sourceUrl == null || !isHttpsUrl(sourceUrl) || license == null || license.isBlank() || license.length() > 200) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide the source's HTTPS URL and license.");
		}

		JsonNode root;
		try (var input = file.getInputStream()) {
			root = objectMapper.readTree(input);
		} catch (IOException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The uploaded boundary file is not valid GeoJSON.", exception);
		}
		JsonNode features = root == null || !"FeatureCollection".equals(text(root, "type")) ? null : root.get("features");
		if (features == null || !features.isArray() || features.isEmpty() || features.size() > MAX_FEATURES) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Upload a GeoJSON FeatureCollection containing 1 to 5,000 features.");
		}

		Instant importedAt = Instant.now();
		List<BoundaryDocument> documents = new ArrayList<>(features.size());
		Set<String> uploadedCodes = new java.util.HashSet<>();
		for (JsonNode feature : features) {
			BoundaryDocument document = parseFeature(feature, sourceUrl, license, importedBy, importedAt);
			if (!uploadedCodes.add(document.code)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each boundary code must be unique in the uploaded file.");
			}
			documents.add(document);
		}
		for (BoundaryDocument document : documents) {
			if (document.parentCode != null && !uploadedCodes.contains(document.parentCode)
					&& !boundaries.existsById(document.parentCode)) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
						"Parent boundary code '" + document.parentCode + "' does not exist in this import or the directory.");
			}
		}
		boundaries.saveAll(documents);
		return documents.size();
	}

	private BoundaryDocument parseFeature(JsonNode feature, String sourceUrl, String license, String importedBy, Instant importedAt) {
		if (!"Feature".equals(text(feature, "type"))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Every GeoJSON feature must have type Feature.");
		}
		JsonNode properties = feature.get("properties");
		String code = text(properties, "code");
		String name = text(properties, "name");
		String level = text(properties, "level").toUpperCase(Locale.ROOT);
		if (code.isBlank() || code.length() > 120 || name.isBlank() || name.length() > 160 || !LEVELS.contains(level)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Every feature needs a stable code, name, and supported level.");
		}
		String parentCode = text(properties, "parentCode");
		if ("STATE".equals(level) && !parentCode.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "State boundaries cannot have a parent code.");
		}
		JsonNode geometry = feature.get("geometry");
		String geometryType = text(geometry, "type");
		JsonNode coordinates = geometry == null ? null : geometry.get("coordinates");
		if (!Set.of("Polygon", "MultiPolygon").contains(geometryType) || coordinates == null || !coordinates.isArray()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Boundary geometry must be a Polygon or MultiPolygon.");
		}
		int vertices = validateCoordinates(coordinates, 0);
		if (vertices < 4 || vertices > MAX_VERTICES_PER_FEATURE) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each boundary must contain between 4 and 100,000 coordinate pairs.");
		}
		BoundaryDocument document = new BoundaryDocument();
		document.code = code.trim();
		document.name = name.trim();
		document.level = level;
		document.parentCode = parentCode.isBlank() ? null : parentCode.trim();
		document.geometry = objectMapper.convertValue(geometry, new TypeReference<>() {});
		document.sourceUrl = sourceUrl.trim();
		document.license = license.trim();
		document.importedBy = importedBy;
		document.importedAt = importedAt;
		return document;
	}

	private int validateCoordinates(JsonNode node, int depth) {
		if (depth > 8) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GeoJSON coordinate nesting is invalid.");
		if (node.isArray() && node.size() >= 2 && node.get(0).isNumber() && node.get(1).isNumber()) {
			double longitude = node.get(0).asDouble(Double.NaN);
			double latitude = node.get(1).asDouble(Double.NaN);
			if (!Double.isFinite(longitude) || !Double.isFinite(latitude) || longitude < -180 || longitude > 180
					|| latitude < -90 || latitude > 90) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "GeoJSON coordinates must be finite longitude/latitude pairs.");
			}
			return 1;
		}
		int count = 0;
		for (JsonNode child : node) {
			count += validateCoordinates(child, depth + 1);
			if (count > MAX_VERTICES_PER_FEATURE) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A boundary exceeds the coordinate limit.");
			}
		}
		return count;
	}

	private Map<String, Object> toFeature(BoundaryDocument document) {
		return Map.of("type", "Feature", "id", document.code, "geometry", document.geometry,
				"properties", Map.of("code", document.code, "name", document.name, "level", document.level,
						"parentCode", document.parentCode == null ? "" : document.parentCode));
	}

	private String text(JsonNode node, String field) {
		JsonNode value = node == null ? null : node.get(field);
		return value == null || value.isNull() ? "" : value.asText("");
	}

	private boolean isHttpsUrl(String value) {
		try {
			URI uri = URI.create(value);
			return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
					&& uri.getUserInfo() == null && uri.getFragment() == null;
		} catch (IllegalArgumentException exception) {
			return false;
		}
	}
}
