package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.Map;

@Document("administrative_boundaries")
@CompoundIndex(name = "boundary_parent_level", def = "{'parentCode': 1, 'level': 1}")
public class BoundaryDocument {
	@Id public String code;
	public String name;
	public String level;
	public String parentCode;
	@GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
	public Map<String, Object> geometry;
	public String stateCode;
	public String stateName;
	public String districtCode;
	public String districtName;
	public String municipalityCode;
	public String municipalityName;
	public String sourceUrl;
	public String license;
	public String importedBy;
	public Instant importedAt;

	public BoundaryDocument() {}
}
