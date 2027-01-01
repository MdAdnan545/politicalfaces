package com.example.thepoliticalface.api;

import com.mongodb.client.gridfs.model.GridFSFile;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class MongoMediaService {

	private static final long MAX_BYTES = 25L * 1024 * 1024;
	private static final String PUBLIC_PATH = "/api/public/media/";
	private static final Map<String, String> EXTENSIONS = Map.of(
			"image/jpeg", "jpg",
			"image/png", "png",
			"image/webp", "webp",
			"video/mp4", "mp4",
			"video/webm", "webm");
	private static final Pattern MEDIA_FILENAME = Pattern.compile("^([a-fA-F0-9]{24})\\.(jpg|png|webp|mp4|webm)$");

	private final GridFsTemplate gridFsTemplate;

	public MongoMediaService(GridFsTemplate gridFsTemplate) {
		this.gridFsTemplate = gridFsTemplate;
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

		Document metadata = new Document("accountId", accountId);
		ObjectId id;
		try (InputStream input = file.getInputStream()) {
			id = gridFsTemplate.store(input, "media." + extension, contentType, metadata);
		}
		return PUBLIC_PATH + id.toHexString() + "." + extension;
	}

	public boolean ownsMedia(String accountId, String url) {
		String filename = filenameFromUrl(url);
		if (filename == null) return false;
		Matcher matcher = MEDIA_FILENAME.matcher(filename);
		if (!matcher.matches()) return false;

		GridFSFile file = findFile(matcher.group(1));
		Document metadata = file == null ? null : file.getMetadata();
		return metadata != null && accountId != null && accountId.equals(metadata.getString("accountId"));
	}

	public void deleteOwnedMedia(String accountId, String url) {
		String filename = filenameFromUrl(url);
		Matcher matcher = filename == null ? null : MEDIA_FILENAME.matcher(filename);
		if (matcher == null || !matcher.matches()) {
			throw new IllegalArgumentException("Invalid media URL.");
		}
		GridFSFile file = findFile(matcher.group(1));
		Document metadata = file == null ? null : file.getMetadata();
		if (metadata == null || accountId == null || !accountId.equals(metadata.getString("accountId"))) {
			throw new IllegalArgumentException("Media is not owned by this account.");
		}
		gridFsTemplate.delete(Query.query(Criteria.where("_id").is(new ObjectId(matcher.group(1)))));
	}

	public GridFsResource load(String filename) {
		Matcher matcher = MEDIA_FILENAME.matcher(filename);
		if (!matcher.matches()) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found.");
		}
		GridFSFile file = findFile(matcher.group(1));
		if (file == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Media not found.");
		}
		return gridFsTemplate.getResource(file);
	}

	private GridFSFile findFile(String id) {
		return gridFsTemplate.findOne(Query.query(Criteria.where("_id").is(new ObjectId(id))));
	}

	private String filenameFromUrl(String url) {
		if (url == null || url.isBlank()) return null;
		try {
			URI uri = URI.create(url);
			String path = uri.getPath();
			if (uri.getScheme() != null || uri.getRawAuthority() != null
					|| uri.getRawQuery() != null || uri.getRawFragment() != null
					|| path == null || !path.startsWith(PUBLIC_PATH)) return null;
			return path.substring(PUBLIC_PATH.length());
		} catch (IllegalArgumentException exception) {
			return null;
		}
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
