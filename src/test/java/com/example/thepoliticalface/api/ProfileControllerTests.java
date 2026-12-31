package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.ProfileSubmission;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProfileControllerTests {

	@Test
	void appliesRepresentativeSnapshotAndBadgesToProfile() {
		ProfileSubmission submission = new ProfileSubmission(
				"Representative Name", null, "Delhi", "New Delhi", null, null, null,
				"Councillor", null, "Serving", null, null, List.of(), List.of(), List.of(),
				120, 18, 12, List.of("Clean streets", "Community champion"), true);
		RepresentativeDocument profile = new RepresentativeDocument();

		ProfileController.apply(submission, profile);

		assertEquals(120, profile.citizenPoints);
		assertEquals(18, profile.complaintsRaised);
		assertEquals(12, profile.complaintsAddressed);
		assertEquals(List.of("Clean streets", "Community champion"), profile.badges);
	}

	@Test
	void rejectsMoreAddressedComplaintsThanRaised() {
		RepresentativeRepository representatives = mock(RepresentativeRepository.class);
		AuthService authService = mock(AuthService.class);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		when(authService.requireRepresentative("account-1")).thenReturn(account);
		ProfileController controller = new ProfileController(
				representatives, mock(AccountRepository.class), authService, mock(MongoMediaService.class));
		ProfileSubmission submission = new ProfileSubmission(
				"Representative Name", null, "Delhi", "New Delhi", null, null, null,
				"Councillor", null, "Serving", null, null, List.of(), List.of(), List.of(),
				0, 1, 2, List.of(), true);
		Jwt jwt = Jwt.withTokenValue("test-token").header("alg", "none").subject("account-1").build();

		assertThrows(ResponseStatusException.class, () -> controller.submitProfile(submission, jwt));

		verify(representatives, never()).save(any(RepresentativeDocument.class));
	}
}
