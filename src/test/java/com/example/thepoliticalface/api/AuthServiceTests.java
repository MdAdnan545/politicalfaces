package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.SignupRequest;
import com.example.thepoliticalface.api.dto.LoginRequest;
import com.example.thepoliticalface.api.dto.LoginResponse;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.SubscriptionRecordRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceTests {

	@Test
	void signupCreatesAnActiveReadOnlyAccountAndReturnsAccessToken() {
		AccountRepository accounts = mock(AccountRepository.class);
		SubscriptionRecordRepository subscriptions = mock(SubscriptionRecordRepository.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		JwtEncoder jwtEncoder = mock(JwtEncoder.class);
		AuthService authService = new AuthService(accounts, subscriptions, passwordEncoder, jwtEncoder, 60);
		Jwt token = Jwt.withTokenValue("access-token").header("alg", "HS256")
				.claim("sub", "account-1").build();
		when(accounts.existsByEmail("person@example.com")).thenReturn(false);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("hashed-password");
		when(accounts.save(any(AccountDocument.class))).thenAnswer(call -> call.getArgument(0));
		when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(token);

		LoginResponse result = authService.signup(new SignupRequest(
				"Person@Example.com", "a-secure-password", "Jordan", "Taylor", "India", "Pune"));

		assertEquals("access-token", result.accessToken());
		assertEquals("USER", result.role());
		assertEquals("ACTIVE", result.status());
		verify(accounts).save(org.mockito.ArgumentMatchers.argThat(account ->
				account.email.equals("person@example.com")
						&& account.firstName.equals("Jordan")
						&& account.lastName.equals("Taylor")
						&& account.country.equals("India")
						&& account.city.equals("Pune")
						&& account.status.equals("ACTIVE")));
	}

	@Test
	void signupResolvesAndPersistsBoundaryMetadataWithoutCoordinates() {
		AccountRepository accounts = mock(AccountRepository.class);
		SubscriptionRecordRepository subscriptions = mock(SubscriptionRecordRepository.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		JwtEncoder jwtEncoder = mock(JwtEncoder.class);
		GeographyService geography = mock(GeographyService.class);
		AuthService authService = new AuthService(accounts, subscriptions, passwordEncoder, jwtEncoder, 60, geography);
		when(accounts.existsByEmail("person@example.com")).thenReturn(false);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("hashed-password");
		when(accounts.save(any(AccountDocument.class))).thenAnswer(call -> call.getArgument(0));
		when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(
				Jwt.withTokenValue("access-token").header("alg", "HS256").claim("sub", "account-1").build());
		when(geography.locate(12.5, 78.5)).thenReturn(new AdministrativeLocation(
				new AdministrativeLocation.BoundaryReference("state-code", "State"),
				new AdministrativeLocation.BoundaryReference("district-code", "District"),
				null, null, new AdministrativeLocation.BoundaryReference("ward-code", "Ward")));

		LoginResponse response = authService.signup(new SignupRequest("person@example.com", "a-secure-password",
				"Jordan", "Taylor", "India", "Pune", 12.5, 78.5));

		assertEquals("ward-code", response.wardCode());
		verify(accounts).save(org.mockito.ArgumentMatchers.argThat(account ->
				"state-code".equals(account.stateCode) && "ward-code".equals(account.wardCode)));
	}

	@Test
	void loginDowngradesLegacyRepresentativesWithoutAnActiveSubscription() {
		AccountRepository accounts = mock(AccountRepository.class);
		SubscriptionRecordRepository subscriptions = mock(SubscriptionRecordRepository.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		JwtEncoder jwtEncoder = mock(JwtEncoder.class);
		AuthService authService = new AuthService(accounts, subscriptions, passwordEncoder, jwtEncoder, 60);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.email = "person@example.com";
		account.passwordHash = "hashed-password";
		account.role = "REPRESENTATIVE";
		account.status = "PENDING";
		Jwt token = Jwt.withTokenValue("access-token").header("alg", "HS256")
				.claim("sub", "account-1").build();
		when(accounts.findByEmail("person@example.com")).thenReturn(Optional.of(account));
		when(passwordEncoder.matches("a-secure-password", "hashed-password")).thenReturn(true);
		when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(token);

		LoginResponse result = authService.login(new LoginRequest("Person@Example.com", "a-secure-password"));

		assertEquals("USER", result.role());
		assertEquals("ACTIVE", result.status());
		assertEquals("USER", account.role);
		verify(accounts).save(account);
	}

	@Test
	void representativeEndpointsRejectAndDowngradeAccountsWithoutAnActiveSubscription() {
		AccountRepository accounts = mock(AccountRepository.class);
		SubscriptionRecordRepository subscriptions = mock(SubscriptionRecordRepository.class);
		AuthService authService = new AuthService(accounts, subscriptions, mock(PasswordEncoder.class),
				mock(JwtEncoder.class), 60);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.email = "person@example.com";
		account.role = "REPRESENTATIVE";
		account.status = "ACTIVE";
		when(accounts.findById("account-1")).thenReturn(Optional.of(account));

		assertThrows(ResponseStatusException.class, () -> authService.requireRepresentative("account-1"));

		assertEquals("USER", account.role);
		verify(accounts).save(account);
	}
}
