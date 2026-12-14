package com.example.thepoliticalface.api;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

@Configuration
@ConditionalOnProperty(name = "app.r2.enabled", havingValue = "true")
public class R2Configuration {

	@Bean
	S3Client r2S3Client(@Value("${app.r2.endpoint}") String endpoint,
			@Value("${app.r2.access-key}") String accessKey,
			@Value("${app.r2.secret-key}") String secretKey) {
		if (endpoint.isBlank() || accessKey.isBlank() || secretKey.isBlank()) {
			throw new IllegalStateException("R2_ENDPOINT, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are required when R2_ENABLED=true.");
		}
		return S3Client.builder()
				.endpointOverride(URI.create(endpoint))
				.region(Region.of("auto"))
				.credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create(accessKey, secretKey)))
				.build();
	}
}
