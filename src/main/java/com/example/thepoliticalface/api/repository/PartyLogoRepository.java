package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.PartyLogoDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface PartyLogoRepository extends MongoRepository<PartyLogoDocument, String> {
	Optional<PartyLogoDocument> findByNormalizedName(String normalizedName);
}
