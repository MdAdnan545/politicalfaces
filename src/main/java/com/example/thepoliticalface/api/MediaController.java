package com.example.thepoliticalface.api;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/api/representative/media")
public class MediaController {

	private final ObjectProvider<R2MediaService> mediaServices;
	private final AuthService authService;

	public MediaController(ObjectProvider<R2MediaService> mediaServices, AuthService authService) {
		this.mediaServices = mediaServices;
		this.authService = authService;
	}

	@PostMapping
	public Map<String, String> upload(@RequestPart("file") MultipartFile file,
			@AuthenticationPrincipal Jwt jwt) throws IOException {
		authService.requireAccount(jwt.getSubject());
		R2MediaService media = mediaServices.getIfAvailable();
		if (media == null) {
			throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Media uploads are not configured.");
		}
		try {
			return Map.of("url", media.upload(jwt.getSubject(), file));
		} catch (IllegalArgumentException exception) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage(), exception);
		}
	}
}
