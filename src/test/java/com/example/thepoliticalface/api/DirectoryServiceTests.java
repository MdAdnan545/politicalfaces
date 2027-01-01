package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DirectoryServiceTests {

	@Test
	void publicFeedIncludesCommunityAndLegacyRepresentativePostsAndRanksLocality() {
		RepresentativeRepository representatives = mock(RepresentativeRepository.class);
		PostRepository posts = mock(PostRepository.class);
		AccountRepository accounts = mock(AccountRepository.class);
		DirectoryService service = new DirectoryService(representatives, posts, mock(PostLikeRepository.class),
				mock(CommentRepository.class), accounts, mock(PartyLogoService.class));
		RepresentativeDocument profile = new RepresentativeDocument();
		profile.id = "profile-1";
		profile.accountId = "rep-account";
		profile.name = "Representative";
		profile.state = "State";
		profile.removedAt = null;
		when(representatives.findAllByRemovedAtIsNullOrderByUpdatedAtDesc()).thenReturn(List.of(profile));
		when(accounts.findById("member-1")).thenReturn(Optional.of(account("member-1")));
		when(posts.findAllByOrderByCreatedAtDescIdAsc()).thenReturn(List.of(
				communityPost("same-ward", "ward-1", "district-1", "COMMUNITY", "Latest news", "member-1",
						Instant.parse("2025-01-01T00:00:00Z")),
				communityPost("same-district", "ward-2", "district-1", "COMMUNITY", "Latest news", "member-1",
						Instant.parse("2025-03-01T00:00:00Z")),
				representativePost("legacy", "profile-1", Instant.parse("2025-04-01T00:00:00Z"))));

		List<PublicPost> feed = service.findPosts(null, "Latest news", "ward-1", "district-1");

		assertEquals(List.of("same-ward", "same-district"), feed.stream().map(PublicPost::id).toList());
		assertEquals("COMMUNITY", feed.get(0).postType());
		assertEquals("Jordan Taylor", feed.get(0).author());
		assertEquals("ward-1", feed.get(0).wardCode());
		assertEquals(1, service.findPosts(null, null, null, null).stream()
				.filter(post -> "REPRESENTATIVE".equals(post.postType())).count());
	}

	private static AccountDocument account(String id) {
		AccountDocument account = new AccountDocument();
		account.id = id;
		account.firstName = "Jordan";
		account.lastName = "Taylor";
		return account;
	}

	private static PostDocument communityPost(String id, String wardCode, String districtCode, String type,
			String category, String authorId, Instant createdAt) {
		PostDocument post = new PostDocument();
		post.id = id;
		post.authorAccountId = authorId;
		post.authorName = "Jordan Taylor";
		post.postType = type;
		post.category = category;
		post.wardCode = wardCode;
		post.districtCode = districtCode;
		post.createdAt = createdAt;
		return post;
	}

	private static PostDocument representativePost(String id, String representativeId, Instant createdAt) {
		PostDocument post = new PostDocument();
		post.id = id;
		post.representativeId = representativeId;
		post.category = "Representative update";
		post.createdAt = createdAt;
		return post;
	}
}
