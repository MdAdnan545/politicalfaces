package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.ProfileSubmission;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import jakarta.validation.Valid;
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
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/representative")
public class ProfileController {

	private final RepresentativeRepository representatives;
	private final AccountRepository accounts;
	private final AuthService authService;
	private final MongoMediaService mediaService;
	private final PartyLogoService partyLogos;

	public ProfileController(RepresentativeRepository representatives, AccountRepository accounts, AuthService authService,
			MongoMediaService mediaService, PartyLogoService partyLogos) {
		this.representatives = representatives;
		this.accounts = accounts;
		this.authService = authService;
		this.mediaService = mediaService;
		this.partyLogos = partyLogos;
	}

	@GetMapping("/me")
	public Map<String, Object> dashboard(@AuthenticationPrincipal Jwt jwt) {
		AccountDocument account = authService.requireRepresentative(jwt.getSubject());
		RepresentativeDocument profile = representatives.findByAccountId(account.id).orElse(null);
		Map<String, Object> profileStatus = new HashMap<>();
		profileStatus.put("published", profile != null && profile.removedAt == null);
		profileStatus.put("removed", profile != null && profile.removedAt != null);
		if (profile != null && profile.removedAt != null) {
			profileStatus.put("removalReason", profile.removalReason);
		}
		return Map.of("email", account.email, "accountStatus", account.status, "profile", profileStatus);
	}

	@GetMapping("/profile")
	public Map<String, Object> currentProfile(@AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		RepresentativeDocument profile = representatives.findByAccountId(jwt.getSubject()).orElse(null);
		if (profile == null) return Map.of();
		ProfileSubmission current = new ProfileSubmission(profile.name, profile.photoUrl, profile.state, profile.district,
				profile.constituency, profile.municipality, profile.ward, profile.office, profile.party,
				profile.status, profile.bio, profile.publicContact, profile.previousRoles, profile.education,
				profile.intendedContests, profile.citizenPoints, profile.complaintsRaised,
				profile.complaintsAddressed, profile.badges, true);
		Map<String, Object> result = new HashMap<>();
		result.put("profile", current);
		result.put("partyLogoUrl", partyLogoUrl(profile.party));
		result.put("removed", profile.removedAt != null);
		if (profile.removedAt != null) {
			result.put("removalReason", profile.removalReason);
		}
		return result;
	}

	@PutMapping("/profile")
	public Map<String, String> submitProfile(@Valid @RequestBody ProfileSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		AccountDocument account = authService.requireRepresentative(jwt.getSubject());
		validateSubmission(submission);
		RepresentativeDocument profile = representatives.findByAccountId(account.id).orElse(null);
		if (profile != null && profile.removedAt != null) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN,
					"Your profile was removed by an administrator: " + profile.removalReason);
		}
		validateOwnedMedia(account.id, submission.photoUrl());
		if (profile == null) {
			RepresentativeDocument created = new RepresentativeDocument();
			created.id = UUID.randomUUID().toString();
			created.accountId = account.id;
			profile = created;
		}
		apply(submission, profile);
		profile.updatedAt = Instant.now();
		if (profile.publishedAt == null) profile.publishedAt = profile.updatedAt;
		representatives.save(profile);
		return Map.of("message", "Your profile is now published.", "partyLogoUrl", partyLogoUrl(profile.party));
	}

	private String partyLogoUrl(String party) {
		return partyLogos.logoUrlsFor(java.util.Collections.singletonList(party))
				.getOrDefault(PartyLogoService.normalize(party), "");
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
		profile.citizenPoints = submission.citizenPoints();
		profile.complaintsRaised = submission.complaintsRaised();
		profile.complaintsAddressed = submission.complaintsAddressed();
		profile.badges = submission.badges() == null ? java.util.List.of() : submission.badges();
	}

	private void validateSubmission(ProfileSubmission submission) {
		if (!java.util.Set.of("Serving", "Former").contains(submission.status())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be Serving or Former.");
		}
		if (submission.complaintsAddressed() > submission.complaintsRaised()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Community concerns addressed cannot exceed concerns raised.");
		}
	}

	private void validateOwnedMedia(String accountId, String url) {
		if (url == null || url.isBlank()) return;
		if (!mediaService.ownsMedia(accountId, url)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Profile photo must be uploaded through the media service.");
		}
	}

	private static String blankToNull(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}
}
