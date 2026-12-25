package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.LoginRequest;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.dto.InvitationTokenRequest;
import com.example.thepoliticalface.api.dto.RegisterRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.InvitationDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;
	private final AccountRepository accounts;

	public AuthController(AuthService authService, AccountRepository accounts) {
		this.authService = authService;
		this.accounts = accounts;
	}

	@PostMapping("/register")
	public Map<String, String> register(@Valid @RequestBody RegisterRequest request) {
		AccountDocument account = authService.register(request);
		return Map.of("status", account.status,
				"message", "Registration received. An administrator must approve your account before dashboard access.");
	}

	@PostMapping("/invitation")
	public Map<String, Object> invitation(@Valid @RequestBody InvitationTokenRequest request) {
		InvitationDocument invitation = authService.getInvitation(request.token());
		return Map.of("email", invitation.email, "expiresAt", invitation.expiresAt);
	}

	@PostMapping("/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@GetMapping("/me")
	public Map<String, String> me(@AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt) {
		AccountDocument account = accounts.findById(jwt.getSubject())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account no longer exists."));
		return Map.of("email", account.email, "role", account.role, "status", account.status);
	}
}
