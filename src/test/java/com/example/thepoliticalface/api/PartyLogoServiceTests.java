package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.PartyLogoDocument;
import com.example.thepoliticalface.api.repository.PartyLogoRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PartyLogoServiceTests {

	@Test
	void resolvesPartyNamesUsingNormalizedAliases() {
		PartyLogoRepository repository = mock(PartyLogoRepository.class);
		PartyLogoDocument logo = new PartyLogoDocument();
		logo.normalizedName = "bharatiya janata party";
		logo.normalizedAliases = List.of("bjp", "cafe party");
		logo.logoUrl = "/api/public/media/logo.png";
		when(repository.findAll()).thenReturn(List.of(logo));
		PartyLogoService service = new PartyLogoService(repository);

		assertEquals(Map.of(
				"bjp", "/api/public/media/logo.png",
				"cafe party", "/api/public/media/logo.png",
				"bharatiya janata party", "/api/public/media/logo.png"),
				service.logoUrlsFor(List.of("BJP", "Café Party", "Bharatiya Janata Party", "unknown")));
	}

	@Test
	void normalizesDiacriticsAndUnicodePartyNames() {
		assertEquals("cafe party", PartyLogoService.normalize("Café Party"));
		assertEquals("भारतीय जनता पार्टी", PartyLogoService.normalize("भारतीय जनता पार्टी"));
	}
}
