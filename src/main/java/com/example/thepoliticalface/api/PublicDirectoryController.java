package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.dto.BoundaryLocateRequest;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicDirectoryController {

	private final DirectoryService directoryService;
	private final RepresentativeRepository representatives;
	private final CommentRepository comments;
	private final GeographyService geography;

	public PublicDirectoryController(DirectoryService directoryService, RepresentativeRepository representatives,
			CommentRepository comments, GeographyService geography) {
		this.directoryService = directoryService;
		this.representatives = representatives;
		this.comments = comments;
		this.geography = geography;
	}

	@GetMapping("/representatives")
	public List<Representative> representatives(
			@RequestParam(required = false) String state,
			@RequestParam(required = false) String query) {
		return directoryService.findRepresentatives(state, query);
	}

	@GetMapping("/representatives/{id}")
	public Representative representative(@PathVariable String id) {
		return directoryService.findRepresentative(id);
	}

	@GetMapping("/representatives/{id}/posts")
	public List<PublicPost> representativePosts(@PathVariable String id) {
		return directoryService.postsForRepresentative(id);
	}

	@GetMapping("/posts")
	public List<PublicPost> posts(@RequestParam(required = false) String state,
			@RequestParam(required = false) String category,
			@RequestParam(required = false) String wardCode,
			@RequestParam(required = false) String districtCode) {
		return directoryService.findPosts(state, category, wardCode, districtCode);
	}

	@PostMapping("/boundaries/locate")
	public AdministrativeLocation locate(@Valid @RequestBody BoundaryLocateRequest request) {
		return geography.locate(request.latitude(), request.longitude());
	}

	@GetMapping("/posts/{id}/comments")
	public List<Map<String, Object>> comments(@PathVariable String id) {
		if (!directoryService.postExists(id)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found.");
		}
		return comments.findByPostIdOrderByCreatedAtAsc(id).stream()
				.map(comment -> {
					RepresentativeDocument author = representatives.findByAccountId(comment.authorAccountId).orElse(null);
					return Map.<String, Object>of("id", comment.id, "body", comment.body,
							"author", author == null || author.removedAt != null
									? "Public representative" : author.name,
							"createdAt", comment.createdAt);
				}).toList();
	}
}
