package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.CommunityPostResponse;
import com.example.thepoliticalface.api.dto.CommunityPostSubmission;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.repository.PostRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;
import java.util.UUID;

@RestController
@RequestMapping("/api/posts")
public class CommunityPostController {

	private static final Set<String> CATEGORIES = Set.of(
			"Top trending", "Upcoming campaigns", "Elections", "Latest news", "Political events");

	private final AuthService authService;
	private final GeographyService geography;
	private final PostRepository posts;
	private final MongoMediaService mediaService;

	public CommunityPostController(AuthService authService, GeographyService geography,
			PostRepository posts, MongoMediaService mediaService) {
		this.authService = authService;
		this.geography = geography;
		this.posts = posts;
		this.mediaService = mediaService;
	}

	@PostMapping
	public CommunityPostResponse createPost(@Valid @RequestBody CommunityPostSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		AccountDocument account = authService.requireAccount(jwt.getSubject());
		if (!"USER".equals(account.role) && !"REPRESENTATIVE".equals(account.role)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only user and representative accounts can publish community posts.");
		}
		String category = submission.category().trim();
		if (!CATEGORIES.contains(category)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported community category.");
		}
		if ((submission.latitude() == null) != (submission.longitude() == null)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide both latitude and longitude.");
		}
		if (submission.latitude() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Access the current incident location before publishing.");
		}
		List<String> mediaUrls = submission.mediaUrls() == null ? List.of() : submission.mediaUrls();
		if (mediaUrls.isEmpty()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add at least one image to your community post.");
		}
		if (mediaUrls.stream().anyMatch(url -> !mediaService.ownsMedia(account.id, url))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post media must be uploaded through your account's media service.");
		}

		AdministrativeLocation location = geography.locate(submission.latitude(), submission.longitude());
		if (location.ward() == null) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"No imported ward boundary covers this incident location.");
		}
		PostDocument post = new PostDocument();
		post.id = UUID.randomUUID().toString();
		post.authorAccountId = account.id;
		post.authorName = Stream.of(account.firstName, account.lastName)
				.filter(name -> name != null && !name.isBlank()).map(String::trim).reduce((a, b) -> a + " " + b).orElse("Community member");
		post.postType = "COMMUNITY";
		post.title = submission.title().trim();
		post.description = submission.description().trim();
		post.category = category;
		post.mediaUrls = List.copyOf(mediaUrls);
		post.createdAt = Instant.now();
		post.publishedAt = post.createdAt;
		applyLocation(post, location);
		posts.save(post);
		return new CommunityPostResponse(post.id, "Your post is now published.",
				post.wardCode, post.wardName, post.districtCode, post.districtName);
	}

	private void applyLocation(PostDocument post, AdministrativeLocation location) {
		if (location.state() != null) {
			post.stateCode = location.state().code();
			post.stateName = location.state().name();
		}
		if (location.district() != null) {
			post.districtCode = location.district().code();
			post.districtName = location.district().name();
		}
		if (location.constituency() != null) {
			post.constituencyCode = location.constituency().code();
			post.constituencyName = location.constituency().name();
		}
		if (location.municipality() != null) {
			post.municipalityCode = location.municipality().code();
			post.municipalityName = location.municipality().name();
		}
		if (location.ward() != null) {
			post.wardCode = location.ward().code();
			post.wardName = location.ward().name();
		}
	}
}
