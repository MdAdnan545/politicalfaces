package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Comparator;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class DirectoryService {

	private final RepresentativeRepository representatives;
	private final PostRepository posts;
	private final PostLikeRepository likes;
	private final CommentRepository comments;
	private final AccountRepository accounts;
	private final PartyLogoService partyLogos;

	public DirectoryService(RepresentativeRepository representatives, PostRepository posts,
			PostLikeRepository likes, CommentRepository comments, AccountRepository accounts,
			PartyLogoService partyLogos) {
		this.representatives = representatives;
		this.posts = posts;
		this.likes = likes;
		this.comments = comments;
		this.accounts = accounts;
		this.partyLogos = partyLogos;
	}

	public List<Representative> findRepresentatives(String state, String query) {
		List<RepresentativeDocument> people = state == null || state.isBlank()
				? representatives.findAllByRemovedAtIsNullOrderByUpdatedAtDesc()
				: representatives.findByStateIgnoreCaseAndRemovedAtIsNullOrderByUpdatedAtDesc(state.trim());
		Stream<RepresentativeDocument> result = people.stream();
		if (query != null && !query.isBlank()) {
			String term = query.trim().toLowerCase(Locale.ROOT);
			result = result.filter(person -> String.join(" ", nonNull(person.name), nonNull(person.office),
					nonNull(person.party), nonNull(person.state), nonNull(person.district),
					nonNull(person.constituency), nonNull(person.municipality), nonNull(person.ward))
					.toLowerCase(Locale.ROOT).contains(term));
		}
		List<RepresentativeDocument> filtered = result.toList();
		Map<String, String> logoUrls = partyLogos.logoUrlsFor(
				filtered.stream().map(person -> person.party).toList());
		return filtered.stream()
				.map(person -> toRepresentative(person, logoUrls.get(PartyLogoService.normalize(person.party))))
				.toList();
	}

	public List<PublicPost> findPosts(String state, String category, String wardCode, String districtCode) {
		Map<String, RepresentativeDocument> profiles = representatives.findAllByRemovedAtIsNullOrderByUpdatedAtDesc()
				.stream().collect(Collectors.toMap(person -> person.id, Function.identity(), (first, ignored) -> first));
		List<PublicPost> result = posts.findAllByOrderByCreatedAtDescIdAsc().stream()
				.map(post -> toPublicPost(post, profiles))
				.filter(post -> post != null)
				.filter(post -> state == null || state.isBlank() || equalsIgnoreCase(post.state(), state))
				.filter(post -> category == null || category.isBlank() || equalsIgnoreCase(post.category(), category))
				.sorted(Comparator.comparingInt((PublicPost post) -> proximityRank(post, wardCode, districtCode))
						.thenComparing(PublicPost::date, Comparator.nullsLast(Comparator.reverseOrder()))
						.thenComparing(PublicPost::id, Comparator.nullsLast(Comparator.naturalOrder())))
				.toList();
		return result;
	}

	public Representative findRepresentative(String id) {
		return representatives.findById(id).filter(person -> person.removedAt == null)
				.map(person -> toRepresentative(person, partyLogos.logoUrlsFor(List.of(
						person.party == null ? "" : person.party))
						.get(PartyLogoService.normalize(person.party))))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Representative profile not found."));
	}

	public List<PublicPost> postsForRepresentative(String representativeId) {
		findRepresentative(representativeId);
		return posts.findByRepresentativeIdOrderByCreatedAtDesc(representativeId)
				.stream().map(this::toPublicPost).toList();
	}

	public boolean postExists(String id) {
		return posts.findById(id).map(post -> post.representativeId == null
				|| representatives.findById(post.representativeId).filter(profile -> profile.removedAt == null).isPresent())
				.orElse(false);
	}

	public PublicPost toPublicPost(PostDocument post) {
		RepresentativeDocument profile = post.representativeId == null ? null : representatives.findById(post.representativeId)
				.filter(person -> person.removedAt == null).orElse(null);
		if (post.representativeId != null && profile == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Representative profile not found.");
		}
		return toPublicPost(post, profile);
	}

	private PublicPost toPublicPost(PostDocument post, Map<String, RepresentativeDocument> profiles) {
		RepresentativeDocument profile = post.representativeId == null ? null : profiles.get(post.representativeId);
		if (post.representativeId != null && profile == null) return null;
		return toPublicPost(post, profile);
	}

	private PublicPost toPublicPost(PostDocument post, RepresentativeDocument profile) {
		AccountDocument account = profile == null && post.authorAccountId != null
				? accounts.findById(post.authorAccountId).orElse(null) : null;
		String author = profile != null ? profile.name
				: nonNull(post.authorName).isBlank() && account != null
						? Stream.of(account.firstName, account.lastName).filter(value -> value != null && !value.isBlank())
								.collect(Collectors.joining(" "))
						: post.authorName;
		String state = profile != null ? profile.state : post.stateName;
		String ward = profile != null ? profile.ward : post.wardName;
		String municipality = profile == null ? post.municipalityName : profile.municipality;
		String constituency = profile != null ? profile.constituency : post.constituencyName;
		String district = profile != null ? profile.district : post.districtName;
		String location = Stream.of(ward, municipality, constituency, district)
				.filter(value -> value != null && !value.isBlank()).distinct().collect(Collectors.joining(", "));
		Instant createdAt = post.createdAt == null ? post.publishedAt : post.createdAt;
		return new PublicPost(post.id, post.representativeId, author == null ? "Community member" : author,
				post.title, post.description, post.category, state, location,
				createdAt == null ? null : createdAt.toString(),
				post.mediaUrls == null ? List.of() : List.copyOf(post.mediaUrls),
				likes.countByPostId(post.id), comments.countByPostId(post.id),
				profile != null ? profile.accountId : post.authorAccountId,
				profile == null ? post.wardCode : null,
				profile == null ? post.districtCode : null,
				profile == null ? "COMMUNITY" : "REPRESENTATIVE");
	}

	private int proximityRank(PublicPost post, String wardCode, String districtCode) {
		if (wardCode != null && !wardCode.isBlank() && equalsIgnoreCase(wardCode, post.wardCode())) return 0;
		if (districtCode != null && !districtCode.isBlank()
				&& equalsIgnoreCase(districtCode, post.districtCode())) return 1;
		return 2;
	}

	private boolean equalsIgnoreCase(String left, String right) {
		return left != null && right != null && left.trim().equalsIgnoreCase(right.trim());
	}

	public RepresentativeDocument requireOwnedProfile(String accountId) {
		return findOwnedProfile(accountId)
				.map(profile -> {
					if (profile.removedAt != null) {
						throw new ResponseStatusException(HttpStatus.FORBIDDEN,
								"Your profile was removed by an administrator: " + profile.removalReason);
					}
					return profile;
				})
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "Submit your profile before creating public posts."));
	}

	public Optional<RepresentativeDocument> findOwnedProfile(String accountId) {
		return representatives.findByAccountId(accountId);
	}

	private Representative toRepresentative(RepresentativeDocument person, String partyLogoUrl) {
		return new Representative(person.id, person.name, person.office, person.party, person.state, person.district,
				person.constituency, person.municipality, person.ward, person.photoUrl, person.status, person.bio,
				person.publicContact, person.previousRoles, person.education, person.intendedContests,
				person.citizenPoints, person.complaintsRaised, person.complaintsAddressed, person.badges,
				person.updatedAt, partyLogoUrl);
	}

	private String nonNull(String value) {
		return value == null ? "" : value;
	}
}
