package com.example.thepoliticalface.api;

import com.example.thepoliticalface.api.model.PartyLogoDocument;
import com.example.thepoliticalface.api.repository.PartyLogoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class PartyLogoService {

	private static final Pattern LATIN_MARKS = Pattern.compile("(?<=\\p{IsLatin})\\p{M}+");
	private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^\\p{L}\\p{N}\\p{M}]+");
	private final PartyLogoRepository partyLogos;

	public PartyLogoService(PartyLogoRepository partyLogos) {
		this.partyLogos = partyLogos;
	}

	public List<PartyLogoView> publicCatalog() {
		return partyLogos.findAll().stream()
				.sorted(java.util.Comparator.comparing(logo -> logo.partyName, String.CASE_INSENSITIVE_ORDER))
				.map(this::view)
				.toList();
	}

	public Map<String, String> logoUrlsFor(Collection<String> partyNames) {
		Set<String> requested = partyNames.stream().map(PartyLogoService::normalize)
				.filter(key -> !key.isBlank()).collect(java.util.stream.Collectors.toSet());
		if (requested.isEmpty()) return Map.of();

		Map<String, String> catalog = new HashMap<>();
		for (PartyLogoDocument logo : partyLogos.findAll()) {
			catalog.putIfAbsent(logo.normalizedName, logo.logoUrl);
			if (logo.normalizedAliases != null) {
				logo.normalizedAliases.forEach(alias -> catalog.putIfAbsent(alias, logo.logoUrl));
			}
		}
		Map<String, String> result = new HashMap<>();
		for (String key : requested) {
			String url = catalog.get(key);
			if (url != null && !url.isBlank()) result.put(key, url);
		}
		return Map.copyOf(result);
	}

	public PartyLogoView save(String partyName, List<String> aliases, String logoUrl, String license,
			String rightsBasis, String attribution, String sourceUrl, String uploadedBy) {
		String name = partyName == null ? "" : partyName.trim();
		String normalizedName = normalize(name);
		if (name.isBlank() || name.length() > 120 || normalizedName.isBlank()) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provide a valid party name up to 120 characters.");
		}
		if (logoUrl == null || logoUrl.isBlank() || license == null || license.isBlank() || license.length() > 120
				|| rightsBasis == null || rightsBasis.isBlank() || rightsBasis.length() > 500
				|| attribution == null || attribution.isBlank() || attribution.length() > 240) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
					"Provide the uploaded logo, license, rights basis, and attribution.");
		}
		String source = sourceUrl == null ? "" : sourceUrl.trim();
		if (!source.isBlank() && !isHttpsUrl(source)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Logo source URL must use HTTPS.");
		}
		List<String> cleanAliases = aliases == null ? List.of() : aliases.stream()
				.filter(alias -> alias != null && !alias.isBlank())
				.map(String::trim).distinct().limit(50).toList();
		if (cleanAliases.stream().anyMatch(alias -> alias.length() > 120 || normalize(alias).isBlank())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each party alias must be 120 characters or fewer.");
		}

		PartyLogoDocument existing = partyLogos.findByNormalizedName(normalizedName).orElse(null);
		String id = existing == null ? null : existing.id;
		Set<String> keys = new HashSet<>();
		keys.add(normalizedName);
		cleanAliases.stream().map(PartyLogoService::normalize).forEach(keys::add);
		for (PartyLogoDocument other : partyLogos.findAll()) {
			if (other.id != null && other.id.equals(id)) continue;
			if (keys.contains(other.normalizedName)
					|| other.normalizedAliases != null && other.normalizedAliases.stream().anyMatch(keys::contains)) {
				throw new ResponseStatusException(HttpStatus.CONFLICT,
						"A party name or alias is already assigned to another logo.");
			}
		}

		PartyLogoDocument document = existing == null ? new PartyLogoDocument() : existing;
		if (document.id == null) document.id = UUID.randomUUID().toString();
		document.partyName = name;
		document.normalizedName = normalizedName;
		document.aliases = cleanAliases;
		document.normalizedAliases = cleanAliases.stream().map(PartyLogoService::normalize).distinct().toList();
		document.logoUrl = logoUrl;
		document.license = license.trim();
		document.rightsBasis = rightsBasis.trim();
		document.attribution = attribution.trim();
		document.sourceUrl = source;
		document.uploadedBy = uploadedBy;
		document.updatedAt = Instant.now();
		return view(partyLogos.save(document));
	}

	public static String normalize(String value) {
		if (value == null) return "";
		String decomposed = Normalizer.normalize(value, Normalizer.Form.NFKD).toLowerCase(Locale.ROOT);
		return NON_ALPHANUMERIC.matcher(LATIN_MARKS.matcher(decomposed).replaceAll(""))
				.replaceAll(" ").trim().replaceAll("\\s+", " ");
	}

	private PartyLogoView view(PartyLogoDocument document) {
		return new PartyLogoView(document.id, document.partyName,
				document.aliases == null ? List.of() : List.copyOf(document.aliases),
				document.logoUrl, document.license, document.rightsBasis,
				document.attribution, document.sourceUrl, document.updatedAt);
	}

	private boolean isHttpsUrl(String value) {
		try {
			java.net.URI uri = java.net.URI.create(value);
			return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
					&& uri.getUserInfo() == null && uri.getFragment() == null;
		} catch (IllegalArgumentException exception) {
			return false;
		}
	}

	public record PartyLogoView(String id, String partyName, List<String> aliases, String logoUrl,
			String license, String rightsBasis, String attribution, String sourceUrl, Instant updatedAt) {}
}
