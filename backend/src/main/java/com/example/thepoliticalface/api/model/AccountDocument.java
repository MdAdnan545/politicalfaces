package com.example.thepoliticalface.api.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("accounts")
public class AccountDocument {
	@Id public String id;
	@Indexed(unique = true) public String email;
	public String passwordHash;
	public String firstName;
	public String lastName;
	public String country;
	public String city;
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
	public String role;
	public String status;
	public Instant createdAt;

	public AccountDocument() {}
}
