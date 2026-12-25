package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.RepresentativeDocument;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

import java.util.List;
import java.util.Optional;

public interface RepresentativeRepository extends MongoRepository<RepresentativeDocument, String> {
	Optional<RepresentativeDocument> findByAccountId(String accountId);
	Optional<RepresentativeDocument> findByIdAndReviewStatus(String id, String reviewStatus);
	List<RepresentativeDocument> findByReviewStatusOrderByUpdatedAtDesc(String reviewStatus);
	@Query("{ '$or': [ { 'reviewStatus': 'PENDING' }, { 'pendingRevision': { '$exists': true } } ] }")
	List<RepresentativeDocument> findPendingReviews();
	List<RepresentativeDocument> findByReviewStatusAndStateIgnoreCase(String reviewStatus, String state);
}
