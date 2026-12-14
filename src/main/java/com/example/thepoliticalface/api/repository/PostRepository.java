package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.PostDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PostRepository extends MongoRepository<PostDocument, String> {
	List<PostDocument> findByReviewStatusOrderByCreatedAtDesc(String reviewStatus);
	List<PostDocument> findByReviewStatusAndRepresentativeIdOrderByCreatedAtDesc(String reviewStatus, String representativeId);
	List<PostDocument> findByReviewStatusAndRepresentativeIdInOrderByCreatedAtDesc(String reviewStatus, List<String> representativeIds);
	List<PostDocument> findByReviewStatusOrderByCreatedAtAsc(String reviewStatus);
	List<PostDocument> findByRepresentativeIdOrderByCreatedAtDesc(String representativeId);
}
