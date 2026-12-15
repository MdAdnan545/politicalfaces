package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.anyString;

class PostControllerTests {

	@Test
	void ownPostsAreEmptyWhenRepresentativeHasNotCreatedAProfile() {
		DirectoryService directoryService = mock(DirectoryService.class);
		AuthService authService = mock(AuthService.class);
		PostRepository posts = mock(PostRepository.class);
		PostController controller = new PostController(directoryService, authService, posts,
				mock(PostLikeRepository.class), mock(CommentRepository.class), mock(MongoMediaService.class));
		when(directoryService.findOwnedProfile("account-1")).thenReturn(Optional.empty());
		Jwt jwt = Jwt.withTokenValue("test-token").header("alg", "none").subject("account-1").build();

		assertTrue(controller.ownPosts(jwt).isEmpty());
		verify(posts, never()).findByRepresentativeIdOrderByCreatedAtDesc(anyString());
	}
}
