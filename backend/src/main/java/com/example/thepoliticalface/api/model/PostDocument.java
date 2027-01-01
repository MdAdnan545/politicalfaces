package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document("posts")
public class PostDocument {
	@Id public String id;
	@Indexed public String representativeId;
	public String authorAccountId;
	public String authorName;
	public String postType;
	public String title;
	public String description;
	public String category;
	public List<String> mediaUrls = new ArrayList<>();
	public Instant createdAt;
	public Instant publishedAt;
	public String stateCode;
	public String stateName;
	public String districtCode;
	public String districtName;
	public String constituencyCode;
	public String constituencyName;
	public String municipalityCode;
	public String municipalityName;
	public String wardCode;
	public String wardName;

	public PostDocument() {}
}
