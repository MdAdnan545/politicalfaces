package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

@Component
public class AdminBootstrap implements ApplicationRunner {

	private final AccountRepository accounts;
	private final PasswordEncoder passwordEncoder;
	private final String email;
	private final String password;

	public AdminBootstrap(AccountRepository accounts, PasswordEncoder passwordEncoder,
			@Value("${app.bootstrap.admin-email:}") String email,
			@Value("${app.bootstrap.admin-password:}") String password) {
		this.accounts = accounts;
		this.passwordEncoder = passwordEncoder;
		this.email = email;
		this.password = password;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (email.isBlank() && password.isBlank()) return;
		if (email.isBlank() || password.length() < 12) {
			throw new IllegalStateException("Set both ADMIN_BOOTSTRAP_EMAIL and an ADMIN_BOOTSTRAP_PASSWORD of at least 12 characters.");
		}
		String normalizedEmail = AuthService.normalizeEmail(email);
		if (accounts.existsByEmail(normalizedEmail)) return;
		AccountDocument admin = new AccountDocument();
		admin.id = UUID.randomUUID().toString();
		admin.email = normalizedEmail;
		admin.passwordHash = passwordEncoder.encode(password);
		admin.role = "ADMIN";
		admin.status = "APPROVED";
		admin.createdAt = Instant.now();
		accounts.save(admin);
	}
}
