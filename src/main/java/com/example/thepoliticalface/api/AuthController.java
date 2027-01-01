package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.LoginRequest;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.dto.SignupRequest;
import com.example.thepoliticalface.api.dto.AccountMeResponse;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;
	private final AccountRepository accounts;

	public AuthController(AuthService authService, AccountRepository accounts) {
		this.authService = authService;
		this.accounts = accounts;
	}

	@PostMapping("/signup")
	public LoginResponse signup(@Valid @RequestBody SignupRequest request) {
		return authService.signup(request);
	}

	@PostMapping("/login")
	public LoginResponse login(@Valid @RequestBody LoginRequest request) {
		return authService.login(request);
	}

	@GetMapping("/me")
	public AccountMeResponse me(@AuthenticationPrincipal org.springframework.security.oauth2.jwt.Jwt jwt) {
		AccountDocument account = accounts.findById(jwt.getSubject())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account no longer exists."));
		return new AccountMeResponse(account.email, account.role, account.status,
				account.stateCode, account.stateName, account.districtCode, account.districtName,
				account.constituencyCode, account.constituencyName, account.municipalityCode,
				account.municipalityName, account.wardCode, account.wardName);
	}
}
