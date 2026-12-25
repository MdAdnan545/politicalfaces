package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.BoundaryDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface BoundaryRepository extends MongoRepository<BoundaryDocument, String> {
	List<BoundaryDocument> findByLevelOrderByNameAsc(String level);
	List<BoundaryDocument> findByParentCodeOrderByNameAsc(String parentCode);
}
