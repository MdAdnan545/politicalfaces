package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class DirectoryService {

	private final RepresentativeRepository representatives;
	private final PostRepository posts;
	private final PostLikeRepository likes;
	private final CommentRepository comments;

	public DirectoryService(RepresentativeRepository representatives, PostRepository posts,
			PostLikeRepository likes, CommentRepository comments) {
		this.representatives = representatives;
		this.posts = posts;
		this.likes = likes;
		this.comments = comments;
	}

	public List<Representative> findRepresentatives(String state, String query) {
		Stream<RepresentativeDocument> result = representatives.findByReviewStatusOrderByUpdatedAtDesc("APPROVED").stream();
		if (state != null && !state.isBlank()) {
			result = result.filter(person -> person.state.equalsIgnoreCase(state.trim()));
		}
		if (query != null && !query.isBlank()) {
			String term = query.trim().toLowerCase(Locale.ROOT);
			result = result.filter(person -> String.join(" ", nonNull(person.name), nonNull(person.office),
					nonNull(person.party), nonNull(person.state), nonNull(person.district),
					nonNull(person.constituency), nonNull(person.municipality), nonNull(person.ward))
					.toLowerCase(Locale.ROOT).contains(term));
		}
		return result.map(DirectoryService::toRepresentative).toList();
	}

	public List<PublicPost> findPosts(String state) {
		List<RepresentativeDocument> people = representatives.findByReviewStatusOrderByUpdatedAtDesc("APPROVED");
		if (state != null && !state.isBlank()) {
			people = people.stream().filter(person -> person.state.equalsIgnoreCase(state.trim())).toList();
		}
		List<String> profileIds = people.stream().map(person -> person.id).toList();
		return posts.findByReviewStatusAndRepresentativeIdInOrderByCreatedAtDesc("APPROVED", profileIds)
				.stream().map(this::toPublicPost).toList();
	}

	public Representative findRepresentative(String id) {
		return representatives.findByIdAndReviewStatus(id, "APPROVED")
				.map(DirectoryService::toRepresentative)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Representative profile not found."));
	}

	public List<PublicPost> postsForRepresentative(String representativeId) {
		findRepresentative(representativeId);
		return posts.findByReviewStatusAndRepresentativeIdOrderByCreatedAtDesc("APPROVED", representativeId)
				.stream().map(this::toPublicPost).toList();
	}

	public boolean postExists(String id) {
		return posts.findById(id).filter(post -> "APPROVED".equals(post.reviewStatus)).isPresent();
	}

	public PublicPost toPublicPost(PostDocument post) {
		RepresentativeDocument profile = representatives.findByIdAndReviewStatus(post.representativeId, "APPROVED")
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Representative profile not found."));
		String location = Stream.of(profile.ward, profile.constituency, profile.district)
				.filter(value -> value != null && !value.isBlank()).distinct().collect(Collectors.joining(", "));
		return new PublicPost(post.id, post.representativeId, profile.name, post.title, post.description, post.category,
				profile.state, location, post.createdAt.toString(), post.mediaUrls,
				likes.countByPostId(post.id), comments.countByPostIdAndReviewStatus(post.id, "APPROVED"));
	}

	public RepresentativeDocument requireOwnedProfile(String accountId) {
		return findOwnedProfile(accountId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Submit your profile before creating public posts."));
	}

	public Optional<RepresentativeDocument> findOwnedProfile(String accountId) {
		return representatives.findByAccountId(accountId);
	}

	public static Representative toRepresentative(RepresentativeDocument person) {
		return new Representative(person.id, person.name, person.office, person.party, person.state, person.district,
				person.constituency, person.municipality, person.ward, person.photoUrl, person.status, person.bio,
				person.publicContact, person.previousRoles, person.education, person.intendedContests, person.updatedAt);
	}

	private String nonNull(String value) {
		return value == null ? "" : value;
	}
}
