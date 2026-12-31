package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.LoginRequest;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.dto.SignupRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.SubscriptionRecordRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

	private final AccountRepository accounts;
	private final SubscriptionRecordRepository subscriptions;
	private final PasswordEncoder passwordEncoder;
	private final JwtEncoder jwtEncoder;
	private final long lifetimeMinutes;

	public AuthService(AccountRepository accounts, SubscriptionRecordRepository subscriptions, PasswordEncoder passwordEncoder,
			JwtEncoder jwtEncoder, @Value("${app.jwt.lifetime-minutes}") long lifetimeMinutes) {
		this.accounts = accounts;
		this.subscriptions = subscriptions;
		this.passwordEncoder = passwordEncoder;
		this.jwtEncoder = jwtEncoder;
		this.lifetimeMinutes = lifetimeMinutes;
	}

	public LoginResponse signup(SignupRequest request) {
		String email = normalizeEmail(request.email());
		if (accounts.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this email.");
		}
		AccountDocument account = new AccountDocument();
		account.id = UUID.randomUUID().toString();
		account.email = email;
		account.passwordHash = passwordEncoder.encode(request.password());
		account.firstName = request.firstName().trim();
		account.lastName = request.lastName().trim();
		account.country = request.country().trim();
		account.city = request.city().trim();
		account.role = "USER";
		account.status = "ACTIVE";
		account.createdAt = Instant.now();
		accounts.save(account);
		return issueToken(account);
	}

	public LoginResponse login(LoginRequest request) {
		String email = normalizeEmail(request.email());
		AccountDocument account = accounts.findByEmail(email).orElseThrow(this::invalidCredentials);
		if (!passwordEncoder.matches(request.password(), account.passwordHash)) {
			throw invalidCredentials();
		}
		boolean accountChanged = false;
		if ("REPRESENTATIVE".equals(account.role) && !hasActiveSubscription(account.email)) {
			account.role = "USER";
			accountChanged = true;
		}
		if (!"ACTIVE".equals(account.status)) {
			account.status = "ACTIVE";
			accountChanged = true;
		}
		if (accountChanged) {
			accounts.save(account);
		}
		return issueToken(account);
	}

	public LoginResponse issueToken(AccountDocument account) {
		Instant now = Instant.now();
		Instant expiresAt = now.plus(lifetimeMinutes, ChronoUnit.MINUTES);
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer("the-political-face")
				.subject(account.id)
				.issuedAt(now)
				.expiresAt(expiresAt)
				.claim("email", account.email)
				.claim("roles", List.of(account.role))
				.build();
		String token = jwtEncoder.encode(JwtEncoderParameters.from(
				org.springframework.security.oauth2.jwt.JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
		return new LoginResponse(token, "Bearer", lifetimeMinutes * 60, account.role, account.status);
	}

	public LoginResponse promoteToRepresentative(String accountId) {
		AccountDocument account = requireAccount(accountId);
		if (!"USER".equals(account.role) && !"REPRESENTATIVE".equals(account.role)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN,
					"This account cannot activate a representative subscription.");
		}
		account.role = "REPRESENTATIVE";
		accounts.save(account);
		return issueToken(account);
	}

	public AccountDocument requireAccount(String accountId) {
		AccountDocument account = accounts.findById(accountId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account no longer exists."));
		if (!"ACTIVE".equals(account.status)) {
			account.status = "ACTIVE";
			accounts.save(account);
		}
		return account;
	}

	public AccountDocument requireRepresentative(String accountId) {
		AccountDocument account = requireAccount(accountId);
		if (!"REPRESENTATIVE".equals(account.role)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An active representative subscription is required.");
		}
		if (!hasActiveSubscription(account.email)) {
			account.role = "USER";
			accounts.save(account);
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "An active representative subscription is required.");
		}
		return account;
	}

	private boolean hasActiveSubscription(String email) {
		return subscriptions.findTopByOwnerEmailOrderByExpiresAtDesc(email)
				.filter(subscription -> "PAID".equals(subscription.getPaymentStatus()))
				.map(subscription -> subscription.getExpiresAt())
				.filter(expiresAt -> expiresAt != null && expiresAt.isAfter(Instant.now()))
				.isPresent();
	}

	public static String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private ResponseStatusException invalidCredentials() {
		return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email or password is incorrect.");
	}
}
