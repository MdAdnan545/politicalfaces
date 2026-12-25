package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.InviteRequest;
import com.example.thepoliticalface.api.dto.ReviewRequest;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.InvitationDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

	private final AccountRepository accounts;
	private final RepresentativeRepository representatives;
	private final PostRepository posts;
	private final CommentRepository comments;
	private final MongoTemplate mongoTemplate;
	private final String frontendUrl;
	private final AuthService authService;
	private final DirectoryService directoryService;

	public AdminController(AccountRepository accounts, RepresentativeRepository representatives, PostRepository posts,
			CommentRepository comments, MongoTemplate mongoTemplate,
			@Value("${app.frontend-url}") String frontendUrl, AuthService authService, DirectoryService directoryService) {
		this.accounts = accounts;
		this.representatives = representatives;
		this.posts = posts;
		this.comments = comments;
		this.mongoTemplate = mongoTemplate;
		this.frontendUrl = frontendUrl;
		this.authService = authService;
		this.directoryService = directoryService;
	}

	@PostMapping("/invitations")
	public Map<String, Object> createInvitation(@Valid @RequestBody InviteRequest request, @AuthenticationPrincipal Jwt jwt) {
		String email = AuthService.normalizeEmail(request.email());
		if (accounts.existsByEmail(email)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this email.");
		}
		String token = authService.newInvitationToken();
		Instant now = Instant.now();
		InvitationDocument invitation = new InvitationDocument();
		invitation.tokenHash = AuthService.hashToken(token);
		invitation.email = email;
		invitation.createdBy = jwt.getSubject();
		invitation.createdAt = now;
		invitation.expiresAt = now.plus(7, ChronoUnit.DAYS);
		mongoTemplate.save(invitation);
		return Map.of("email", email, "expiresAt", invitation.expiresAt,
				"registrationUrl", frontendUrl.replaceAll("/+$", "") + "/register#token=" + token);
	}

	@GetMapping("/accounts/pending")
	public List<Map<String, Object>> pendingAccounts() {
		return accounts.findByStatusOrderByCreatedAtAsc("PENDING").stream()
				.map(account -> Map.<String, Object>of("id", account.id, "email", account.email, "createdAt", account.createdAt))
				.toList();
	}

	@PostMapping("/accounts/{id}/approve")
	public Map<String, String> approveAccount(@PathVariable String id) {
		AccountDocument account = accounts.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
		if (!"PENDING".equals(account.status)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Account is not pending.");
		account.status = "APPROVED";
		accounts.save(account);
		return Map.of("status", account.status);
	}

	@PostMapping("/accounts/{id}/reject")
	public Map<String, String> rejectAccount(@PathVariable String id) {
		AccountDocument account = accounts.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
		if (!"PENDING".equals(account.status)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Account is not pending.");
		account.status = "REJECTED";
		accounts.save(account);
		return Map.of("status", account.status);
	}

	@GetMapping("/profiles/pending")
	public List<Representative> pendingProfiles() {
		return representatives.findPendingReviews().stream().map(profile -> {
			RepresentativeDocument view = profile;
			if (profile.pendingRevision != null) {
				view = new RepresentativeDocument();
				view.id = profile.id;
				view.accountId = profile.accountId;
				ProfileController.apply(profile.pendingRevision, view);
				view.updatedAt = profile.updatedAt;
			}
			return DirectoryService.toRepresentative(view);
		}).toList();
	}

	@PostMapping("/profiles/{id}/approve")
	public Map<String, String> approveProfile(@PathVariable String id) {
		RepresentativeDocument profile = representatives.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
		if (!"PENDING".equals(profile.reviewStatus) && profile.pendingRevision == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Profile is not pending review.");
		if (profile.pendingRevision != null) {
			ProfileController.apply(profile.pendingRevision, profile);
			profile.pendingRevision = null;
		}
		profile.reviewStatus = "APPROVED";
		profile.reviewNote = null;
		profile.publishedAt = Instant.now();
		representatives.save(profile);
		return Map.of("status", profile.reviewStatus);
	}

	@PostMapping("/profiles/{id}/reject")
	public Map<String, String> rejectProfile(@PathVariable String id, @Valid @RequestBody ReviewRequest request) {
		RepresentativeDocument profile = representatives.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found."));
		if (!"PENDING".equals(profile.reviewStatus) && profile.pendingRevision == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Profile is not pending review.");
		if (profile.pendingRevision != null && "APPROVED".equals(profile.reviewStatus)) {
			profile.pendingRevision = null;
		} else {
			profile.reviewStatus = "REJECTED";
		}
		profile.reviewNote = request.note();
		representatives.save(profile);
		return Map.of("status", profile.reviewStatus);
	}

	@GetMapping("/posts/pending")
	public List<PublicPost> pendingPosts() {
		return posts.findByReviewStatusOrderByCreatedAtAsc("PENDING").stream().map(directoryService::toPublicPost).toList();
	}

	@PostMapping("/posts/{id}/approve")
	public Map<String, String> approvePost(@PathVariable String id) {
		PostDocument post = posts.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
		if (!"PENDING".equals(post.reviewStatus)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Post is not pending review.");
		post.reviewStatus = "APPROVED";
		post.publishedAt = Instant.now();
		posts.save(post);
		return Map.of("status", post.reviewStatus);
	}

	@PostMapping("/posts/{id}/reject")
	public Map<String, String> rejectPost(@PathVariable String id) {
		PostDocument post = posts.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
		if (!"PENDING".equals(post.reviewStatus)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Post is not pending review.");
		post.reviewStatus = "REJECTED";
		posts.save(post);
		return Map.of("status", post.reviewStatus);
	}

	@GetMapping("/comments/pending")
	public List<Map<String, Object>> pendingComments() {
		return comments.findByReviewStatusOrderByCreatedAtAsc("PENDING").stream()
				.map(comment -> Map.<String, Object>of("id", comment.id, "postId", comment.postId, "body", comment.body,
						"createdAt", comment.createdAt)).toList();
	}

	@PostMapping("/comments/{id}/approve")
	public Map<String, String> approveComment(@PathVariable String id) {
		var comment = comments.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found."));
		if (!"PENDING".equals(comment.reviewStatus)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Comment is not pending review.");
		comment.reviewStatus = "APPROVED";
		comments.save(comment);
		return Map.of("status", comment.reviewStatus);
	}

	@PostMapping("/comments/{id}/reject")
	public Map<String, String> rejectComment(@PathVariable String id) {
		var comment = comments.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comment not found."));
		if (!"PENDING".equals(comment.reviewStatus)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Comment is not pending review.");
		comment.reviewStatus = "REJECTED";
		comments.save(comment);
		return Map.of("status", comment.reviewStatus);
	}
}
