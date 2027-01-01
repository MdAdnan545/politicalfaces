package com.example.thepoliticalface.api.repository;

import com.example.thepoliticalface.api.model.PostDocument;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PostRepository extends MongoRepository<PostDocument, String> {
	List<PostDocument> findAllByOrderByCreatedAtDesc();
	List<PostDocument> findAllByOrderByCreatedAtDescIdAsc();
	List<PostDocument> findByRepresentativeIdOrderByCreatedAtDesc(String representativeId);
	List<PostDocument> findByRepresentativeIdInOrderByCreatedAtDesc(List<String> representativeIds);
}
