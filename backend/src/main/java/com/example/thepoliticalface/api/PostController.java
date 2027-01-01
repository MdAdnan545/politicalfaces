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
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/representative")
public class PostController {

	private static final Set<String> WORK_CATEGORIES = Set.of(
			"Roads and infrastructure",
			"Education",
			"Healthcare",
			"Employment",
			"Water supply",
			"Electricity",
			"Women empowerment",
			"Youth development",
			"Environmental projects",
			"Public welfare schemes");

	private final DirectoryService directoryService;
	private final AuthService authService;
	private final PostRepository posts;
	private final PostLikeRepository likes;
	private final CommentRepository comments;
	private final MongoMediaService mediaService;

	public PostController(DirectoryService directoryService, AuthService authService, PostRepository posts,
			PostLikeRepository likes, CommentRepository comments, MongoMediaService mediaService) {
		this.directoryService = directoryService;
		this.authService = authService;
		this.posts = posts;
		this.likes = likes;
		this.comments = comments;
		this.mediaService = mediaService;
	}

	@GetMapping("/posts")
	public List<Map<String, Object>> ownPosts(@AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		RepresentativeDocument profile = directoryService.findOwnedProfile(jwt.getSubject()).orElse(null);
		if (profile == null || profile.removedAt != null) return List.of();
		return posts.findByRepresentativeIdOrderByCreatedAtDesc(profile.id).stream()
				.map(post -> Map.<String, Object>of("id", post.id, "title", post.title, "description", post.description,
						"category", post.category, "createdAt", post.createdAt,
						"mediaUrls", post.mediaUrls)).toList();
	}

	@PostMapping("/posts")
	public Map<String, String> createPost(@Valid @RequestBody PostSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		RepresentativeDocument profile = directoryService.requireOwnedProfile(jwt.getSubject());
		if (!WORK_CATEGORIES.contains(submission.category().trim())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a supported public work category.");
		}
		if (submission.mediaUrls() != null && !submission.mediaUrls().isEmpty()) {
			if (submission.mediaUrls().stream().anyMatch(url -> !mediaService.ownsMedia(jwt.getSubject(), url))) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Post media must be uploaded through the media service.");
			}
		}
		PostDocument post = new PostDocument();
		post.id = UUID.randomUUID().toString();
		post.representativeId = profile.id;
		post.title = submission.title().trim();
		post.description = submission.description().trim();
		post.category = submission.category().trim();
		post.mediaUrls = submission.mediaUrls() == null ? List.of() : List.copyOf(submission.mediaUrls());
		post.createdAt = Instant.now();
		post.publishedAt = post.createdAt;
		posts.save(post);
		return Map.of("id", post.id, "message", "Your post is now published.");
	}

	@PostMapping("/posts/{id}/like")
	public Map<String, Object> like(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		directoryService.requireOwnedProfile(jwt.getSubject());
		requirePost(id);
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
		authService.requireRepresentative(jwt.getSubject());
		requirePost(id);
		return Map.of("liked", likes.existsByPostIdAndAccountId(id, jwt.getSubject()),
				"likes", likes.countByPostId(id));
	}

	@DeleteMapping("/posts/{id}/like")
	public Map<String, Object> unlike(@PathVariable String id, @AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		requirePost(id);
		likes.deleteByPostIdAndAccountId(id, jwt.getSubject());
		return Map.of("liked", false, "likes", likes.countByPostId(id));
	}

	@PostMapping("/posts/{id}/comments")
	public Map<String, String> comment(@PathVariable String id, @Valid @RequestBody CommentSubmission submission,
			@AuthenticationPrincipal Jwt jwt) {
		authService.requireRepresentative(jwt.getSubject());
		directoryService.requireOwnedProfile(jwt.getSubject());
		requirePost(id);
		CommentDocument comment = new CommentDocument();
		comment.id = UUID.randomUUID().toString();
		comment.postId = id;
		comment.authorAccountId = jwt.getSubject();
		comment.body = submission.body().trim();
		comment.createdAt = Instant.now();
		comments.save(comment);
		return Map.of("message", "Your comment is now published.");
	}

	private void requirePost(String id) {
		if (!posts.existsById(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found.");
		}
	}
}
