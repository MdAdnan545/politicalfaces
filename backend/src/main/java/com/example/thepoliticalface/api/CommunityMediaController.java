package com.example.thepoliticalface.api;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Map;

@RestController
public class CommunityMediaController {

	private final MongoMediaService mediaService;
	private final AuthService authService;

	public CommunityMediaController(MongoMediaService mediaService, AuthService authService) {
		this.mediaService = mediaService;
		this.authService = authService;
	}

	@PostMapping("/api/media")
	public Map<String, String> upload(@RequestPart("file") MultipartFile file,
			@AuthenticationPrincipal Jwt jwt) throws IOException {
		authService.requireAccount(jwt.getSubject());
		try {
			return Map.of("url", mediaService.upload(jwt.getSubject(), file));
		} catch (IllegalArgumentException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage(), exception);
		}
	}
}
