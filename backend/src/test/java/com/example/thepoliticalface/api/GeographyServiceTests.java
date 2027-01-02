package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.BoundaryDocument;
import com.example.thepoliticalface.api.repository.BoundaryRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GeographyServiceTests {

	@Test
	void polygonResolutionRespectsInteriorRings() {
		Map<String, Object> polygon = Map.of(
				"type", "Polygon",
				"coordinates", List.of(
						ring(0, 0, 10, 0, 10, 10, 0, 10, 0, 0),
						ring(4, 4, 6, 4, 6, 6, 4, 6, 4, 4)));

		org.junit.jupiter.api.Assertions.assertTrue(GeographyService.pointInGeometry(polygon, 2, 2));
		org.junit.jupiter.api.Assertions.assertFalse(GeographyService.pointInGeometry(polygon, 5, 5));
		org.junit.jupiter.api.Assertions.assertFalse(GeographyService.pointInGeometry(polygon, 12, 5));
	}

	@Test
	void multipolygonResolutionAcceptsAnyComponent() {
		Map<String, Object> geometry = Map.of("type", "MultiPolygon", "coordinates", List.of(
				List.of(ring(0, 0, 1, 0, 1, 1, 0, 1, 0, 0)),
				List.of(ring(10, 10, 11, 10, 11, 11, 10, 11, 10, 10))));

		org.junit.jupiter.api.Assertions.assertTrue(GeographyService.pointInGeometry(geometry, 10.5, 10.5));
		org.junit.jupiter.api.Assertions.assertFalse(GeographyService.pointInGeometry(geometry, 5, 5));
	}

	@Test
	void locateReturnsImportedHierarchyAndLeavesMissingWardNull() {
		BoundaryRepository repository = mock(BoundaryRepository.class);
		when(repository.findContainingPoint(any()))
				.thenReturn(List.of(boundary("state", "STATE", null, 0, 0, 10, 10),
						boundary("district", "DISTRICT", "state", 1, 1, 9, 9)));
		GeographyService service = new GeographyService(repository, new ObjectMapper());

		AdministrativeLocation location = service.locate(1.5, 1.5);

		assertEquals("state", location.state().code());
		assertEquals("district", location.district().code());
		assertNull(location.ward());
	}

	@Test
	void importsApprovedSbmWardWithWardNumberAndAdministrativeMetadata() throws Exception {
		ObjectMapper objectMapper = new ObjectMapper();
		GeographyService service = new GeographyService(mock(BoundaryRepository.class), objectMapper);
		var feature = objectMapper.readTree("""
				{
				  "type": "Feature",
				  "properties": {
				    "objectid": 150615,
				    "status": "APPROVED",
				    "statecode": "29",
				    "statename": "Karnataka",
				    "districtcode": "563",
				    "districtname": "Uttarakannada",
				    "ulbcode": "900426",
				    "ulbname": "Jaali (Tp)",
				    "wardcode": "8",
				    "wardname": "Jali Dodmane"
				  },
				  "geometry": {
				    "type": "Polygon",
				    "coordinates": [[[74.5, 13.9], [74.6, 13.9], [74.6, 14.0], [74.5, 14.0], [74.5, 13.9]]]
				  }
				}
				""");

		BoundaryDocument ward = service.parseSbmWardFeature(feature, "admin-id", Instant.EPOCH);

		assertEquals("sbm-ward:150615", ward.code);
		assertEquals("Ward 8 - Jali Dodmane", ward.name);
		assertEquals("29", ward.stateCode);
		assertEquals("Karnataka", ward.stateName);
		assertEquals("900426", ward.municipalityCode);
		assertEquals("Jaali (Tp)", ward.municipalityName);
		assertEquals("CC0-1.0; credit SBM Urban and DataMeet", ward.license);
	}

	@Test
	void keepsApprovedGeometryWhenSourceLocationLabelsAreBlank() throws Exception {
		ObjectMapper objectMapper = new ObjectMapper();
		GeographyService service = new GeographyService(mock(BoundaryRepository.class), objectMapper);
		var feature = objectMapper.readTree("""
				{"type":"Feature","properties":{"objectid":34,"status":"APPROVED","statename":" ","ulbname":" ","wardname":"","wardcode":null},
				 "geometry":{"type":"Polygon","coordinates":[[[74,13],[75,13],[75,14],[74,14],[74,13]]]}}
				""");

		BoundaryDocument ward = service.parseSbmWardFeature(feature, "admin-id", Instant.EPOCH);

		assertEquals("sbm-ward:34", ward.code);
		assertEquals("Ward boundary 34", ward.name);
	}

	@Test
	void indexesApprovedSbmWardFeaturesLocallyWithoutWritingBoundariesToMongo() throws Exception {
		BoundaryRepository repository = mock(BoundaryRepository.class);
		when(repository.findContainingPoint(any())).thenReturn(List.of());
		GeographyService service = new GeographyService(repository, new ObjectMapper());
		String geoJson = """
				{"type":"FeatureCollection","features":[
				  {"type":"Feature","properties":{"objectid":1,"status":"APPROVED","statecode":"29","statename":"Karnataka","ulbcode":"7","ulbname":"Town","wardcode":"2","wardname":"Central"},"geometry":{"type":"Polygon","coordinates":[[[74,13],[75,13],[75,14],[74,14],[74,13]]]}},
				  {"type":"Feature","properties":{"objectid":2,"status":"OPEN"},"geometry":null}
				]}
				""";

		Path sourceFile = Files.createTempFile("sbm-wards-test-", ".geojson");
		GeographyService.SbmWardImportResult result;
		try {
			Files.writeString(sourceFile, geoJson, StandardCharsets.UTF_8);
			result = service.importSbmGeoJson(Files.newInputStream(sourceFile), "admin-id",
					(rows, imported) -> {}, sourceFile);
			AdministrativeLocation location = service.locate(13.5, 74.5);
			assertEquals("sbm-ward:1", location.ward().code());
			assertEquals("Karnataka", location.state().name());
		} finally {
			Files.deleteIfExists(sourceFile);
		}

		assertEquals(2, result.rowsSeen());
		assertEquals(1, result.imported());
		assertEquals(1, result.skipped());
	}

	@Test
	void locateUsesSbmMetadataWhenTheDatasetHasNoParentPolygons() {
		BoundaryDocument ward = boundary("sbm-ward:150615", "WARD", null, 0, 0, 10, 10);
		ward.name = "Ward 8 - Jali Dodmane";
		ward.stateCode = "29";
		ward.stateName = "Karnataka";
		ward.districtCode = "563";
		ward.districtName = "Uttarakannada";
		ward.municipalityCode = "900426";
		ward.municipalityName = "Jaali (Tp)";
		BoundaryRepository repository = mock(BoundaryRepository.class);
		when(repository.findContainingPoint(any())).thenReturn(List.of(ward));
		GeographyService service = new GeographyService(repository, new ObjectMapper());

		AdministrativeLocation location = service.locate(5, 5);

		assertEquals("Ward 8 - Jali Dodmane", location.ward().name());
		assertEquals("Karnataka", location.state().name());
		assertEquals("Uttarakannada", location.district().name());
		assertEquals("Jaali (Tp)", location.municipality().name());
	}

	private static BoundaryDocument boundary(String code, String level, String parent, double minX, double minY,
			double maxX, double maxY) {
		BoundaryDocument boundary = new BoundaryDocument();
		boundary.code = code;
		boundary.name = code + " name";
		boundary.level = level;
		boundary.parentCode = parent;
		boundary.geometry = Map.of("type", "Polygon",
				"coordinates", List.of(ring(minX, minY, maxX, minY, maxX, maxY, minX, maxY, minX, minY)));
		return boundary;
	}

	private static List<List<Double>> ring(double... coordinates) {
		java.util.ArrayList<List<Double>> points = new java.util.ArrayList<>();
		for (int index = 0; index < coordinates.length; index += 2) {
			points.add(List.of(coordinates[index], coordinates[index + 1]));
		}
		return points;
	}
}
