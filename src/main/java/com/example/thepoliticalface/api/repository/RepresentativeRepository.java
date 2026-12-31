package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.RepresentativeDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface RepresentativeRepository extends MongoRepository<RepresentativeDocument, String> {
	Optional<RepresentativeDocument> findByAccountId(String accountId);
	List<RepresentativeDocument> findAllByRemovedAtIsNullOrderByUpdatedAtDesc();
	List<RepresentativeDocument> findByStateIgnoreCaseAndRemovedAtIsNullOrderByUpdatedAtDesc(String state);
}
