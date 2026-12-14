package com.example.thepoliticalface.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "app.r2.enabled", havingValue = "true")
public class R2MediaService {

	private static final long MAX_BYTES = 25L * 1024 * 1024;
	private static final Map<String, String> EXTENSIONS = Map.of(
			"image/jpeg", "jpg",
			"image/png", "png",
			"image/webp", "webp",
			"video/mp4", "mp4",
			"video/webm", "webm");

	private final S3Client s3;
	private final String bucket;
	private final String publicBaseUrl;

	public R2MediaService(S3Client s3, @Value("${app.r2.bucket}") String bucket,
			@Value("${app.r2.public-base-url}") String publicBaseUrl) {
		this.s3 = s3;
		this.bucket = bucket;
		this.publicBaseUrl = publicBaseUrl.replaceAll("/+$", "");
		if (bucket.isBlank() || this.publicBaseUrl.isBlank()
				|| !this.publicBaseUrl.startsWith("https://")) {
			throw new IllegalStateException("R2_BUCKET and an HTTPS R2_PUBLIC_BASE_URL are required when R2 is enabled.");
		}
	}

	public String upload(String accountId, MultipartFile file) throws IOException {
		if (file.isEmpty() || file.getSize() > MAX_BYTES) {
			throw new IllegalArgumentException("Media files must be between 1 byte and 25 MB.");
		}
		String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
		String extension = EXTENSIONS.get(contentType);
		if (extension == null) {
			throw new IllegalArgumentException("Supported media types are JPEG, PNG, WebP, MP4, and WebM.");
		}
		if (!matchesContentSignature(file, contentType)) {
			throw new IllegalArgumentException("The selected file does not match its declared media type.");
		}
		String key = "representatives/" + accountId + "/" + UUID.randomUUID() + "." + extension;
		PutObjectRequest request = PutObjectRequest.builder()
				.bucket(bucket).key(key).contentType(contentType).build();
		try (InputStream input = file.getInputStream()) {
			s3.putObject(request, RequestBody.fromInputStream(input, file.getSize()));
		}
		return publicBaseUrl + "/" + key;
	}

	public boolean ownsMedia(String accountId, String url) {
		return url != null && url.startsWith(publicBaseUrl + "/representatives/" + accountId + "/")
				&& !url.contains("..");
	}

	private boolean matchesContentSignature(MultipartFile file, String contentType) throws IOException {
		try (InputStream input = file.getInputStream()) {
			byte[] header = input.readNBytes(12);
			return switch (contentType) {
				case "image/jpeg" -> header.length >= 3 && (header[0] & 0xff) == 0xff
						&& (header[1] & 0xff) == 0xd8 && (header[2] & 0xff) == 0xff;
				case "image/png" -> header.length >= 8 && (header[0] & 0xff) == 0x89
						&& header[1] == 'P' && header[2] == 'N' && header[3] == 'G';
				case "image/webp" -> header.length >= 12 && header[0] == 'R' && header[1] == 'I'
						&& header[2] == 'F' && header[3] == 'F' && header[8] == 'W'
						&& header[9] == 'E' && header[10] == 'B' && header[11] == 'P';
				case "video/mp4" -> header.length >= 8 && header[4] == 'f' && header[5] == 't'
						&& header[6] == 'y' && header[7] == 'p';
				case "video/webm" -> header.length >= 4 && (header[0] & 0xff) == 0x1a
						&& (header[1] & 0xff) == 0x45 && (header[2] & 0xff) == 0xdf
						&& (header[3] & 0xff) == 0xa3;
				default -> false;
			};
		}
	}
}
