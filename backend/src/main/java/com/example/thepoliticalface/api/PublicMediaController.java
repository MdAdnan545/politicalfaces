package com.example.thepoliticalface.api;

import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/public/media")
public class PublicMediaController {

	private final MongoMediaService mediaService;

	public PublicMediaController(MongoMediaService mediaService) {
		this.mediaService = mediaService;
	}

	@GetMapping("/{filename}")
	public ResponseEntity<GridFsResource> get(@PathVariable String filename) {
		GridFsResource resource = mediaService.load(filename);
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(resource.getContentType()))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic())
				.header("X-Content-Type-Options", "nosniff")
				.body(resource);
	}
}
