package com.example.thepoliticalface;

import com.example.thepoliticalface.api.model.RepresentativeDocument;
import com.example.thepoliticalface.api.model.PostDocument;
import com.example.thepoliticalface.api.model.AccountDocument;
import com.example.thepoliticalface.api.model.BoundaryDocument;
import com.example.thepoliticalface.api.repository.AccountRepository;
import com.example.thepoliticalface.api.repository.BoundaryRepository;
import com.example.thepoliticalface.api.repository.CommentRepository;
import com.example.thepoliticalface.api.repository.PostLikeRepository;
import com.example.thepoliticalface.api.repository.PostRepository;
import com.example.thepoliticalface.api.repository.RepresentativeRepository;
import com.example.thepoliticalface.api.repository.PartyLogoRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
		"spring.mongodb.uri=mongodb://localhost:27017/politicalface",
		"spring.data.mongodb.auto-index-creation=false"
})
@AutoConfigureMockMvc
class Top100ApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean private AccountRepository accounts;
	@MockitoBean private BoundaryRepository boundaries;
	@MockitoBean private RepresentativeRepository representatives;
	@MockitoBean private PartyLogoRepository partyLogos;
	@MockitoBean private PostRepository posts;
	@MockitoBean private PostLikeRepository likes;
	@MockitoBean private CommentRepository comments;
	@MockitoBean private PasswordEncoder passwordEncoder;
	@MockitoBean private JwtEncoder jwtEncoder;

	@Test
	void publicDirectoryReturnsSubmittedProfilesDirectly() throws Exception {
		RepresentativeDocument profile = new RepresentativeDocument();
		profile.id = "profile-1";
		profile.accountId = "account-1";
		profile.name = "Example Representative";
		profile.office = "Ward Councillor";
		profile.state = "Maharashtra";
		profile.district = "Pune";
		profile.updatedAt = Instant.parse("2026-01-01T00:00:00Z");
		when(representatives.findByStateIgnoreCaseAndRemovedAtIsNullOrderByUpdatedAtDesc("Maharashtra"))
				.thenReturn(List.of(profile));

		mockMvc.perform(get("/api/public/representatives").param("state", "Maharashtra"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("Example Representative"))
				.andExpect(jsonPath("$[0].state").value("Maharashtra"))
				.andExpect(jsonPath("$[0].id").value("profile-1"));
	}

	@Test
	void submittedPostsArePublicImmediately() throws Exception {
		RepresentativeDocument profile = new RepresentativeDocument();
		profile.id = "profile-1";
		profile.name = "Example Representative";
		profile.state = "Maharashtra";
		profile.district = "Pune";
		when(representatives.findAllByRemovedAtIsNullOrderByUpdatedAtDesc()).thenReturn(List.of(profile));
		when(representatives.findById(profile.id)).thenReturn(Optional.of(profile));

		PostDocument post = new PostDocument();
		post.id = "post-1";
		post.representativeId = profile.id;
		post.title = "Community update";
		post.description = "Update details";
		post.category = "Community";
		post.createdAt = Instant.parse("2026-01-01T00:00:00Z");
		post.mediaUrls = List.of();
		when(posts.findAllByOrderByCreatedAtDescIdAsc())
				.thenReturn(List.of(post));

		mockMvc.perform(get("/api/public/posts"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].title").value("Community update"));
	}

	@Test
	void publicBoundaryLocateAcceptsCoordinatesInJsonAndReturnsOnlyHierarchy() throws Exception {
		BoundaryDocument state = new BoundaryDocument();
		state.code = "state-1";
		state.name = "State";
		state.level = "STATE";
		state.geometry = java.util.Map.of("type", "Polygon", "coordinates", List.of(List.of(
				List.of(70.0, 10.0), List.of(80.0, 10.0), List.of(80.0, 20.0),
				List.of(70.0, 20.0), List.of(70.0, 10.0))));
		when(boundaries.findContainingPoint(ArgumentMatchers.any())).thenReturn(List.of(state));

		mockMvc.perform(post("/api/public/boundaries/locate")
						.contentType(APPLICATION_JSON)
						.content("{\"latitude\":12.5,\"longitude\":78.5}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.state.code").value("state-1"))
				.andExpect(jsonPath("$.state.name").value("State"))
				.andExpect(jsonPath("$.ward").value(nullValue()));
	}

	@Test
	void representativeDashboardRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/representative/me"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void signupIsAvailableWithoutAuthentication() throws Exception {
		when(accounts.existsByEmail("person@example.com")).thenReturn(false);
		when(passwordEncoder.encode("a-secure-password")).thenReturn("hashed-password");
		when(accounts.save(ArgumentMatchers.any(AccountDocument.class))).thenAnswer(call -> call.getArgument(0));
		when(jwtEncoder.encode(ArgumentMatchers.any(JwtEncoderParameters.class))).thenReturn(
				Jwt.withTokenValue("access-token").header("alg", "HS256").subject("account-1").build());

		mockMvc.perform(post("/api/auth/signup")
						.contentType(APPLICATION_JSON)
						.content("""
								{"email":"person@example.com","password":"a-secure-password","firstName":"Jordan","lastName":"Taylor","country":"India","city":"Pune"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.role").value("USER"));
	}

	@Test
	void authMeRequiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/auth/me"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void representativeCannotAccessAdministrativeRoutes() throws Exception {
		mockMvc.perform(get("/api/admin/boundaries/layers")
						.with(jwt().authorities(() -> "ROLE_REPRESENTATIVE")))
				.andExpect(status().isForbidden());
	}

	@Test
	void superAdminCanViewRegisteredUsers() throws Exception {
		AccountDocument account = new AccountDocument();
		account.id = "account-1";
		account.email = "person@example.com";
		account.role = "USER";
		account.status = "ACTIVE";
		when(accounts.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(account));
		when(representatives.findAll()).thenReturn(List.of());

		mockMvc.perform(get("/api/admin/users")
						.with(jwt().authorities(() -> "ROLE_ADMIN")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.users[0].email").value("person@example.com"))
				.andExpect(jsonPath("$.users[0].role").value("USER"))
				.andExpect(jsonPath("$.removedProfiles").isEmpty());
	}

	@Test
	void superAdminRemovesProfileWithRequiredReason() throws Exception {
		RepresentativeDocument profile = new RepresentativeDocument();
		profile.id = "profile-1";
		profile.accountId = "account-1";
		when(representatives.findById("profile-1")).thenReturn(Optional.of(profile));

		mockMvc.perform(delete("/api/admin/profiles/profile-1")
						.with(jwt().authorities(() -> "ROLE_ADMIN"))
						.contentType(APPLICATION_JSON)
						.content("{\"reason\":\"Identity could not be verified\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.profileId").value("profile-1"));

		org.junit.jupiter.api.Assertions.assertEquals("Identity could not be verified", profile.removalReason);
		org.junit.jupiter.api.Assertions.assertNotNull(profile.removedAt);
		verify(representatives).save(profile);
	}
}
