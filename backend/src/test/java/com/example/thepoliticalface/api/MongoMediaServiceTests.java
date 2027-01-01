package com.example.thepoliticalface.api;

import com.mongodb.client.gridfs.model.GridFSFile;
import org.bson.Document;
import org.bson.types.ObjectId;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.gridfs.GridFsTemplate;
import org.springframework.mock.web.MockMultipartFile;

import java.io.InputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MongoMediaServiceTests {

	@Test
	void uploadStoresValidatedMediaAndReturnsPublicUrl() throws Exception {
		GridFsTemplate gridFsTemplate = mock(GridFsTemplate.class);
		MongoMediaService mediaService = new MongoMediaService(gridFsTemplate);
		ObjectId id = new ObjectId();
		byte[] pngHeader = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0};
		MockMultipartFile file = new MockMultipartFile("file", "image.png", "image/png", pngHeader);
		when(gridFsTemplate.store(any(InputStream.class), eq("media.png"), eq("image/png"), any(Document.class)))
				.thenReturn(id);

		String url = mediaService.upload("account-1", file);

		assertEquals("/api/public/media/" + id.toHexString() + ".png", url);
		verify(gridFsTemplate).store(any(InputStream.class), eq("media.png"), eq("image/png"), any(Document.class));
	}

	@Test
	void uploadRejectsDeclaredTypeWithDifferentContentSignature() {
		GridFsTemplate gridFsTemplate = mock(GridFsTemplate.class);
		MongoMediaService mediaService = new MongoMediaService(gridFsTemplate);
		MockMultipartFile file = new MockMultipartFile("file", "image.png", "image/png", "not a png".getBytes());

		assertThrows(IllegalArgumentException.class, () -> mediaService.upload("account-1", file));
		verify(gridFsTemplate, never()).store(any(InputStream.class), anyString(), anyString(), any());
	}

	@Test
	void ownershipRequiresTheUploadingAccount() {
		GridFsTemplate gridFsTemplate = mock(GridFsTemplate.class);
		MongoMediaService mediaService = new MongoMediaService(gridFsTemplate);
		ObjectId id = new ObjectId();
		GridFSFile storedFile = mock(GridFSFile.class);
		when(storedFile.getMetadata()).thenReturn(new Document("accountId", "account-1"));
		when(gridFsTemplate.findOne(any(Query.class))).thenReturn(storedFile);
		String url = "/api/public/media/" + id.toHexString() + ".jpg";

		assertTrue(mediaService.ownsMedia("account-1", url));
		assertFalse(mediaService.ownsMedia("account-2", url));
		assertFalse(mediaService.ownsMedia("account-1", "/api/public/media/invalid.jpg"));
		assertFalse(mediaService.ownsMedia("account-1", "https://external.example" + url));
		assertFalse(mediaService.ownsMedia("account-1", url + "?download=1"));
	}
}
