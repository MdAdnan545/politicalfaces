package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.AccountDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface AccountRepository extends MongoRepository<AccountDocument, String> {
	Optional<AccountDocument> findByEmail(String email);
	boolean existsByEmail(String email);
	java.util.List<AccountDocument> findByStatusOrderByCreatedAtAsc(String status);
}
