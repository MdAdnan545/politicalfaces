package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.BoundaryDocument;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;

public interface BoundaryRepository extends MongoRepository<BoundaryDocument, String> {
	List<BoundaryDocument> findByLevelOrderByNameAsc(String level);
	List<BoundaryDocument> findByParentCodeOrderByNameAsc(String parentCode);

	@Query("{ 'geometry': { '$geoIntersects': { '$geometry': ?0 } } }")
	List<BoundaryDocument> findContainingPoint(GeoJsonPoint point);
}
