package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("invitations")
public class InvitationDocument {
	@Id public String tokenHash;
	public String email;
	public String createdBy;
	public Instant createdAt;
	public Instant usedAt;
	@Indexed(expireAfterSeconds = 0) public Instant expiresAt;

	public InvitationDocument() {}
}
