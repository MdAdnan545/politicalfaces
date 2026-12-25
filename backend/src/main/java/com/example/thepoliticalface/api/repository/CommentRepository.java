package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.CommentDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CommentRepository extends MongoRepository<CommentDocument, String> {
	List<CommentDocument> findByPostIdAndReviewStatusOrderByCreatedAtAsc(String postId, String reviewStatus);
	List<CommentDocument> findByReviewStatusOrderByCreatedAtAsc(String reviewStatus);
	long countByPostIdAndReviewStatus(String postId, String reviewStatus);
}
