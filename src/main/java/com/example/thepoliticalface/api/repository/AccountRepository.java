package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.AccountDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;
import java.util.List;

public interface AccountRepository extends MongoRepository<AccountDocument, String> {
	Optional<AccountDocument> findByEmail(String email);
	boolean existsByEmail(String email);
	List<AccountDocument> findAllByOrderByCreatedAtDesc();
}
