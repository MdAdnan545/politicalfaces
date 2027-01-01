package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.PartyLogoService.PartyLogoView;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PartyLogoController {

	private static final long MAX_LOGO_BYTES = 5L * 1024 * 1024;
	private final PartyLogoService partyLogos;
	private final MongoMediaService media;

	public PartyLogoController(PartyLogoService partyLogos, MongoMediaService media) {
		this.partyLogos = partyLogos;
		this.media = media;
	}

	@GetMapping("/public/party-logos")
	public List<PartyLogoView> publicCatalog() {
		return partyLogos.publicCatalog();
	}

	@GetMapping("/admin/party-logos")
	public List<PartyLogoView> adminCatalog() {
		return partyLogos.publicCatalog();
	}

	@PostMapping("/admin/party-logos")
	public Map<String, Object> upload(@RequestParam String partyName,
			@RequestParam(required = false) String aliases,
			@RequestParam String license,
			@RequestParam String rightsBasis,
			@RequestParam String attribution,
			@RequestParam(required = false) String sourceUrl,
			@RequestParam boolean rightsConfirmed,
			@RequestParam("file") MultipartFile file,
			@AuthenticationPrincipal Jwt jwt) throws IOException {
		if (!rightsConfirmed) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Confirm that the logo may be stored and displayed by this service.");
		}
		if (file.isEmpty() || file.getSize() > MAX_LOGO_BYTES) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Party logos must be between 1 byte and 5 MB.");
		}
		String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(java.util.Locale.ROOT);
		if (!java.util.Set.of("image/jpeg", "image/png", "image/webp").contains(contentType)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Party logos must be JPEG, PNG, or WebP images.");
		}
		String logoUrl = media.upload(jwt.getSubject(), file);
		try {
			PartyLogoView result = partyLogos.save(partyName, splitLines(aliases), logoUrl,
					license, rightsBasis, attribution, sourceUrl, jwt.getSubject());
			return Map.of("message", "Party logo saved.", "partyLogo", result);
		} catch (RuntimeException failure) {
			try {
				media.deleteOwnedMedia(jwt.getSubject(), logoUrl);
			} catch (RuntimeException cleanupFailure) {
				failure.addSuppressed(cleanupFailure);
			}
			if (failure instanceof IllegalArgumentException invalid) {
				throw new ResponseStatusException(HttpStatus.BAD_REQUEST, invalid.getMessage(), invalid);
			}
			throw failure;
		}
	}

	private List<String> splitLines(String value) {
		return value == null ? List.of() : value.lines().toList();
	}
}
