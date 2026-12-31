import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { apiRequest, useAuth } from "../auth.jsx";

import {
  Check,
  CircleAlert,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

const BHARATLAS_API = "https://bharatlas.com/api/v1";
export const AdminDashboard = () => {

  const { token, user, signOut } = useAuth();
  const [boundaryMessage, setBoundaryMessage] = useState("");
  const [bharatlasLayers, setBharatlasLayers] = useState([]);
  const [bharatlasLayerId, setBharatlasLayerId] = useState("");
  const [bharatlasSearch, setBharatlasSearch] = useState("");
  const [bharatlasLoaded, setBharatlasLoaded] = useState(false);
  const [bharatlasLoading, setBharatlasLoading] = useState(false);
  const [bharatlasError, setBharatlasError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [removedProfiles, setRemovedProfiles] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [userSection, setUserSection] = useState("all");
  const [removeProfileId, setRemoveProfileId] = useState("");
  const [removeReason, setRemoveReason] = useState("");
  const [removeBusy, setRemoveBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token || user?.role !== "ADMIN") {
      setUsersLoading(false);
      return () => {
        active = false;
      };
    }
    setUsersLoading(true);
    apiRequest("admin/users", { token })
      .then((result) => {
        if (!active) return;
        setRegisteredUsers(result.users);
        setRemovedProfiles(result.removedProfiles);
        setUsersError("");
      })
      .catch((cause) => {
        if (active) setUsersError(cause.message);
      })
      .finally(() => {
        if (active) setUsersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, user?.role]);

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

  async function removeProfile(event, selectedUser) {
    event.preventDefault();
    setError("");
    setMessage("");
    setRemoveBusy(true);
    try {
      const result = await apiRequest(
        `admin/profiles/${encodeURIComponent(selectedUser.profileId)}`,
        {
          method: "DELETE",
          token,
          body: JSON.stringify({ reason: removeReason }),
        },
      );
      const removedAt = result.removedAt;
      const removal = {
        profileId: selectedUser.profileId,
        profileName: selectedUser.profileName,
        accountEmail: selectedUser.email,
        reason: removeReason.trim(),
        removedAt,
      };
      setRegisteredUsers((current) =>
        current.map((user) =>
          user.profileId === selectedUser.profileId
            ? { ...user, profileRemoved: true, removalReason: removal.reason, profileRemovedAt: removedAt }
            : user,
        ),
      );
      setRemovedProfiles((current) => [removal, ...current]);
      setRemoveProfileId("");
      setRemoveReason("");
      setMessage(result.message);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRemoveBusy(false);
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
  const sections = [
    { id: "all", label: "All users", count: registeredUsers.length },
    {
      id: "representatives",
      label: "Representatives",
      count: registeredUsers.filter((item) => item.role === "REPRESENTATIVE").length,
    },
    {
      id: "free-users",
      label: "Free users",
      count: registeredUsers.filter((item) => item.role === "USER").length,
    },
    {
      id: "admins",
      label: "Administrators",
      count: registeredUsers.filter((item) => item.role === "ADMIN").length,
    },
    { id: "removed", label: "Removed profiles", count: removedProfiles.length },
  ];
  const visibleUsers =
    userSection === "representatives"
      ? registeredUsers.filter((item) => item.role === "REPRESENTATIVE")
      : userSection === "free-users"
        ? registeredUsers.filter((item) => item.role === "USER")
        : userSection === "admins"
          ? registeredUsers.filter((item) => item.role === "ADMIN")
          : registeredUsers;
  const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "Date unavailable";
  const userName = (item) =>
    [item.firstName, item.lastName].filter(Boolean).join(" ") || item.email;

  if (!user || !token || user.role !== "ADMIN")
    return <Navigate to="/login" replace />;
  return (
    <main className="dashboard-shell admin-shell">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">SUPER ADMIN</p>
          <h1>Super administration</h1>
          <p>Manage accounts, public profiles, and geographic directory data.</p>
        </div>
        <button className="button button-outline" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      <section className="dashboard-card registered-users-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">ACCOUNT MANAGEMENT</p>
            <h2>Registered users</h2>
          </div>
          <ShieldCheck size={20} />
        </div>
        <p className="account-intro">
          Review every account by role. Removing a profile hides it from the
          public directory and records your reason; the account remains active.
        </p>
        <div className="registered-user-tabs" role="tablist" aria-label="User sections">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={userSection === section.id}
              className={`button ${userSection === section.id ? "button-dark" : "button-outline"}`}
              onClick={() => setUserSection(section.id)}
            >
              {section.label} <span>{section.count}</span>
            </button>
          ))}
        </div>
        <PageStatus message={usersError} error />
        {usersError ? null : usersLoading ? (
          <p className="queue-empty">Loading registered users…</p>
        ) : userSection === "removed" ? (
          removedProfiles.length ? (
            <div className="registered-user-list">
              {removedProfiles.map((profile) => (
                <article className="registered-user-row" key={profile.profileId}>
                  <div>
                    <strong>{profile.profileName || "Unnamed profile"}</strong>
                    <small>{profile.accountEmail || "Account unavailable"} · Removed {formatDate(profile.removedAt)}</small>
                    <p><strong>Reason:</strong> {profile.reason}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="queue-empty">No profiles have been removed.</p>
          )
        ) : visibleUsers.length ? (
          <div className="registered-user-list">
            {visibleUsers.map((item) => (
              <article className="registered-user-row" key={item.id}>
                <div className="registered-user-details">
                  <strong>{userName(item)}</strong>
                  <small>{item.email} · {item.role} · {item.status}</small>
                  <small>
                    Joined {formatDate(item.createdAt)}
                    {item.city || item.country
                      ? ` · ${[item.city, item.country].filter(Boolean).join(", ")}`
                      : ""}
                  </small>
                  {item.profileId && (
                    <p>
                      Profile: {item.profileName || "Unnamed profile"}
                      {item.profileRemoved ? " · Removed" : ""}
                    </p>
                  )}
                  {item.profileRemoved && item.removalReason && (
                    <p><strong>Removal reason:</strong> {item.removalReason}</p>
                  )}
                </div>
                {item.profileId && !item.profileRemoved && (
                  <div className="registered-user-actions">
                    {removeProfileId === item.profileId ? (
                      <form
                        className="profile-removal-form"
                        onSubmit={(event) => removeProfile(event, item)}
                      >
                        <label>
                          Reason for removal
                          <textarea
                            value={removeReason}
                            onChange={(event) => setRemoveReason(event.target.value)}
                            maxLength={500}
                            required
                            rows={3}
                          />
                        </label>
                        <div>
                          <button
                            className="button button-outline"
                            type="button"
                            disabled={removeBusy}
                            onClick={() => {
                              setRemoveProfileId("");
                              setRemoveReason("");
                            }}
                          >
                            Cancel
                          </button>
                          <button className="button button-dark" disabled={removeBusy}>
                            <Trash2 size={15} /> {removeBusy ? "Removing…" : "Remove profile"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="button button-outline"
                        type="button"
                        onClick={() => {
                          setRemoveProfileId(item.profileId);
                          setRemoveReason("");
                        }}
                      >
                        <Trash2 size={15} /> Remove profile
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="queue-empty">No users in this section.</p>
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
            GeoJSON FeatureCollection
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
            Data license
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
    </main>
  



  )
}
