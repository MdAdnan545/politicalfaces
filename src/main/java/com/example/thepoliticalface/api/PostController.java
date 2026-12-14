package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.CommentSubmission;
import com.example.thepoliticalface.api.dto.PostSubmission;
import com.example.thepoliticalface.api.model.CommentDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.PostLikeDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/representative")
public class PostController {

	private final DirectoryService directoryService;
	private final AuthService authService;
	private final PostRepository posts;
	private final PostLikeRepository likes;
	private final CommentRepository comments;
	private final ObjectProvider<R2MediaService> mediaServices;

	public PostController(DirectoryService directoryService, AuthService authService, PostRepository posts,
			PostLikeRepository likes, CommentRepository comments, ObjectProvider<R2MediaService> mediaServices) {
		this.directoryService = directoryService;
		this.authService = authService;
		this.posts = posts;
		this.likes = likes;
		this.comments = comments;
		this.mediaServices = mediaServices;
	}

	@GetMapping("/posts")
	public List<Map<String, Object>> ownPosts(@AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		RepresentativeDocument profile = directoryService.requireOwnedProfile(jwt.getSubject());
		return posts.findByRepresentativeIdOrderByCreatedAtDesc(profile.id).stream()
				.map(post -> Map.<String, Object>of("id", post.id, "title", post.title, "description", post.description,
						"category", post.category, "reviewStatus", post.reviewStatus, "createdAt", post.createdAt,
						"mediaUrls", post.mediaUrls)).toList();
	}

	@PostMapping("/posts")
	public Map<String, String> createPost(@Valid @RequestBody PostSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		RepresentativeDocument profile = directoryService.requireOwnedProfile(jwt.getSubject());
		if (!"APPROVED".equals(profile.reviewStatus)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your public profile must be approved before posting.");
		}
		if (submission.mediaUrls() != null && !submission.mediaUrls().isEmpty()) {
			R2MediaService media = mediaServices.getIfAvailable();
			if (media == null || submission.mediaUrls().stream().anyMatch(url -> !media.ownsMedia(jwt.getSubject(), url))) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post media must be uploaded through the configured media service.");
			}
		}
		PostDocument post = new PostDocument();
		post.id = UUID.randomUUID().toString();
		post.representativeId = profile.id;
		post.title = submission.title().trim();
		post.description = submission.description().trim();
		post.category = submission.category().trim();
		post.mediaUrls = submission.mediaUrls() == null ? List.of() : List.copyOf(submission.mediaUrls());
		post.reviewStatus = "PENDING";
		post.createdAt = Instant.now();
		posts.save(post);
		return Map.of("id", post.id, "status", post.reviewStatus,
				"message", "Post submitted for administrator review.");
	}

	@PostMapping("/posts/{id}/like")
	public Map<String, Object> like(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		directoryService.requireOwnedProfile(jwt.getSubject());
		requirePublishedPost(id);
		if (!likes.existsByPostIdAndAccountId(id, jwt.getSubject())) {
			PostLikeDocument like = new PostLikeDocument();
			like.id = UUID.randomUUID().toString();
			like.postId = id;
			like.accountId = jwt.getSubject();
			like.createdAt = Instant.now();
			likes.save(like);
		}
		return Map.of("liked", true, "likes", likes.countByPostId(id));
	}

	@GetMapping("/posts/{id}/like")
	public Map<String, Object> likeStatus(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		requirePublishedPost(id);
		return Map.of("liked", likes.existsByPostIdAndAccountId(id, jwt.getSubject()),
				"likes", likes.countByPostId(id));
	}

	@DeleteMapping("/posts/{id}/like")
	public Map<String, Object> unlike(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		requirePublishedPost(id);
		likes.deleteByPostIdAndAccountId(id, jwt.getSubject());
		return Map.of("liked", false, "likes", likes.countByPostId(id));
	}

	@PostMapping("/posts/{id}/comments")
	public Map<String, String> comment(@PathVariable String id, @Valid @RequestBody CommentSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		authService.requireAccount(jwt.getSubject());
		directoryService.requireOwnedProfile(jwt.getSubject());
		requirePublishedPost(id);
		CommentDocument comment = new CommentDocument();
		comment.id = UUID.randomUUID().toString();
		comment.postId = id;
		comment.authorAccountId = jwt.getSubject();
		comment.body = submission.body().trim();
		comment.reviewStatus = "PENDING";
		comment.createdAt = Instant.now();
		comments.save(comment);
		return Map.of("status", comment.reviewStatus, "message", "Comment submitted for review.");
	}

	private void requirePublishedPost(String id) {
		PostDocument post = posts.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found."));
		if (!"APPROVED".equals(post.reviewStatus)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found.");
		}
	}
}
