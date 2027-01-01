package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Document("party_logos")
public class PartyLogoDocument {
	@Id public String id;
	@Indexed(unique = true) public String normalizedName;
	public String partyName;
	public List<String> aliases;
	public List<String> normalizedAliases;
	public String logoUrl;
	public String license;
	public String rightsBasis;
	public String attribution;
	public String sourceUrl;
	public String uploadedBy;
	public Instant updatedAt;

	public PartyLogoDocument() {}
}
