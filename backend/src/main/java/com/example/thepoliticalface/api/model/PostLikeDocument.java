package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("post_likes")
@CompoundIndex(name = "post_account_unique", def = "{'postId': 1, 'accountId': 1}", unique = true)
public class PostLikeDocument {
	@Id public String id;
	public String postId;
	public String accountId;
	public Instant createdAt;

	public PostLikeDocument() {}
}
