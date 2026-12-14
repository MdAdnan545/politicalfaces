package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("comments")
public class CommentDocument {
	@Id public String id;
	@Indexed public String postId;
	public String authorAccountId;
	public String body;
	public String reviewStatus;
	public Instant createdAt;

	public CommentDocument() {}
}
