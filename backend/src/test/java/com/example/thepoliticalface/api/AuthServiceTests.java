package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.RegisterRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.InvitationDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceTests {

	@Test
	void invitationCanCreateOnlyOneAccount() {
		AccountRepository accounts = mock(AccountRepository.class);
		MongoTemplate mongoTemplate = mock(MongoTemplate.class);
		PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
		AuthService authService = new AuthService(accounts, mongoTemplate, passwordEncoder, null, 60);
		InvitationDocument invitation = new InvitationDocument();
		invitation.email = "rep@example.com";
		invitation.expiresAt = Instant.now().plusSeconds(3600);

		when(mongoTemplate.findAndModify(any(), any(), any(), eq(InvitationDocument.class)))
				.thenReturn(invitation)
				.thenReturn(null);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("hashed-password");
		when(accounts.save(any(AccountDocument.class))).thenAnswer(call -> call.getArgument(0));
		RegisterRequest request = new RegisterRequest("one-time-token", "rep@example.com", "a-secure-password");

		authService.register(request);
		ResponseStatusException exception = assertThrows(ResponseStatusException.class,
				() -> authService.register(request));

		assertEquals(HttpStatus.GONE, exception.getStatusCode());
		assertTrue(exception.getReason().contains("already been used"));
		verify(accounts, times(1)).save(any(AccountDocument.class));
	}
}
