package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.AdminRemovedProfileView;
import com.example.thepoliticalface.api.dto.AdminUserView;
import com.example.thepoliticalface.api.dto.ProfileRemovalRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminManagementController {

	private final AccountRepository accounts;
	private final RepresentativeRepository representatives;

	public AdminManagementController(AccountRepository accounts, RepresentativeRepository representatives) {
		this.accounts = accounts;
		this.representatives = representatives;
	}

	@GetMapping("/users")
	public Map<String, Object> users() {
		List<AccountDocument> accountDocuments = accounts.findAllByOrderByCreatedAtDesc();
		Map<String, AccountDocument> accountsById = accountDocuments.stream()
				.collect(Collectors.toMap(account -> account.id, account -> account));
		List<RepresentativeDocument> profiles = representatives.findAll();
		Map<String, RepresentativeDocument> profilesByAccountId = profiles.stream()
				.filter(profile -> profile.accountId != null)
				.collect(Collectors.toMap(profile -> profile.accountId, profile -> profile, (first, ignored) -> first));

		List<AdminUserView> users = accountDocuments.stream()
				.map(account -> {
					RepresentativeDocument profile = profilesByAccountId.get(account.id);
					return new AdminUserView(account.id, account.email, account.firstName, account.lastName,
							account.role, account.status, account.createdAt, account.country, account.city,
							profile == null ? null : profile.id,
							profile == null ? null : profile.name,
							profile != null && profile.removedAt != null,
							profile == null ? null : profile.removalReason,
							profile == null ? null : profile.removedAt);
				})
				.toList();

		List<AdminRemovedProfileView> removedProfiles = profiles.stream()
				.filter(profile -> profile.removedAt != null)
				.map(profile -> new AdminRemovedProfileView(profile.id, profile.name,
						accountsById.containsKey(profile.accountId) ? accountsById.get(profile.accountId).email : null,
						profile.removalReason, profile.removedByAccountId, profile.removedAt))
				.toList();

		return Map.of("users", users, "removedProfiles", removedProfiles);
	}

	@DeleteMapping("/profiles/{profileId}")
	public Map<String, Object> removeProfile(@PathVariable String profileId,
			@Valid @RequestBody ProfileRemovalRequest request,
			@AuthenticationPrincipal Jwt jwt) {
		RepresentativeDocument profile = representatives.findById(profileId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
		if (profile.removedAt != null) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "This profile has already been removed.");
		}

		profile.removedAt = Instant.now();
		profile.removalReason = request.reason().trim();
		profile.removedByAccountId = jwt.getSubject();
		representatives.save(profile);
		return Map.of("message", "Profile removed from the public directory.",
				"profileId", profile.id, "removedAt", profile.removedAt);
	}
}
