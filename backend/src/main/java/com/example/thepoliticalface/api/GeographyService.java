package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.BoundaryDocument;
import com.example.thepoliticalface.api.repository.BoundaryRepository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.ObjectReader;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.BiConsumer;

@Service
public class GeographyService {

	private static final Set<String> LEVELS = Set.of("STATE", "DISTRICT", "CONSTITUENCY", "MUNICIPALITY", "WARD");
	private static final String SBM_WARDS_URL = "https://data.bharatlas.com/boundaries/sbm-wards/SBM_Wards.geojson";
	private static final String SBM_WARDS_SOURCE_URL = "https://bharatlas.com/view/sbm_wards";
	private static final String SBM_WARDS_LICENSE = "CC0-1.0; credit SBM Urban and DataMeet";
	private static final long MAX_SBM_FILE_BYTES = 350L * 1024 * 1024;
	private static final int IMPORT_BATCH_SIZE = 250;
	private static final int MAX_FILE_BYTES = 25 * 1024 * 1024;
	private static final int MAX_FEATURES = 5000;
	private static final int MAX_VERTICES_PER_FEATURE = 100_000;
	private static final int MAX_SBM_VERTICES_PER_FEATURE = 200_000;

	private final BoundaryRepository boundaries;
	private final ObjectMapper objectMapper;
	private final ObjectReader streamingFeatureReader;
	@Value("${app.geography.sbm-wards-file:data/SBM_Wards.geojson}")
	private String sbmWardsFilePath;
	private volatile List<SbmWardEntry> localSbmWards = List.of();
	private volatile Path localSbmWardsSource;
	private volatile boolean sbmWardIndexLoaded;
	private final HttpClient httpClient = HttpClient.newBuilder()
			.connectTimeout(Duration.ofSeconds(20))
			.followRedirects(HttpClient.Redirect.NEVER)
			.build();

	public GeographyService(BoundaryRepository boundaries, ObjectMapper objectMapper) {
		this.boundaries = boundaries;
		this.objectMapper = objectMapper;
		this.streamingFeatureReader = objectMapper.readerFor(JsonNode.class)
				.without(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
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

	public AdministrativeLocation locate(double latitude, double longitude) {
		if (!Double.isFinite(latitude) || !Double.isFinite(longitude)
				|| latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide valid finite latitude and longitude coordinates.");
		}
		ensureLocalSbmWardIndexLoaded();
		List<BoundaryDocument> matches = boundaries.findContainingPoint(
						new org.springframework.data.mongodb.core.geo.GeoJsonPoint(longitude, latitude)).stream()
				.filter(boundary -> localSbmWardsSource == null || !"WARD".equals(boundary.level)
						|| boundary.code == null || !boundary.code.startsWith("sbm-ward:"))
				.sorted(Comparator.comparing((BoundaryDocument boundary) -> boundary.level)
						.thenComparing(boundary -> boundary.code))
				.collect(java.util.stream.Collectors.toCollection(ArrayList::new));
		BoundaryDocument localWard = findLocalSbmWard(latitude, longitude);
		if (localWard != null && matches.stream().noneMatch(boundary -> "WARD".equals(boundary.level)
				&& boundary.code != null && boundary.code.startsWith("sbm-ward:"))) {
			matches.add(localWard);
		}
		Map<String, BoundaryDocument> byCode = new HashMap<>();
		matches.forEach(boundary -> byCode.put(boundary.code, boundary));
		List<String> deepestFirst = List.of("WARD", "MUNICIPALITY", "CONSTITUENCY", "DISTRICT", "STATE");
		BoundaryDocument leaf = null;
		for (String level : deepestFirst) {
			leaf = matches.stream().filter(boundary -> level.equals(boundary.level)).findFirst().orElse(null);
			if (leaf != null) break;
		}
		Map<String, BoundaryDocument> hierarchy = new HashMap<>();
		for (BoundaryDocument boundary = leaf; boundary != null; boundary = byCode.get(boundary.parentCode)) {
			hierarchy.putIfAbsent(boundary.level, boundary);
		}
		return new AdministrativeLocation(
				firstReference(hierarchy.get("STATE"), leaf, "STATE"),
				firstReference(hierarchy.get("DISTRICT"), leaf, "DISTRICT"),
				reference(hierarchy.get("CONSTITUENCY")),
				firstReference(hierarchy.get("MUNICIPALITY"), leaf, "MUNICIPALITY"),
				reference(hierarchy.get("WARD")));
	}

	private AdministrativeLocation.BoundaryReference firstReference(BoundaryDocument hierarchyBoundary,
			BoundaryDocument leaf, String level) {
		if (hierarchyBoundary != null) return reference(hierarchyBoundary);
		if (leaf == null) return null;
		return switch (level) {
			case "STATE" -> metadataReference(leaf.stateCode, leaf.stateName, "sbm-state:");
			case "DISTRICT" -> metadataReference(leaf.districtCode, leaf.districtName, "sbm-district:");
			case "MUNICIPALITY" -> metadataReference(leaf.municipalityCode, leaf.municipalityName, "sbm-ulb:");
			default -> null;
		};
	}

	private AdministrativeLocation.BoundaryReference metadataReference(String code, String name, String prefix) {
		return code == null || code.isBlank() || name == null || name.isBlank()
				? null : new AdministrativeLocation.BoundaryReference(prefix + code, name);
	}

	static boolean pointInGeometry(Map<String, Object> geometry, double longitude, double latitude) {
		Object type = geometry.get("type");
		Object coordinates = geometry.get("coordinates");
		if ("Polygon".equals(type)) return pointInPolygon(coordinates, longitude, latitude);
		if ("MultiPolygon".equals(type) && coordinates instanceof List<?> polygons) {
			return polygons.stream().anyMatch(polygon -> pointInPolygon(polygon, longitude, latitude));
		}
		return false;
	}

	private static boolean pointInPolygon(Object coordinates, double longitude, double latitude) {
		if (!(coordinates instanceof List<?> rings) || rings.isEmpty()
				|| !pointInRing(rings.get(0), longitude, latitude)) return false;
		for (int index = 1; index < rings.size(); index++) {
			if (pointInRing(rings.get(index), longitude, latitude)) return false;
		}
		return true;
	}

	private static boolean pointInRing(Object value, double longitude, double latitude) {
		if (!(value instanceof List<?> ring) || ring.size() < 4) return false;
		boolean inside = false;
		double previousLongitude = Double.NaN;
		double previousLatitude = Double.NaN;
		double firstLongitude = Double.NaN;
		double firstLatitude = Double.NaN;
		for (Object item : ring) {
			if (!(item instanceof List<?> position) || position.size() < 2
					|| !(position.get(0) instanceof Number lon) || !(position.get(1) instanceof Number lat)) return false;
			double currentLongitude = lon.doubleValue();
			double currentLatitude = lat.doubleValue();
			if (Double.isNaN(firstLongitude)) {
				firstLongitude = currentLongitude;
				firstLatitude = currentLatitude;
			}
			if (!Double.isNaN(previousLongitude)) {
				if (onSegment(longitude, latitude, previousLongitude, previousLatitude, currentLongitude, currentLatitude)) {
					return true;
				}
				if ((currentLatitude > latitude) != (previousLatitude > latitude)
						&& longitude < (previousLongitude - currentLongitude)
								* (latitude - currentLatitude) / (previousLatitude - currentLatitude) + currentLongitude) {
					inside = !inside;
				}
			}
			previousLongitude = currentLongitude;
			previousLatitude = currentLatitude;
		}
		if (onSegment(longitude, latitude, previousLongitude, previousLatitude, firstLongitude, firstLatitude)) return true;
		if ((firstLatitude > latitude) != (previousLatitude > latitude)
				&& longitude < (previousLongitude - firstLongitude) * (latitude - firstLatitude)
						/ (previousLatitude - firstLatitude) + firstLongitude) {
			inside = !inside;
		}
		return inside;
	}

	private static boolean onSegment(double x, double y, double x1, double y1, double x2, double y2) {
		double cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
		double tolerance = 1e-10;
		return Math.abs(cross) <= tolerance && x >= Math.min(x1, x2) - tolerance
				&& x <= Math.max(x1, x2) + tolerance && y >= Math.min(y1, y2) - tolerance
				&& y <= Math.max(y1, y2) + tolerance;
	}

	private AdministrativeLocation.BoundaryReference reference(BoundaryDocument boundary) {
		return boundary == null ? null : new AdministrativeLocation.BoundaryReference(boundary.code, boundary.name);
	}

	public SbmWardImportResult importSbmWards(String importedBy,
			BiConsumer<Integer, Integer> progress) throws IOException, InterruptedException {
		Path dataFile = Path.of(sbmWardsFilePath).toAbsolutePath().normalize();
		Files.createDirectories(dataFile.getParent());
		if (!Files.exists(dataFile)) downloadSbmWardFile(dataFile);
		try (InputStream input = Files.newInputStream(dataFile)) {
			return importSbmGeoJson(input, importedBy, progress, dataFile);
		} catch (tools.jackson.core.JacksonException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
					"The local ward dataset is not valid GeoJSON.", exception);
		}
	}

	SbmWardImportResult importSbmGeoJson(InputStream input, String importedBy,
			BiConsumer<Integer, Integer> progress) throws IOException {
		return importSbmGeoJson(input, importedBy, progress, null);
	}

	SbmWardImportResult importSbmGeoJson(InputStream input, String importedBy,
			BiConsumer<Integer, Integer> progress, Path sourceFile) throws IOException {
		Instant importedAt = Instant.now();
		Set<String> sourceIds = new HashSet<>();
		List<SbmWardEntry> batch = new ArrayList<>(IMPORT_BATCH_SIZE);
		List<SbmWardEntry> indexedWards = new ArrayList<>();
		int processed = 0;
		int imported = 0;
		int skipped = 0;
		boolean featuresFound = false;
		boolean featureCollectionType = false;
		try (JsonParser parser = objectMapper.tokenStreamFactory().createParser(input)) {
			if (parser.nextToken() != JsonToken.START_OBJECT) {
				throw invalidSbmGeoJson();
			}
			while (parser.nextToken() != JsonToken.END_OBJECT) {
				String field = parser.currentName();
				if (field == null || parser.nextToken() == null) throw invalidSbmGeoJson();
				if ("type".equals(field)) {
					featureCollectionType = "FeatureCollection".equals(parser.getValueAsString());
					continue;
				}
				if (!"features".equals(field)) {
					parser.skipChildren();
					continue;
				}
				if (parser.currentToken() != JsonToken.START_ARRAY) throw invalidSbmGeoJson();
				featuresFound = true;
				while (parser.nextToken() != JsonToken.END_ARRAY) {
					if (parser.currentToken() != JsonToken.START_OBJECT) throw invalidSbmGeoJson();
					long featureStart = parser.currentTokenLocation().getByteOffset();
					JsonNode feature = streamingFeatureReader.readValue(parser);
					long featureEnd = parser.currentLocation().getByteOffset();
					processed++;
					String status = text(feature.get("properties"), "status").trim();
					if (!"APPROVED".equalsIgnoreCase(status)) {
						skipped++;
					} else {
						BoundaryDocument ward = parseSbmWardFeature(feature, importedBy, importedAt);
						if (!sourceIds.add(ward.code)) {
							throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
									"The ward dataset contains duplicate feature identifiers.");
						}
						batch.add(indexEntry(ward, featureStart, featureEnd));
						if (batch.size() >= IMPORT_BATCH_SIZE) {
							indexedWards.addAll(batch);
							imported += batch.size();
							batch.clear();
							progress.accept(processed, imported);
						}
					}
				}
			}
		}
		if (!featureCollectionType || !featuresFound || processed == 0) throw invalidSbmGeoJson();
		if (!batch.isEmpty()) {
			indexedWards.addAll(batch);
			imported += batch.size();
		}
		localSbmWards = List.copyOf(indexedWards);
		localSbmWardsSource = sourceFile;
		sbmWardIndexLoaded = true;
		progress.accept(processed, imported);
		return new SbmWardImportResult(processed, imported, skipped);
	}

	private void downloadSbmWardFile(Path dataFile) throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder(URI.create(SBM_WARDS_URL))
				.timeout(Duration.ofMinutes(20))
				.header("Accept", "application/geo+json, application/json")
				.header("User-Agent", "ThePoliticalFace/1.0 (ward-boundary-import)")
				.GET()
				.build();
		HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
		if (response.statusCode() != 200) {
			try (InputStream ignored = response.body()) {
				throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
						"Ward dataset download returned HTTP " + response.statusCode() + ".");
			}

		}
		long contentLength = response.headers().firstValueAsLong("Content-Length").orElse(-1);
		if (contentLength > MAX_SBM_FILE_BYTES) {
			try (InputStream ignored = response.body()) {
				throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Ward dataset exceeded the 350 MiB download limit.");
			}
		}
		Path temporaryFile = Files.createTempFile(dataFile.getParent(), "SBM_Wards-", ".geojson.tmp");
		try {
			try (InputStream input = new SizeLimitedInputStream(response.body(), MAX_SBM_FILE_BYTES)) {
				Files.copy(input, temporaryFile, StandardCopyOption.REPLACE_EXISTING);
			}
			try {
				Files.move(temporaryFile, dataFile, StandardCopyOption.ATOMIC_MOVE);
			} catch (AtomicMoveNotSupportedException exception) {
				Files.move(temporaryFile, dataFile, StandardCopyOption.REPLACE_EXISTING);
			}
		} finally {
			Files.deleteIfExists(temporaryFile);
		}
	}

	private void ensureLocalSbmWardIndexLoaded() {
		if (sbmWardIndexLoaded) return;
		synchronized (this) {
			if (sbmWardIndexLoaded) return;
			if (sbmWardsFilePath == null) {
				sbmWardIndexLoaded = true;
				return;
			}
			Path dataFile = Path.of(sbmWardsFilePath).toAbsolutePath().normalize();
			if (!Files.isRegularFile(dataFile)) {
				sbmWardIndexLoaded = true;
				return;
			}
			try (InputStream input = Files.newInputStream(dataFile)) {
				importSbmGeoJson(input, "local-file", (rows, imported) -> {}, dataFile);
			} catch (IOException exception) {
				throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
						"Could not load local ward boundaries from " + dataFile + ".", exception);
			}
		}
	}

	private SbmWardEntry indexEntry(BoundaryDocument ward, long featureStart, long featureEnd) {
		double[] bounds = {Double.POSITIVE_INFINITY, Double.POSITIVE_INFINITY,
				Double.NEGATIVE_INFINITY, Double.NEGATIVE_INFINITY};
		collectBounds(ward.geometry.get("coordinates"), bounds);
		ward.geometry = null;
		return new SbmWardEntry(ward, bounds[0], bounds[1], bounds[2], bounds[3],
				featureStart, featureEnd);
	}

	private void collectBounds(Object value, double[] bounds) {
		if (value instanceof List<?> position && position.size() >= 2
				&& position.get(0) instanceof Number longitude && position.get(1) instanceof Number latitude) {
			bounds[0] = Math.min(bounds[0], longitude.doubleValue());
			bounds[1] = Math.min(bounds[1], latitude.doubleValue());
			bounds[2] = Math.max(bounds[2], longitude.doubleValue());
			bounds[3] = Math.max(bounds[3], latitude.doubleValue());
			return;
		}
		if (value instanceof List<?> items) {
			for (Object item : items) collectBounds(item, bounds);
		}
	}

	private BoundaryDocument findLocalSbmWard(double latitude, double longitude) {
		for (SbmWardEntry entry : localSbmWards) {
			if (longitude >= entry.minLongitude && longitude <= entry.maxLongitude
					&& latitude >= entry.minLatitude && latitude <= entry.maxLatitude) {
				BoundaryDocument candidate = readLocalSbmWard(entry);
				if (candidate != null && pointInGeometry(candidate.geometry, longitude, latitude)) {
					return candidate;
				}
			}
		}
		return null;
	}

	private BoundaryDocument readLocalSbmWard(SbmWardEntry entry) {
		if (localSbmWardsSource == null || entry.featureStart < 0 || entry.featureEnd <= entry.featureStart) {
			return null;
		}
		long featureSize = entry.featureEnd - entry.featureStart;
		if (featureSize > Integer.MAX_VALUE) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
					"An indexed ward feature exceeds the supported local file size.");
		}
		byte[] featureBytes = new byte[(int) featureSize];
		try (RandomAccessFile file = new RandomAccessFile(localSbmWardsSource.toFile(), "r")) {
			file.seek(entry.featureStart);
			file.readFully(featureBytes);
			JsonNode feature = objectMapper.readTree(featureBytes);
			return parseSbmWardFeature(feature, "local-file", Instant.now());
		} catch (IOException exception) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
					"Could not read the matching ward from the local data file.", exception);
		}
	}

	private record SbmWardEntry(BoundaryDocument boundary, double minLongitude, double minLatitude,
			double maxLongitude, double maxLatitude, long featureStart, long featureEnd) {}

	BoundaryDocument parseSbmWardFeature(JsonNode feature, String importedBy, Instant importedAt) {
		JsonNode properties = feature == null ? null : feature.get("properties");
		JsonNode geometry = feature == null ? null : feature.get("geometry");
		if (!"Feature".equals(textValue(feature, "type"))
				|| !"APPROVED".equalsIgnoreCase(textValue(properties, "status").trim())) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The ward dataset contains an invalid approved feature.");
		}
		String objectId = textValue(properties, "objectid").trim();
		String stateCode = textValue(properties, "statecode").trim();
		String stateName = textValue(properties, "statename").trim();
		String ulbCode = textValue(properties, "ulbcode").trim();
		String ulbName = textValue(properties, "ulbname").trim();
		String wardName = textValue(properties, "wardname").trim();
		String wardNumber = textValue(properties, "wardcode").trim();
		if (objectId.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
					"The ward dataset contains an approved feature without a stable identifier.");
		}
		if (wardName.isBlank() && wardNumber.isBlank()) {
			String remark = textValue(properties, "remark").trim();
			wardName = remark.matches("(?i)^ward\\s+\\S+.*") ? remark : "Ward boundary " + objectId;
		}
		String geometryType = textValue(geometry, "type");
		JsonNode coordinates = geometry == null ? null : geometry.get("coordinates");
		if (!Set.of("Polygon", "MultiPolygon").contains(geometryType)
				|| coordinates == null || !coordinates.isArray()) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
					"The ward dataset contains an approved feature without polygon geometry.");
		}
		int vertices = countAndValidateCoordinates(coordinates, 0);
		if (vertices < 4 || vertices > MAX_SBM_VERTICES_PER_FEATURE) {
			throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
					"An approved ward polygon exceeds the supported coordinate limit.");
		}
		BoundaryDocument document = new BoundaryDocument();
		document.code = "sbm-ward:" + objectId;
		document.name = formatWardName(wardNumber, wardName);
		document.level = "WARD";
		document.stateCode = stateCode;
		document.stateName = stateName;
		document.districtCode = textValue(properties, "districtcode").trim();
		document.districtName = textValue(properties, "districtname").trim();
		document.municipalityCode = ulbCode;
		document.municipalityName = ulbName;
		document.geometry = geometryValue(geometry);
		document.sourceUrl = SBM_WARDS_SOURCE_URL;
		document.license = SBM_WARDS_LICENSE;
		document.importedBy = importedBy;
		document.importedAt = importedAt;
		return document;
	}

	private static String textValue(JsonNode node, String field) {
		JsonNode value = node == null ? null : node.get(field);
		return value == null || value.isNull() ? "" : value.asText("");
	}

	private static int countAndValidateCoordinates(JsonNode node, int depth) {
		if (depth > 8) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Ward polygon coordinate nesting is invalid.");
		if (node.isArray() && node.size() >= 2 && node.get(0).isNumber() && node.get(1).isNumber()) {
			double longitude = node.get(0).asDouble(Double.NaN);
			double latitude = node.get(1).asDouble(Double.NaN);
			if (!Double.isFinite(longitude) || !Double.isFinite(latitude) || longitude < -180 || longitude > 180
					|| latitude < -90 || latitude > 90) {
				throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Ward polygon coordinates are invalid.");
			}
			return 1;
		}
		int count = 0;
		for (JsonNode child : node) {
			count += countAndValidateCoordinates(child, depth + 1);
			if (count > MAX_SBM_VERTICES_PER_FEATURE) return count;
		}
		return count;
	}

	private Map<String, Object> geometryValue(JsonNode geometry) {
		return objectMapper.convertValue(geometry, new TypeReference<>() {});
	}

	private static String formatWardName(String number, String name) {
		if (number.isBlank()) return name;
		String label = "Ward " + number;
		if (name.isBlank() || name.equalsIgnoreCase(label) || name.matches("(?i)ward\\s+" + java.util.regex.Pattern.quote(number))) {
			return label;
		}
		return label + " - " + name;
	}

	private ResponseStatusException invalidSbmGeoJson() {
		return new ResponseStatusException(HttpStatus.BAD_GATEWAY,
				"The downloaded ward dataset is not a GeoJSON FeatureCollection.");
	}

	private static final class SizeLimitedInputStream extends java.io.FilterInputStream {
		private final long maximumBytes;
		private long bytesRead;

		private SizeLimitedInputStream(InputStream input, long maximumBytes) {
			super(input);
			this.maximumBytes = maximumBytes;
		}

		@Override
		public int read() throws IOException {
			int value = super.read();
			if (value != -1) checkLimit(1);
			return value;
		}

		@Override
		public int read(byte[] buffer, int offset, int length) throws IOException {
			int read = super.read(buffer, offset, length);
			if (read > 0) checkLimit(read);
			return read;
		}

		private void checkLimit(int count) throws IOException {
			bytesRead += count;
			if (bytesRead > maximumBytes) throw new IOException("Ward dataset exceeded the 350 MiB import limit.");
		}
	}

	public record SbmWardImportResult(int rowsSeen, int imported, int skipped) {}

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
