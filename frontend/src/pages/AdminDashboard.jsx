import React from 'react'
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { apiRequest, resolveMediaUrl,  } from '../auth.jsx';
import { useAuth } from '../auth.jsx';

import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  LogOut,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

const blankProfile = {
  name: "",
  photoUrl: "",
  state: "",
  district: "",
  constituency: "",
  municipality: "",
  ward: "",
  office: "",
  party: "",
  status: "Serving",
  bio: "",
  publicContact: "",
  previousRoles: "",
  education: "",
  intendedContests: "",
};

const BHARATLAS_API = "https://bharatlas.com/api/v1";
export const AdminDashboard = () => {

  const { token, user, signOut } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [invitationUrl, setInvitationUrl] = useState("");
  const [boundaryMessage, setBoundaryMessage] = useState("");
  const [bharatlasLayers, setBharatlasLayers] = useState([]);
  const [bharatlasLayerId, setBharatlasLayerId] = useState("");
  const [bharatlasSearch, setBharatlasSearch] = useState("");
  const [bharatlasLoaded, setBharatlasLoaded] = useState(false);
  const [bharatlasLoading, setBharatlasLoading] = useState(false);
  const [bharatlasError, setBharatlasError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function PageStatus({ message, error = false }) {
    if (!message) return null;
    return (
      <div
        className={error ? "form-alert form-alert-error" : "form-alert"}
        role="status"
      >
        {error ? <CircleAlert size={16} /> : <Check size={16} />}
        {message}
      </div>
    );
  }

  function ReviewField({ label, value }) {
  const content = Array.isArray(value)
    ? value.filter(Boolean).join(", ")
    : value;
  return (
    <div>
      <dt>{label}</dt>
      <dd>{content || "Not provided"}</dd>
    </div>
  );
}

  function ReviewList({ title, items, render, empty }) {
  return (
    <section className="admin-queue">
      <div className="admin-queue-title">
        <h3>{title}</h3>
        <span>{items.length}</span>
      </div>
      {items.length ? (
        items.map(render)
      ) : (
        <p className="queue-empty">{empty}</p>
      )}
    </section>
  );
}

  async function reload() {
    const [pendingAccounts, pendingProfiles, pendingPosts, pendingComments] =
      await Promise.all([
        apiRequest("admin/accounts/pending", { token }),
        apiRequest("admin/profiles/pending", { token }),
        apiRequest("admin/posts/pending", { token }),
        apiRequest("admin/comments/pending", { token }),
      ]);
    setAccounts(pendingAccounts);
    setProfiles(pendingProfiles);
    setPosts(pendingPosts);
    setComments(pendingComments);
  }
  useEffect(() => {
    reload().catch((cause) => setError(cause.message));
  }, [token]);

  async function act(path, method = "POST", body = undefined) {
    setError("");
    setMessage("");
    try {
      await apiRequest(path, {
        method,
        token,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      setMessage("Review action completed.");
      await reload();
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function createInvitation(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setInvitationUrl("");
    try {
      const result = await apiRequest("admin/invitations", {
        method: "POST",
        token,
        body: JSON.stringify({ email: inviteEmail }),
      });
      setInvitationUrl(result.registrationUrl);
      setInviteEmail("");
      setMessage(
        `Invitation created for ${result.email}. Copy and deliver the link securely; it is shown only once.`,
      );
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function importBoundaries(event) {
    event.preventDefault();
    setError("");
    setBoundaryMessage("");
    const form = event.currentTarget;
    const data = new FormData();
    data.append("file", form.elements.file.files[0]);
    data.append("sourceUrl", form.elements.sourceUrl.value);
    data.append("license", form.elements.license.value);
    try {
      const result = await apiRequest("admin/boundaries/import", {
        method: "POST",
        token,
        body: data,
      });
      setBoundaryMessage(
        `${result.imported} administrative boundaries imported from the declared source.`,
      );
      form.reset();
    } catch (cause) {
      setError(cause.message);
    }
  }


  

  async function loadBharatlasLayers() {
    setBharatlasError("");
    setBharatlasLoading(true);
    try {
      const response = await fetch(`${BHARATLAS_API}/layers?limit=500`);
      if (!response.ok)
        throw new Error(`Bharatlas returned ${response.status}.`);
      const result = await response.json();
      if (!Array.isArray(result.data))
        throw new Error(
          "Bharatlas returned an unexpected layer catalog response.",
        );
      const layers = result.data
        .filter(
          (layer) =>
            layer.id === "lgd_blocks" ||
            layer.id === "lgd_panchayats" ||
            /^wards_/.test(layer.id),
        )
        .sort((a, b) => a.id.localeCompare(b.id));
      setBharatlasLayers(layers);
      setBharatlasLoaded(true);
      setBharatlasLayerId((current) =>
        layers.some((layer) => layer.id === current) ? current : "",
      );
    } catch (cause) {
      setBharatlasError(
        cause.message || "Could not load the Bharatlas layer catalog.",
      );
    } finally {
      setBharatlasLoading(false);
    }
  }

  const visibleBharatlasLayers = bharatlasLayers.filter((layer) => {
    const query = bharatlasSearch.trim().toLowerCase();
    return (
      !query ||
      [layer.id, layer.level, layer.source, layer.level_meta?.label].some(
        (value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
      )
    );
  });
  const selectedBharatlasLayer = bharatlasLayers.find(
    (layer) => layer.id === bharatlasLayerId,
  );

  if (!user || !token || user.role !== "ADMIN")
    return <Navigate to="/login" replace />;
  return (
    <main className="dashboard-shell admin-shell">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1>Review & invitations</h1>
          <p>
            Approve accounts before profiles can be submitted. Review all public
            submissions before they go live.
          </p>
        </div>
        <button className="button button-outline" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      <section className="dashboard-card invite-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">ACCOUNT ONBOARDING</p>
            <h2>Invite a representative</h2>
          </div>
          <Users size={20} />
        </div>
        <form className="invite-form" onSubmit={createInvitation}>
          <label>
            Email address
            <input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              required
            />
          </label>
          <button className="button button-dark">
            <Plus size={15} /> Create 7-day link
          </button>
        </form>
        {invitationUrl && (
          <label className="invite-url">
            Private one-time registration link
            <input
              readOnly
              value={invitationUrl}
              onFocus={(event) => event.target.select()}
            />
          </label>
        )}
      </section>
      <section className="dashboard-card invite-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">GEOGRAPHIC DIRECTORY</p>
            <h2>Import licensed GeoJSON boundaries</h2>
          </div>
          <ShieldCheck size={20} />
        </div>
        <p className="account-intro">
          Import state, district, constituency, municipality, or ward features.
          Each feature needs <code>properties.code</code>,{" "}
          <code>properties.name</code>, <code>properties.level</code>, an
          optional <code>properties.parentCode</code>, and Polygon or
          MultiPolygon geometry.
        </p>
        <form className="dashboard-form" onSubmit={importBoundaries}>
          <label className="wide-field file-field">
            <Upload size={15} />
            GeoJSON FeatureCollections

            <input
              name="file"
              type="file"
              accept=".geojson,.json,application/geo+json,application/json"
              required
            />
          </label>
          <label>
            Source URL
            <input
              name="sourceUrl"
              type="url"
              required
              placeholder="https://official-source.example.in/data"
            />
          </label>
          <label>
            Data licenses
            <input
              name="license"
              required
              maxLength={200}
              placeholder="License name and version"
            />
          </label>
          <button className="button button-dark account-button wide-field">
            <Upload size={15} /> Import boundary data
          </button>
        </form>
        {boundaryMessage && <PageStatus message={boundaryMessage} />}
      </section>
      <section className="dashboard-card invite-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">ON-DEMAND DATA CATALOG</p>
            <h2>Bharatlas boundary layers</h2>
          </div>
          <a
            className="bharatlas-source-link"
            href="https://bharatlas.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Bharatlas ↗
          </a>
        </div>
        <p className="account-intro">
          Browse LGD block and panchayat boundaries and city ward datasets.
          Loading the catalog only retrieves layer metadata; it does not
          download or import boundary data.
        </p>
        <div className="bharatlas-catalog-controls">
          <button
            className="button button-outline"
            type="button"
            onClick={loadBharatlasLayers}
            disabled={bharatlasLoading}
          >
            {bharatlasLoading
              ? "Loading catalog…"
              : bharatlasLoaded
                ? "Refresh catalog"
                : "Load layer catalog"}
          </button>
          {bharatlasLoaded && (
            <label>
              Search layers
              <input
                value={bharatlasSearch}
                onChange={(event) => setBharatlasSearch(event.target.value)}
                placeholder="Search city or layer"
              />
            </label>
          )}
        </div>
        {bharatlasError && <PageStatus message={bharatlasError} error />}
        {bharatlasLoaded && (
          <p className="bharatlas-result-count">
            {visibleBharatlasLayers.length} of {bharatlasLayers.length} relevant
            layers
          </p>
        )}
        {bharatlasLoaded && visibleBharatlasLayers.length > 0 && (
          <div className="bharatlas-layer-list">
            {visibleBharatlasLayers.map((layer) => {
              const label =
                layer.level_meta?.label || `${layer.level} · ${layer.id}`;
              return (
                <button
                  className={`bharatlas-layer-option${bharatlasLayerId === layer.id ? " is-selected" : ""}`}
                  type="button"
                  key={layer.id}
                  onClick={() => setBharatlasLayerId(layer.id)}
                >
                  <span>
                    <strong>{label}</strong>
                    <small>
                      {layer.id} · {layer.source} ·{" "}
                      {Number(layer.rows).toLocaleString()} features
                    </small>
                  </span>
                  <span>{layer.licence}</span>
                </button>
              );
            })}
          </div>
        )}
        {bharatlasLoaded && visibleBharatlasLayers.length === 0 && (
          <p className="queue-empty">No matching layers. Try another search.</p>
        )}
        {selectedBharatlasLayer && (
          <div className="bharatlas-layer-details">
            <h3>
              {selectedBharatlasLayer.level_meta?.label ||
                selectedBharatlasLayer.id}
            </h3>
            <p>
              <strong>Layer:</strong> <code>{selectedBharatlasLayer.id}</code> ·{" "}
              <strong>Level:</strong> {selectedBharatlasLayer.level} ·{" "}
              <strong>Features:</strong>{" "}
              {Number(selectedBharatlasLayer.rows).toLocaleString()}
            </p>
            <p>
              <strong>License:</strong>{" "}
              {selectedBharatlasLayer.licence || "Not specified"}
            </p>
            {selectedBharatlasLayer.attribution?.primary?.name && (
              <p>
                <strong>Credit:</strong>{" "}
                {selectedBharatlasLayer.attribution.primary.name}
              </p>
            )}
            {selectedBharatlasLayer.notes && (
              <p>{selectedBharatlasLayer.notes}</p>
            )}
            {selectedBharatlasLayer.licence_notice && (
              <p className="bharatlas-license-warning">
                {selectedBharatlasLayer.licence_notice}
              </p>
            )}
            <div className="bharatlas-downloads">
              {Object.entries(selectedBharatlasLayer.downloads || {}).map(
                ([format, download]) =>
                  isBharatlasDownloadUrl(download.url) && (
                    <a
                      key={format}
                      href={download.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {format.toUpperCase()} · {formatBytes(download.bytes)} ↗
                    </a>
                  ),
              )}
            </div>
            <p className="bharatlas-import-note">
              Downloads open from Bharatlas and are not imported automatically.
              The current importer accepts GeoJSON up to 25 MB and 5,000
              features; PMTiles and Parquet need a separate import path.
            </p>
          </div>
        )}
      </section>
      <div className="admin-queues">
        <ReviewList
          title="Pending accounts"
          items={accounts}
          empty="No accounts waiting for approval."
          render={(item) => (
            <div className="review-row" key={item.id}>
              <div>
                <strong>{item.email}</strong>
                <small>
                  Registered {new Date(item.createdAt).toLocaleDateString()}
                </small>
              </div>
              <div>
                <button
                  className="button button-dark"
                  onClick={() => act(`admin/accounts/${item.id}/approve`)}
                >
                  Approve
                </button>
                <button
                  className="button button-outline"
                  onClick={() => act(`admin/accounts/${item.id}/reject`)}
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        />
        <ReviewList
          title="Profile submissions"
          items={profiles}
          empty="No profile submissions waiting for review."
          render={(item) => (
            <div className="review-row review-row-wrap" key={item.id}>
              <div>
                <strong>
                  {item.name} · {item.title}
                </strong>
                <small>
                  {[item.constituency, item.district, item.state]
                    .filter(Boolean)
                    .join(", ")}
                </small>
                <details className="review-details">
                  <summary>View submitted profile</summary>
                  <div className="review-detail-content">
                    {item.photoUrl && (
                      <a
                        className="review-profile-photo"
                        href={resolveMediaUrl(item.photoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          src={resolveMediaUrl(item.photoUrl)}
                          alt={`${item.name} profile`}
                        />
                      </a>
                    )}
                    <dl className="review-detail-grid">
                      <ReviewField label="Full name" value={item.name} />
                      <ReviewField label="Public office" value={item.title} />
                      <ReviewField
                        label="State / Union Territory"
                        value={item.state}
                      />
                      <ReviewField label="District" value={item.district} />
                      <ReviewField
                        label="Constituency"
                        value={item.constituency}
                      />
                      <ReviewField
                        label="Municipality"
                        value={item.municipality}
                      />
                      <ReviewField label="Ward" value={item.ward} />
                      <ReviewField
                        label="Party affiliation"
                        value={item.party}
                      />
                      <ReviewField label="Serving status" value={item.status} />
                      <ReviewField
                        label="Public contact"
                        value={item.publicContact}
                      />
                      <ReviewField label="Biography" value={item.bio} />
                      <ReviewField
                        label="Previous positions"
                        value={item.previousRoles}
                      />
                      <ReviewField
                        label="Education & professional background"
                        value={item.education}
                      />
                      <ReviewField
                        label="Future positions or constituencies"
                        value={item.intendedContests}
                      />
                    </dl>
                  </div>
                </details>
              </div>
              <div>
                <button
                  className="button button-dark"
                  onClick={() => act(`admin/profiles/${item.id}/approve`)}
                >
                  Approve
                </button>
                <button
                  className="button button-outline"
                  onClick={() =>
                    act(`admin/profiles/${item.id}/reject`, "POST", {
                      note: "Please update and resubmit your profile.",
                    })
                  }
                >
                  Request changes
                </button>
              </div>
            </div>
          )}
        />
        <ReviewList
          title="Posts awaiting review"
          items={posts}
          empty="No posts waiting for review."
          render={(item) => (
            <div className="review-row review-row-wrap" key={item.id}>
              <div>
                <strong>{item.title}</strong>
                <small>
                  {item.author} · {item.category}
                </small>
                <details className="review-details">
                  <summary>View submitted post</summary>
                  <div className="review-detail-content">
                    <dl className="review-detail-grid">
                      <ReviewField label="Post title" value={item.title} />
                      <ReviewField label="Submitted by" value={item.author} />
                      <ReviewField label="Category" value={item.category} />
                      <ReviewField label="State" value={item.state} />
                      <ReviewField label="Location" value={item.location} />
                      <ReviewField
                        label="Submitted"
                        value={
                          item.date ? new Date(item.date).toLocaleString() : ""
                        }
                      />
                      <ReviewField label="Update" value={item.description} />
                    </dl>
                    {item.mediaUrls?.length > 0 && (
                      <div className="review-media-grid">
                        {item.mediaUrls.map((url) => (
                          <ReviewMedia key={url} url={url} />
                        ))}
                      </div>
                    )}
                  </div>
                </details>
              </div>
              <div>
                <button
                  className="button button-dark"
                  onClick={() => act(`admin/posts/${item.id}/approve`)}
                >
                  Approve
                </button>
                <button
                  className="button button-outline"
                  onClick={() => act(`admin/posts/${item.id}/reject`)}
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        />
        <ReviewList
          title="Comments awaiting review"
          items={comments}
          empty="No comments waiting for review."
          render={(item) => (
            <div className="review-row review-row-wrap" key={item.id}>
              <div>
                <strong>Post {item.postId}</strong>
                <p>{item.body}</p>
              </div>
              <div>
                <button
                  className="button button-dark"
                  onClick={() => act(`admin/comments/${item.id}/approve`)}
                >
                  Approve
                </button>
                <button
                  className="button button-outline"
                  onClick={() => act(`admin/comments/${item.id}/reject`)}
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        />
      </div>
    </main>
  



  )
}
