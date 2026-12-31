package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document("representatives")
public class RepresentativeDocument {
	@Id public String id;
	@Indexed(unique = true) public String accountId;
	public String name;
	public String photoUrl;
	public String state;
	public String district;
	public String constituency;
	public String municipality;
	public String ward;
	public String office;
	public String party;
	public String status;
	public String bio;
	public String publicContact;
	public List<String> previousRoles = new ArrayList<>();
	public List<String> education = new ArrayList<>();
	public List<String> intendedContests = new ArrayList<>();
	public int citizenPoints;
	public int complaintsRaised;
	public int complaintsAddressed;
	public List<String> badges = new ArrayList<>();
	public Instant updatedAt;
	public Instant publishedAt;
	public Instant removedAt;
	public String removalReason;
	public String removedByAccountId;

	public RepresentativeDocument() {}
}
