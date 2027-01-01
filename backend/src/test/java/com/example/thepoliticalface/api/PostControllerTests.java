package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.dto.PostSubmission;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.RepresentativeDocument;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.anyString;

class PostControllerTests {
	private static final List<String> WORK_CATEGORIES = List.of(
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

	@Test
	void acceptsEachSupportedPublicWorkCategory() {
		DirectoryService directoryService = mock(DirectoryService.class);
		AuthService authService = mock(AuthService.class);
		PostRepository posts = mock(PostRepository.class);
		PostController controller = new PostController(directoryService, authService, posts,
				mock(PostLikeRepository.class), mock(CommentRepository.class), mock(MongoMediaService.class));
		when(directoryService.requireOwnedProfile("account-1")).thenReturn(new RepresentativeDocument());
		Jwt jwt = Jwt.withTokenValue("test-token").header("alg", "none").subject("account-1").build();

		for (String category : WORK_CATEGORIES) {
			controller.createPost(new PostSubmission("Work update", "Details", category, List.of(), true), jwt);
		}

		verify(posts, times(WORK_CATEGORIES.size())).save(any(PostDocument.class));
	}

	@Test
	void rejectsUnsupportedPublicWorkCategory() {
		DirectoryService directoryService = mock(DirectoryService.class);
		AuthService authService = mock(AuthService.class);
		PostRepository posts = mock(PostRepository.class);
		PostController controller = new PostController(directoryService, authService, posts,
				mock(PostLikeRepository.class), mock(CommentRepository.class), mock(MongoMediaService.class));
		when(directoryService.requireOwnedProfile("account-1")).thenReturn(new RepresentativeDocument());
		Jwt jwt = Jwt.withTokenValue("test-token").header("alg", "none").subject("account-1").build();

		assertThrows(ResponseStatusException.class, () -> controller.createPost(
				new PostSubmission("Work update", "Details", "Community", List.of(), true), jwt));

		verify(posts, never()).save(any(PostDocument.class));
	}
}
