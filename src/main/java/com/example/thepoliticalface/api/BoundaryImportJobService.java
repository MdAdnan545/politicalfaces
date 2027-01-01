package com.example.thepoliticalface.api;

import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class BoundaryImportJobService {

	private static final Logger logger = LoggerFactory.getLogger(BoundaryImportJobService.class);

	private final GeographyService geography;
	private final ExecutorService executor = Executors.newSingleThreadExecutor(task -> {
		Thread thread = new Thread(task, "sbm-ward-import");
		thread.setDaemon(true);
		return thread;
	});
	private final ConcurrentHashMap<String, ImportJob> jobs = new ConcurrentHashMap<>();
	private final AtomicReference<String> activeJobId = new AtomicReference<>();

	public BoundaryImportJobService(GeographyService geography) {
		this.geography = geography;
	}

	public ImportJobSnapshot start(String importedBy) {
		String id = UUID.randomUUID().toString();
		ImportJob job = new ImportJob(id);
		if (!activeJobId.compareAndSet(null, id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "A ward boundary import is already running.");
		}
		jobs.put(id, job);
		executor.submit(() -> run(job, importedBy));
		return job.snapshot();
	}

	public ImportJobSnapshot find(String id) {
		ImportJob job = jobs.get(id);
		if (job == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ward boundary import job not found.");
		}
		return job.snapshot();
	}

	private void run(ImportJob job, String importedBy) {
		job.status = "RUNNING";
		try {
			GeographyService.SbmWardImportResult result = geography.importSbmWards(importedBy,
					(rowsSeen, imported) -> {
						job.rowsSeen = rowsSeen;
						job.imported = imported;
					});
			job.rowsSeen = result.rowsSeen();
			job.imported = result.imported();
			job.skipped = result.skipped();
			job.status = "COMPLETED";
		} catch (Exception exception) {
			if (exception instanceof InterruptedException) Thread.currentThread().interrupt();
			String reason = exception instanceof ResponseStatusException response && response.getReason() != null
					? response.getReason() : exception.getMessage();
			job.error = reason == null || reason.isBlank() ? "Ward boundary import failed." : reason;
			job.status = "FAILED";
			logger.error("SBM ward boundary import failed for job {}", job.id, exception);
		} finally {
			activeJobId.compareAndSet(job.id, null);
		}
	}

	@PreDestroy
	void stopExecutor() {
		executor.shutdownNow();
	}

	private static final class ImportJob {
		private final String id;
		private volatile String status = "QUEUED";
		private volatile int rowsSeen;
		private volatile int imported;
		private volatile int skipped;
		private volatile String error = "";

		private ImportJob(String id) {
			this.id = id;
		}

		private ImportJobSnapshot snapshot() {
			return new ImportJobSnapshot(id, status, rowsSeen, imported, skipped, error);
		}
	}

	public record ImportJobSnapshot(String id, String status, int rowsSeen, int imported, int skipped, String error) {}
}
