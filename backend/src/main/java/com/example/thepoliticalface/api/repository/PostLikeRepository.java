package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.PostLikeDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PostLikeRepository extends MongoRepository<PostLikeDocument, String> {
	long countByPostId(String postId);
	boolean existsByPostIdAndAccountId(String postId, String accountId);
	void deleteByPostIdAndAccountId(String postId, String accountId);
}
