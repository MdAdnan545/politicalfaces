package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document("posts")
@CompoundIndex(name = "post_status_created", def = "{'reviewStatus': 1, 'createdAt': -1}")
public class PostDocument {
	@Id public String id;
	@Indexed public String representativeId;
	public String title;
	public String description;
	public String category;
	public List<String> mediaUrls = new ArrayList<>();
	public String reviewStatus;
	public Instant createdAt;
	public Instant publishedAt;

	public PostDocument() {}
}
