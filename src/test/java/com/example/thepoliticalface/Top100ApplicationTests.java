package com.example.thepoliticalface;

import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
		"spring.data.mongodb.uri=mongodb://localhost:27017/politicalface",
		"spring.data.mongodb.auto-index-creation=false"
})
@AutoConfigureMockMvc
class Top100ApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean private AccountRepository accounts;
	@MockitoBean private RepresentativeRepository representatives;
	@MockitoBean private PostRepository posts;
	@MockitoBean private PostLikeRepository likes;
	@MockitoBean private CommentRepository comments;
	@MockitoBean private PasswordEncoder passwordEncoder;
	@MockitoBean private JwtEncoder jwtEncoder;

	@Test
	void publicDirectoryOnlyReturnsApprovedProfiles() throws Exception {
		RepresentativeDocument profile = new RepresentativeDocument();
		profile.id = "profile-1";
		profile.accountId = "account-1";
		profile.name = "Example Representative";
		profile.office = "Ward Councillor";
		profile.state = "Maharashtra";
		profile.district = "Pune";
		profile.reviewStatus = "APPROVED";
		profile.updatedAt = Instant.parse("2026-01-01T00:00:00Z");
		when(representatives.findByReviewStatusOrderByUpdatedAtDesc("APPROVED")).thenReturn(List.of(profile));

		mockMvc.perform(get("/api/public/representatives").param("state", "Maharashtra"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("Example Representative"))
				.andExpect(jsonPath("$[0].state").value("Maharashtra"))
				.andExpect(jsonPath("$[0].id").value("profile-1"));
	}

	@Test
	void publicPostsAreEmptyUntilModerationApprovesApost() throws Exception {
		when(representatives.findByReviewStatusOrderByUpdatedAtDesc("APPROVED")).thenReturn(List.of());
		when(posts.findByReviewStatusAndRepresentativeIdInOrderByCreatedAtDesc("APPROVED", List.of())).thenReturn(List.of());
		mockMvc.perform(get("/api/public/posts"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$").isEmpty());
	}

	@Test
	void adminQueueRequiresAnAdminRole() throws Exception {
		mockMvc.perform(get("/api/admin/accounts/pending"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void representativeDashboardRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/representative/me"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void authenticatedRepresentativeCannotEnterAdminQueue() throws Exception {
		mockMvc.perform(get("/api/admin/accounts/pending")
						.with(jwt().authorities(() -> "ROLE_REPRESENTATIVE")))
				.andExpect(status().isForbidden());
	}
}
