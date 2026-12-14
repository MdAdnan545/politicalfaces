package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.ProfileSubmission;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/representative")
public class ProfileController {

	private final RepresentativeRepository representatives;
	private final AccountRepository accounts;
	private final AuthService authService;
	private final ObjectProvider<R2MediaService> mediaServices;

	public ProfileController(RepresentativeRepository representatives, AccountRepository accounts, AuthService authService,
			ObjectProvider<R2MediaService> mediaServices) {
		this.representatives = representatives;
		this.accounts = accounts;
		this.authService = authService;
		this.mediaServices = mediaServices;
	}

	@GetMapping("/me")
	public Map<String, Object> dashboard(@AuthenticationPrincipal Jwt jwt) {
		AccountDocument account = authService.requireAccount(jwt.getSubject());
		RepresentativeDocument profile = representatives.findByAccountId(account.id).orElse(null);
		return Map.of("email", account.email, "accountStatus", account.status,
				"profile", profile == null ? Map.of("reviewStatus", "NOT_SUBMITTED",
						"reviewNote", "", "pendingReview", false)
						: Map.of("id", profile.id, "reviewStatus", profile.reviewStatus,
								"reviewNote", profile.reviewNote == null ? "" : profile.reviewNote,
								"pendingReview", profile.pendingRevision != null || "PENDING".equals(profile.reviewStatus),
								"published", "APPROVED".equals(profile.reviewStatus)));
	}

	@GetMapping("/profile")
	public Map<String, Object> currentProfile(@AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		RepresentativeDocument profile = representatives.findByAccountId(jwt.getSubject()).orElse(null);
		if (profile == null) return Map.of();
		ProfileSubmission current = profile.pendingRevision;
		if (current == null) {
			current = new ProfileSubmission(profile.name, profile.photoUrl, profile.state, profile.district,
					profile.constituency, profile.municipality, profile.ward, profile.office, profile.party,
					profile.status, profile.bio, profile.publicContact, profile.previousRoles, profile.education,
					profile.intendedContests, true);
		}
		return Map.of("profile", current, "reviewStatus", profile.reviewStatus,
				"reviewNote", profile.reviewNote == null ? "" : profile.reviewNote);
	}

	@PutMapping("/profile")
	public Map<String, String> submitProfile(@Valid @RequestBody ProfileSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		AccountDocument account = authService.requireAccount(jwt.getSubject());
		validateSubmission(submission);
		validateOwnedMedia(account.id, submission.photoUrl());
		RepresentativeDocument profile = representatives.findByAccountId(account.id).orElseGet(() -> {
			RepresentativeDocument created = new RepresentativeDocument();
			created.id = UUID.randomUUID().toString();
			created.accountId = account.id;
			created.reviewStatus = "PENDING";
			return created;
		});
		if (profile.pendingRevision != null) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "A profile update is already waiting for review.");
		}
		if (!"APPROVED".equals(profile.reviewStatus)) {
			apply(submission, profile);
		} else {
			profile.pendingRevision = submission;
		}
		profile.reviewStatus = "APPROVED".equals(profile.reviewStatus) ? "APPROVED" : "PENDING";
		profile.reviewNote = null;
		profile.updatedAt = Instant.now();
		representatives.save(profile);
		return Map.of("status", "PENDING", "message", "Profile submitted for administrator review.");
	}

	static void apply(ProfileSubmission submission, RepresentativeDocument profile) {
		profile.name = submission.name().trim();
		profile.photoUrl = blankToNull(submission.photoUrl());
		profile.state = submission.state().trim();
		profile.district = submission.district().trim();
		profile.constituency = blankToNull(submission.constituency());
		profile.municipality = blankToNull(submission.municipality());
		profile.ward = blankToNull(submission.ward());
		profile.office = submission.office().trim();
		profile.party = blankToNull(submission.party());
		profile.status = submission.status().trim();
		profile.bio = blankToNull(submission.bio());
		profile.publicContact = blankToNull(submission.publicContact());
		profile.previousRoles = submission.previousRoles() == null ? java.util.List.of() : submission.previousRoles();
		profile.education = submission.education() == null ? java.util.List.of() : submission.education();
		profile.intendedContests = submission.intendedContests() == null ? java.util.List.of() : submission.intendedContests();
	}

	private void validateSubmission(ProfileSubmission submission) {
		if (!java.util.Set.of("Serving", "Former").contains(submission.status())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be Serving or Former.");
		}
	}

	private void validateOwnedMedia(String accountId, String url) {
		if (url == null || url.isBlank()) return;
		R2MediaService media = mediaServices.getIfAvailable();
		if (media == null || !media.ownsMedia(accountId, url)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile photo must be uploaded through the configured media service.");
		}
	}

	private static String blankToNull(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}
}
