# The Political Face

A Java 17 / Spring Boot API and React application for discovering Indian public representatives. Free accounts can browse public profiles; a verified subscription unlocks representative profile creation and updates. Profiles, posts, and comments publish immediately, and map navigation is backed by imported GeoJSON. It is not a complete or independently verified register of Indian public officials.

## Architecture

- **Frontend:** React, Vite, and Leaflet. Deploy the static site to Cloudflare Pages.
- **API:** Java 17 and Spring Boot. Deploy the API separately as a container or Java service; Cloudflare Pages does not host this Spring Boot API.
- **Database:** MongoDB. Use MongoDB Atlas or another managed MongoDB service in production.
- **Media:** MongoDB GridFS, stored in the configured MongoDB database.

## Run locally

Requirements: Docker Compose, Node.js 20+, and npm. The API requires `MONGODB_URI`; it reads this from `.env` or the process environment and has no local MongoDB fallback. Copy `backend\.env.example` to the repository-root `.env` for Docker Compose and local Maven runs.

To run the API directly with Maven, create the repository-root `.env` from `backend\.env.example`, then run:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Ensure the Atlas database user can access `politicalface` and your current IP address is allowed in the Atlas network access list. URL-encode special characters in the username and password. Do not commit credentials to the repository.

1. Copy `backend\.env.example` to the repository-root `.env`. Replace the JWT secret and bootstrap administrator credentials with local-only values.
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

To run the backend tests, use `.\mvnw.cmd clean test` from the `backend` directory. The test suite disables MongoDB index creation and mocks repositories; it does not test integration with a running database.

## Cloudflare deployment

### Frontend on Cloudflare Pages

Create a Pages project from this repository and configure:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL=https://<your-api-domain>` (omit a trailing slash)

`frontend/public/_redirects` supplies the SPA fallback. `frontend/public/_headers` sets basic browser security headers. `frontend/wrangler.toml` identifies the Pages output directory.

### API and database

Deploy `backend\Dockerfile` to a container host that supports Java 17. Configure these environment variables on the API:

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string, including the database name |
| `JWT_SECRET` | Yes | Random secret of at least 32 bytes; keep it private |
| `ADMIN_BOOTSTRAP_EMAIL` | Yes for first admin setup | Email for the initial administrator account |
| `ADMIN_BOOTSTRAP_PASSWORD` | Yes for first admin setup | Initial administrator password, at least 12 characters |
| `APP_CORS_ALLOWED_ORIGINS` | Yes | Comma-separated, exact frontend origins, such as `https://your-site.pages.dev` |
| `JWT_LIFETIME_MINUTES` | No | Access-token lifetime; defaults to 15 minutes |
| `RAZORPAY_KEY_ID` | Required for payments | Razorpay checkout key ID |
| `RAZORPAY_KEY_SECRET` | Required for payments | Private Razorpay key secret; keep it out of source control |

The initial administrator is bootstrapped at API startup only if the configured email is not already present. Remove or rotate bootstrap credentials after initial provisioning. Do not expose the database publicly without network restrictions and authentication.

<!-- ### Oracle Cloud Always Free with Cloudflare Tunnel

The API can run as a Java service on an Oracle Linux 9 ARM64 instance, with Cloudflare Tunnel proxying requests to the API over localhost. This avoids opening an API port on the VM. Confirm the selected instance is marked **Always Free** in the Oracle console before creating it; A1 capacity and free-tier eligibility vary by region and account. -->

#### 1. Create the VM

Create a VM.Standard.A1.Flex instance with up to 2 OCPUs and 12 GB memory, using Oracle Linux 9 ARM64 and a public subnet with a public IPv4 address. Add an SSH key. In the subnet security list or network security group, allow inbound SSH (TCP 22) only from your own IP; do not add inbound rules for ports 8080, 80, or 443. The tunnel connects outbound from the VM.

#### 2. Install Java and prepare the API

SSH to the VM as `opc`, then install Java 17 and create a dedicated service account:

```bash
sudo dnf install -y java-17-openjdk-headless
java -version
sudo useradd --system --home-dir /opt/The Politicalface --shell /sbin/nologin The Politicalface
sudo install -d -o The Politicalface -g The Politicalface /opt/The Politicalface
```

From the `backend` directory on Windows, build and upload the JAR. The artifact name comes from this project's Maven configuration:

```powershell
.\mvnw.cmd -DskipTests package
scp .\target\top100-0.0.1-SNAPSHOT.jar opc@<VM-public-IP>:/home/opc/
```

On the VM, install the uploaded JAR:

```bash
sudo install -o The Politicalface -g The Politicalface \
  /home/opc/top100-0.0.1-SNAPSHOT.jar \
  /opt/The Politicalface/top100-0.0.1-SNAPSHOT.jar
```

#### 3. Set production environment variables

Create a root-only environment file. Do not put real values in the repository or paste them into support chats:

```bash
sudo install -o root -g root -m 600 /dev/null /etc/The Politicalface.env
sudoedit /etc/The Politicalface.env
```

Generate a JWT secret with `openssl rand -hex 32`, then set these values in the editor, replacing each placeholder. Percent-encode special characters in the MongoDB username/password within the Atlas URI.

```ini
MONGODB_URI=mongodb+srv://<db-user>:<url-encoded-password>@<cluster-host>/politicalface?retryWrites=true&w=majority
JWT_SECRET=<random-secret-at-least-32-bytes>
ADMIN_BOOTSTRAP_EMAIL=<your-admin-email>
ADMIN_BOOTSTRAP_PASSWORD=<unique-password-at-least-12-characters>
APP_CORS_ALLOWED_ORIGINS=https://<your-pages-project>.pages.dev
RAZORPAY_KEY_ID=<your-razorpay-key-id>
RAZORPAY_KEY_SECRET=<your-razorpay-key-secret>
```

Use the VM's public egress IP as a `/32` entry in MongoDB Atlas Network Access; do not allow `0.0.0.0/0`. Make sure the Atlas database user can access the `politicalface` database. The bootstrap email/password create the first administrator only if that email does not exist. After creating and testing that account, remove both bootstrap variables from the environment file and restart the API service.

#### 4. Run the API under systemd

Open the unit file:

```bash
sudoedit /etc/systemd/system/The Politicalface.service
```

Paste this content:

```ini
[Unit]
Description=The Political Face API
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=The Politicalface
Group=The Politicalface
WorkingDirectory=/opt/The Politicalface
EnvironmentFile=/etc/The Politicalface.env
ExecStart=/usr/bin/java -jar /opt/The Politicalface/top100-0.0.1-SNAPSHOT.jar --server.address=127.0.0.1
Restart=on-failure
RestartSec=5
SuccessExitStatus=143

[Install]
WantedBy=multi-user.target
```

Then enable and start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now The Politicalface
sudo systemctl status The Politicalface
curl http://127.0.0.1:8080/actuator/health
```

The API binds only to localhost so it is reachable by the tunnel, not directly through the VM's public address. To inspect startup errors, run `sudo journalctl -u The Politicalface -n 100 --no-pager`.

#### 5. Connect Cloudflare Tunnel

In Cloudflare Zero Trust, create a Cloudflare Tunnel and use the dashboard's Linux ARM64 install command for `cloudflared`. Install the tunnel as a service using the token command shown by Cloudflare; treat the token as a secret and do not save it in the repository. Add a Public Hostname route:

```bash
sudo cloudflared service install <TUNNEL_TOKEN>
sudo systemctl status cloudflared
```

- Hostname: `api.<your-domain>` (the domain must be active in your Cloudflare account)
- Service type and URL: `HTTP` and `http://localhost:8080`

The hostname's HTTPS is terminated by Cloudflare and forwarded through the outbound tunnel. A `*.pages.dev` address is for the frontend and cannot be used as the backend tunnel hostname. For a stable backend address, you need a domain active in Cloudflare; Quick Tunnel `trycloudflare.com` URLs are temporary and should only be used for testing.

#### 6. Deploy the frontend to Cloudflare Pages

Use the existing Pages setup above (`frontend` root, `npm run build`, output directory `dist`). Set `VITE_API_BASE_URL=https://api.<your-domain>` in the Pages production build environment, then deploy/rebuild the frontend. Set `APP_CORS_ALLOWED_ORIGINS` in the API environment to the exact production frontend origin (scheme and hostname, no path or trailing slash), then restart the API:

```bash
sudo systemctl restart The Politicalface
```

Verify the API at `https://api.<your-domain>/actuator/health`, then test sign-in and the main frontend flows on the Pages site. If the API cannot connect to Atlas, check the URI, database user's permissions, and Atlas IP allowlist. If the browser reports a CORS error, check that the API's allowed origin exactly matches the deployed frontend origin.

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

The admin boundary catalog also supports loading the Bharatlas `sbm_wards` layer. The admin job downloads the source GeoJSON to `backend/data/SBM_Wards.geojson` (or `GEOGRAPHY_SBM_WARDS_FILE` when configured), then builds a compact in-memory bounding-box index for features whose source status is `APPROVED`. Ward polygons are read from the local file only when a location matches their bounding box; they are not written to MongoDB or all kept in memory. Keep the downloaded file on persistent local storage; it is ignored by Git. After an API restart, the first lookup scans the file to rebuild its index. This import records source/license attribution and maps available source ward number, state, district, and urban local body metadata onto the resolved location. It does not send user coordinates to Bharatlas.

This is high-coverage, not complete or guaranteed current: the source reports about 70,417 features for roughly 3,300 urban local bodies, records spanning October 2021–January 2025, variable quality/delimitation dates, and no ward polygons for West Bengal, Tripura, Mizoram, and Manipur. GPS lookups outside an imported polygon return no ward; the app must not infer one from a nearby boundary. See [the layer metadata and license](https://bharatlas.com/api/v1/layers/sbm_wards) and [the source description](https://bharatlas.com/view/sbm_wards) before relying on or refreshing the data.

## Implemented workflows and limits

- Multi-step public registration creates an active read-only account and saves the user's name and location. A verified Razorpay subscription unlocks political profile creation.
- Paid representatives can publish and update profiles, including self-reported service points, complaints raised/addressed, and achievements or badges.
- Representative posts and comments publish immediately and require the accuracy declaration.
- Public work posts use these categories: Roads and infrastructure, Education, Healthcare, Employment, Water supply, Electricity, Women empowerment, Youth development, Environmental projects, and Public welfare schemes.
- The bootstrap administrator can view accounts in role-based sections and remove a representative profile with a required reason. Removal hides the profile from public views, preserves the reason for the account owner and admin audit, and does not delete the account.
- Public directory and feeds expose published records. The map and directory can only show data that has been imported or submitted.
- Anonymous public browsing is available; public citizen comments/reactions are not implemented.
- The frontend stores access tokens in `sessionStorage`. Add a hardened production authentication/session strategy, rate limiting, operational monitoring, backup/restore procedures, privacy controls, and a tested content-reporting policy before public launch.

Do not treat user-submitted profiles, posts, or imported boundary files as verified solely because they appear on the platform. Production use requires operational review, appropriate data governance, and confirmed licensing for all geographic and media data.
