package com.example.thepoliticalface.api;

import java.time.Instant;
import java.util.List;

public record PublicPost(
		String id,
		String representativeId,
		String author,
		String title,
		String description,
		String category,
		String state,
		String location,
		String date,
		List<String> mediaUrls,
		long likes,
		long comments,
		String authorId,
		String wardCode,
		String districtCode,
		String postType) {
}
