# The Political Face

A Java 17 / Spring Boot API and React application for discovering Indian public representatives. The current implementation includes invitation-only onboarding, administrator approval and moderation, representative profiles and posts, and map navigation backed by imported GeoJSON. It is not a complete or independently verified register of Indian public officials.

## Architecture

- **Frontend:** React, Vite, and Leaflet. Deploy the static site to Cloudflare Pages.
- **API:** Java 17 and Spring Boot. Deploy the API separately as a container or Java service; Cloudflare Pages does not host this Spring Boot API.
- **Database:** MongoDB. Use MongoDB Atlas or another managed MongoDB service in production.
- **Media:** MongoDB GridFS, stored in the configured MongoDB database.

## Run locally

Requirements: Docker Compose, Node.js 20+, and npm. To run the API without Compose, install Java 17 and set `MONGODB_URI` to a reachable MongoDB connection string, such as a MongoDB Atlas URI.

For example, in PowerShell, set `MONGODB_URI` in the same terminal before starting the API:

```powershell

$env:MONGODB_URI = 'mongodb+srv://<db-user>:<new-url-encoded-password>@<cluster-host>/politicalface?retryWrites=true&w=majority'
mvn spring-boot:run
mvn spring-boot:run
```

Ensure the Atlas database user can access `politicalface` and your current IP address is allowed in the Atlas network access list. Do not commit credentials to the repository.

1. Copy `.env.example` to `.env`. Replace the JWT secret and bootstrap administrator credentials with local-only values.
2. Start MongoDB and the API:

   ```powershell
   docker compose up --build
   ```

3. In a separate terminal, start the frontend:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

Open the Vite URL (normally `http://localhost:5173`). Vite proxies `/api` requests to the API on port 8080. The first API start creates the configured bootstrap administrator if the email does not already exist. Keep the `.env` file private and do not use the example credentials in a deployed environment.

To run the backend tests, use `.\mvnw.cmd clean test` from the repository root. The test suite disables MongoDB index creation and mocks repositories; it does not test integration with a running database.

## Cloudflare deployment

### Frontend on Cloudflare Pages

Create a Pages project from this repository and configure:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL=https://<your-api-domain>` (omit a trailing slash)

`frontend/public/_redirects` supplies the SPA fallback. `frontend/public/_headers` sets basic browser security headers. `frontend/wrangler.toml` identifies the Pages output directory.

### API and database

Deploy the root `Dockerfile` to a container host that supports Java 17. Configure these environment variables on the API:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string, including the database name |
| `JWT_SECRET` | Yes | Random secret of at least 32 bytes; keep it private |
| `ADMIN_BOOTSTRAP_EMAIL` | Yes for first admin setup | Email for the initial administrator account |
| `ADMIN_BOOTSTRAP_PASSWORD` | Yes for first admin setup | Initial administrator password, at least 12 characters |
| `APP_CORS_ALLOWED_ORIGINS` | Yes | Comma-separated, exact frontend origins, such as `https://your-site.pages.dev` |
| `FRONTEND_URL` | Yes | Frontend origin used to construct invitation links |
| `JWT_LIFETIME_MINUTES` | No | Access-token lifetime; defaults to 15 minutes |

The initial administrator is bootstrapped at API startup only if the configured email is not already present. Remove or rotate bootstrap credentials after initial provisioning. Do not expose the database publicly without network restrictions and authentication.

### Media storage

Representative photo and post uploads are stored in MongoDB GridFS, so no separate media service or credentials are required. Uploads are limited to 25 MB and JPEG, PNG, WebP, MP4, or WebM. Ensure the MongoDB deployment has enough storage for uploaded files and include GridFS data in database backups.

## Geography data

The map uses imported geographic boundaries; no authoritative India-wide state or district dataset is bundled. An administrator can import a GeoJSON FeatureCollection from the admin interface. Each feature needs:

- `properties.code`: stable unique identifier
- `properties.name`: display name
- `properties.level`: `STATE`, `DISTRICT`, `CONSTITUENCY`, `MUNICIPALITY`, or `WARD`
- `properties.parentCode`: parent feature code for non-state levels, where applicable
- Polygon or MultiPolygon geometry using longitude/latitude coordinates

The importer also requires the HTTPS source URL and license. Supply a dataset whose license permits the intended use, and verify its geographic accuracy and hierarchy before importing it. Import parent boundaries before child data when the parent codes are not included in the same file.

## Implemented workflows and limits

- Administrators issue expiring, single-use invitation links; registration consumes the token and creates a pending account.
- Accounts, submitted profiles, posts, and comments have administrator review workflows.
- Profile submissions and post publication require the accuracy declaration.
- Public directory and feeds expose approved records. The map and directory can only show data that has been imported or submitted and approved.
- Authenticated representative accounts can publish and interact with posts. Anonymous citizen accounts and public citizen comments/reactions are not implemented.
- Invitation links are returned to the administrator in the UI; automated email delivery is not configured.
- The frontend stores access tokens in `sessionStorage`. Add a hardened production authentication/session strategy, rate limiting, operational monitoring, backup/restore procedures, privacy controls, and a tested moderation/reporting policy before public launch.

Do not treat user-submitted profiles, posts, or imported boundary files as verified solely because they appear on the platform. Production use requires operational review, appropriate data governance, and confirmed licensing for all geographic and media data.
