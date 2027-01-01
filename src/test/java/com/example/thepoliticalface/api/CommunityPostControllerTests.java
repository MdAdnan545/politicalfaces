package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.dto.CommunityPostSubmission;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.repository.PostRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CommunityPostControllerTests {

	@Test
	void createsCommunityPostWithResolvedLocationButNoCoordinates() {
		AuthService auth = mock(AuthService.class);
		GeographyService geography = mock(GeographyService.class);
		PostRepository posts = mock(PostRepository.class);
		MongoMediaService media = mock(MongoMediaService.class);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.role = "USER";
		account.firstName = "Jordan";
		account.lastName = "Taylor";
		when(auth.requireAccount("account-1")).thenReturn(account);
		when(geography.locate(12.5, 78.5)).thenReturn(new AdministrativeLocation(
				null, new AdministrativeLocation.BoundaryReference("district-1", "District"),
				null, null, new AdministrativeLocation.BoundaryReference("ward-1", "Ward")));
		String mediaUrl = "/api/public/media/0123456789abcdef01234567.jpg";
		when(media.ownsMedia("account-1", mediaUrl)).thenReturn(true);
		Jwt jwt = Jwt.withTokenValue("token").header("alg", "none").subject("account-1").build();
		CommunityPostController controller = new CommunityPostController(auth, geography, posts, media);

		var response = controller.createPost(new CommunityPostSubmission("Title", "Description", "Latest news",
				List.of(mediaUrl), 12.5, 78.5), jwt);

		assertEquals("ward-1", response.wardCode());
		verify(posts).save(org.mockito.ArgumentMatchers.argThat(post ->
				"COMMUNITY".equals(post.postType) && "account-1".equals(post.authorAccountId)
						&& "ward-1".equals(post.wardCode) && post.createdAt != null));
		verify(geography).locate(12.5, 78.5);
	}

	@Test
	void rejectsMediaNotOwnedByThePostAuthor() {
		AuthService auth = mock(AuthService.class);
		GeographyService geography = mock(GeographyService.class);
		PostRepository posts = mock(PostRepository.class);
		MongoMediaService media = mock(MongoMediaService.class);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.role = "USER";
		when(auth.requireAccount("account-1")).thenReturn(account);
		when(media.ownsMedia("account-1", "/api/public/media/0123456789abcdef01234567.jpg")).thenReturn(false);
		when(geography.locate(12.5, 78.5)).thenReturn(new AdministrativeLocation(
				null, new AdministrativeLocation.BoundaryReference("district-1", "District"),
				null, null, new AdministrativeLocation.BoundaryReference("ward-1", "Ward")));
		Jwt jwt = Jwt.withTokenValue("token").header("alg", "none").subject("account-1").build();
		CommunityPostController controller = new CommunityPostController(auth, geography, posts, media);

		assertThrows(ResponseStatusException.class, () -> controller.createPost(new CommunityPostSubmission(
				"Title", "Description", "Latest news", List.of("/api/public/media/0123456789abcdef01234567.jpg"),
				12.5, 78.5), jwt));

		verify(posts, never()).save(any(PostDocument.class));
	}

	@Test
	void requiresAnImportedWardForCommunityPosts() {
		AuthService auth = mock(AuthService.class);
		GeographyService geography = mock(GeographyService.class);
		PostRepository posts = mock(PostRepository.class);
		MongoMediaService media = mock(MongoMediaService.class);
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.role = "USER";
		when(auth.requireAccount("account-1")).thenReturn(account);
		String mediaUrl = "/api/public/media/0123456789abcdef01234567.jpg";
		when(media.ownsMedia("account-1", mediaUrl)).thenReturn(true);
		when(geography.locate(12.5, 78.5)).thenReturn(new AdministrativeLocation(
				null, new AdministrativeLocation.BoundaryReference("district-1", "District"),
				null, null, null));
		Jwt jwt = Jwt.withTokenValue("token").header("alg", "none").subject("account-1").build();
		CommunityPostController controller = new CommunityPostController(auth, geography, posts, media);

		assertThrows(ResponseStatusException.class, () -> controller.createPost(new CommunityPostSubmission(
				"Title", "Description", "Latest news", List.of(mediaUrl), 12.5, 78.5), jwt));

		verify(posts, never()).save(any(PostDocument.class));
	}
}
