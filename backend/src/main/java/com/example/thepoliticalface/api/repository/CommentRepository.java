package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.CommentDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CommentRepository extends MongoRepository<CommentDocument, String> {
	List<CommentDocument> findByPostIdOrderByCreatedAtAsc(String postId);
	long countByPostId(String postId);
}
