package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.LoginRequest;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.dto.RegisterRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.InvitationDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

	private final AccountRepository accounts;
	private final MongoTemplate mongoTemplate;
	private final PasswordEncoder passwordEncoder;
	private final JwtEncoder jwtEncoder;
	private final long lifetimeMinutes;
	private final SecureRandom secureRandom = new SecureRandom();

	public AuthService(AccountRepository accounts, MongoTemplate mongoTemplate, PasswordEncoder passwordEncoder,
			JwtEncoder jwtEncoder, @Value("${app.jwt.lifetime-minutes}") long lifetimeMinutes) {
		this.accounts = accounts;
		this.mongoTemplate = mongoTemplate;
		this.passwordEncoder = passwordEncoder;
		this.jwtEncoder = jwtEncoder;
		this.lifetimeMinutes = lifetimeMinutes;
	}

	public AccountDocument register(RegisterRequest request) {
		String email = normalizeEmail(request.email());
		if (accounts.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this email.");
		}
		String tokenHash = hashToken(request.token());
		Instant now = Instant.now();
		InvitationDocument invitation = mongoTemplate.findAndModify(
				Query.query(Criteria.where("_id").is(tokenHash).and("email").is(email)
						.and("usedAt").is(null).and("expiresAt").gt(now)),
				new Update().set("usedAt", now),
				org.springframework.data.mongodb.core.FindAndModifyOptions.options().returnNew(true),
				InvitationDocument.class);
		if (invitation == null) {
			throw new ResponseStatusException(HttpStatus.GONE,
					"This invitation link is invalid, expired, or has already been used. Ask an administrator to send a new invitation.");
		}
		AccountDocument account = new AccountDocument();
		account.id = UUID.randomUUID().toString();
		account.email = email;
		account.passwordHash = passwordEncoder.encode(request.password());
		account.role = "REPRESENTATIVE";
		account.status = "PENDING";
		account.createdAt = now;
		return accounts.save(account);
	}

	public LoginResponse login(LoginRequest request) {
		String email = normalizeEmail(request.email());
		AccountDocument account = accounts.findByEmail(email).orElseThrow(this::invalidCredentials);
		if (!passwordEncoder.matches(request.password(), account.passwordHash)) {
			throw invalidCredentials();
		}
		if ("REJECTED".equals(account.status)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account was not approved. Contact the platform team.");
		}
		if ("PENDING".equals(account.status)) {
			return new LoginResponse("", "Bearer", 0, account.role, account.status);
		}

		Instant now = Instant.now();
		Instant expiresAt = now.plus(lifetimeMinutes, ChronoUnit.MINUTES);
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer("the-political-face")
				.subject(account.id)
				.issuedAt(now)
				.expiresAt(expiresAt)
				.claim("email", account.email)
				.claim("roles", java.util.List.of(account.role))
				.build();
		String token = jwtEncoder.encode(JwtEncoderParameters.from(
				org.springframework.security.oauth2.jwt.JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
		return new LoginResponse(token, "Bearer", lifetimeMinutes * 60, account.role, account.status);
	}

	public InvitationDocument getInvitation(String token) {
		InvitationDocument invitation = mongoTemplate.findById(hashToken(token), InvitationDocument.class);
		if (invitation == null || invitation.usedAt != null || !invitation.expiresAt.isAfter(Instant.now())) {
			throw new ResponseStatusException(HttpStatus.GONE,
					"This invitation link is invalid, expired, or has already been used. Ask an administrator to send a new invitation.");
		}
		return invitation;
	}

	public AccountDocument requireAccount(String accountId) {
		AccountDocument account = accounts.findById(accountId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account no longer exists."));
		if (!"APPROVED".equals(account.status) && !"ADMIN".equals(account.role)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Account approval is pending.");
		}
		return account;
	}

	public static String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	public static String hashToken(String token) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (java.security.NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 is required by the Java runtime.", e);
		}
	}

	public String newInvitationToken() {
		byte[] bytes = new byte[32];
		secureRandom.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private ResponseStatusException invalidCredentials() {
		return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
	}
}
