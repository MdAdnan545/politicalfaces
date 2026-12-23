import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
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
import { accuracyDeclaration, regions } from "./data.js";
import { apiRequest, resolveMediaUrl, useAuth } from "./auth.jsx";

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

function isBharatlasDownloadUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "data.bharatlas.com";
  } catch {
    return false;
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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

function InvitationRegistrationPage() {
  const [token] = useState(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    return fragment.get("token") || query.get("token") || "";
  });
  const invitationCheckStarted = useRef(false);
  const [invite, setInvite] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setError(
        "This invitation link is missing its token. Ask an administrator to send a new link.",
      );
      return;
    }
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
    if (invitationCheckStarted.current) return;
    invitationCheckStarted.current = true;
    apiRequest("auth/invitation", {
      method: "POST",
      body: JSON.stringify({ token }),
    })
      .then(setInvite)
      .catch((cause) => {
        if ([401, 403, 410].includes(cause.status)) {
          setError(
            "This invitation link is invalid, expired, or has already been used. Ask an administrator to send a new invitation.",
          );
        } else {
          setError(cause.message);
        }
      });
  }, [token]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest("auth/register", {
        method: "POST",
        body: JSON.stringify({ token, email: invite.email, password }),
      });
      setMessage(result.message);
      setPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-shell">
      <div className="account-card">
        <p className="eyebrow">PRIVATE INVITATION</p>
        <h1>Create your account.</h1>
        <p className="account-intro">
          This private link is for one invited public representative. Your
          account remains pending until an administrator reviews it.
        </p>
        <PageStatus message={error} error />
        {message ? (
          <>
            <PageStatus message={message} />
            <Link className="button button-dark account-button" to="/login">
              Continue to sign in <ArrowRight size={16} />
            </Link>
          </>
        ) : invite ? (
          <form onSubmit={submit} className="account-form">
            <label>
              Email address
              <input value={invite.email} readOnly />
            </label>
            <label>
              Create password
              <input
                type="password"
                autoComplete="new-password"
                minLength="12"
                maxLength="72"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                minLength="12"
                maxLength="72"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>
            <p className="form-help">
              Use at least 12 characters. Your invitation expires 7 days after
              it was issued and works once.
            </p>
            <button
              className="button button-dark account-button"
              disabled={busy}
            >
              {busy ? "Creating account…" : "Create account"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
        ) : !error ? (
          <p className="status-message">Checking private invitation…</p>
        ) : null}
        <p className="account-footnote">
          Have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await apiRequest("auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (result.status === "PENDING") {
        setMessage(
          "Your account is awaiting administrator approval. You will be able to access your dashboard once it is approved.",
        );
        return;
      }
      signIn(result.accessToken, {
        email,
        role: result.role,
        status: result.status,
      });
      navigate(result.role === "ADMIN" ? "/admin" : "/dashboard", {
        replace: true,
      });
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-shell">
      <div className="account-card">
        <p className="eyebrow">INVITED CONTRIBUTORS</p>
        <h1>Welcome back.</h1>
        <p className="account-intro">
          Sign in to your approved representative account or review the
          submissions queue as an administrator.
        </p>
        <PageStatus message={message} />
        <PageStatus message={error} error />
        <form onSubmit={submit} className="account-form">
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="button button-dark account-button" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"} <ArrowRight size={16} />
          </button>
        </form>
        <p className="account-footnote">
          There is no public account registration.{" "}
          <Link to="/">Return to the public directory</Link>
        </p>
      </div>
    </main>
  );
}

function RequiredDeclaration({ checked, onChange, label }) {
  return (
    <label className="accuracy-confirmation">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        required
      />
      <span>
        <strong>Required accuracy declaration</strong>
        <small>“{accuracyDeclaration}”</small>
        {label && <small>{label}</small>}
      </span>
    </label>
  );
}

export function RepresentativeDashboard() {
  const { token, user, signOut } = useAuth();
  const [profile, setProfile] = useState(blankProfile);
  const [profileState, setProfileState] = useState(null);
  const [posts, setPosts] = useState([]);
  const [post, setPost] = useState({
    title: "",
    description: "",
    category: "Community",
    mediaUrls: [],
  });
  const [attested, setAttested] = useState(false);
  const [postAttested, setPostAttested] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest("representative/me", { token }),
      apiRequest("representative/profile", { token }),
      apiRequest("representative/posts", { token }),
    ])
      .then(([dashboard, profileResult, ownPosts]) => {
        setProfileState(dashboard.profile);
        if (profileResult.profile)
          setProfile({
            ...blankProfile,
            ...profileResult.profile,
            previousRoles: (profileResult.profile.previousRoles || []).join(
              "\n",
            ),
            education: (profileResult.profile.education || []).join("\n"),
            intendedContests: (
              profileResult.profile.intendedContests || []
            ).join("\n"),
          });
        setPosts(ownPosts);
      })
      .catch((cause) => setError(cause.message));
  }, [token]);

  async function upload(file) {
    if (!file) return "";
    const data = new FormData();
    data.append("file", file);
    const result = await apiRequest("representative/media", {
      method: "POST",
      token,
      body: data,
    });
    return result.url;
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const form = event.currentTarget;
      const photo = form.elements.photo.files[0];
      const photoUrl = photo ? await upload(photo) : profile.photoUrl;
      const toList = (value) =>
        value
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean);
      const submission = {
        ...profile,
        photoUrl,
        previousRoles: toList(profile.previousRoles),
        education: toList(profile.education),
        intendedContests: toList(profile.intendedContests),
        accuracyConfirmed: attested,
      };
      const result = await apiRequest("representative/profile", {
        method: "PUT",
        token,
        body: JSON.stringify(submission),
      });
      setMessage(result.message);
      setProfileState((current) => ({
        ...current,
        pendingReview: true,
        reviewStatus: "PENDING",
      }));
      setAttested(false);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitPost(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const form = event.currentTarget;
      const files = Array.from(form.elements.media.files || []);
      const mediaUrls = await Promise.all(files.map(upload));
      const result = await apiRequest("representative/posts", {
        method: "POST",
        token,
        body: JSON.stringify({
          ...post,
          mediaUrls,
          accuracyConfirmed: postAttested,
        }),
      });
      setMessage(result.message);
      setPost({
        title: "",
        description: "",
        category: "Community",
        mediaUrls: [],
      });
      setPostAttested(false);
      setPosts(await apiRequest("representative/posts", { token }));
      form.reset();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  function setField(event) {
    setProfile((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }
  if (!user || !token || user.role !== "REPRESENTATIVE")
    return <Navigate to="/login" replace />;
  if (user.status !== "APPROVED")
    return (
      <main className="account-shell">
        <div className="account-card">
          <p className="eyebrow">ACCOUNT REVIEW</p>
          <h1>Approval pending.</h1>
          <p className="account-intro">
            An administrator must approve your account before dashboard access
            is available.
          </p>
          <button className="button button-outline" onClick={signOut}>
            Sign out
          </button>
        </div>
      </main>
    );

  return (
    <main className="dashboard-shell">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">YOUR PRIVATE DASHBOARD</p>
          <h1>Welcome, {user.email}</h1>
          <p>
            Profile and posts are reviewed by an administrator before
            publication.
          </p>
        </div>
        <button className="button button-outline" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      {profileState?.reviewNote && (
        <div className="form-alert form-alert-error">
          <CircleAlert size={16} />
          Review note: {profileState.reviewNote}
        </div>
      )}
      {profileState?.pendingReview && (
        <div className="review-state">
          <ShieldCheck size={18} />
          <span>
            <strong>In review</strong>Your submitted profile or changes are
            waiting for administrator review.
          </span>
        </div>
      )}
      <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">PROFILE DETAILS</p>
            <h2>
              {profileState?.published
                ? "Update your public profile"
                : "Create your public profile"}
            </h2>
          </div>
          <BadgeCheck size={20} />
        </div>
        <form className="dashboard-form" onSubmit={saveProfile}>
          <label>
            Full name
            <input
              name="name"
              value={profile.name}
              onChange={setField}
              required
              maxLength={160}
            />
          </label>
          <label>
            Public office
            <input
              name="office"
              value={profile.office}
              onChange={setField}
              required
              maxLength={120}
              placeholder="e.g. Municipal Councillor"
            />
          </label>
          <label>
            State / Union Territory
            <select
              name="state"
              value={profile.state}
              onChange={setField}
              required
            >
              <option value="">Select a region</option>
              {regions.map((region) => (
                <option key={region.name}>{region.name}</option>
              ))}
            </select>
          </label>
          <label>
            District
            <input
              name="district"
              value={profile.district}
              onChange={setField}
              required
              maxLength={100}
            />
          </label>
          <label>
            Constituency
            <input
              name="constituency"
              value={profile.constituency}
              onChange={setField}
              maxLength={120}
            />
          </label>
          <label>
            Municipality
            <input
              name="municipality"
              value={profile.municipality}
              onChange={setField}
              maxLength={120}
            />
          </label>
          <label>
            Ward
            <input
              name="ward"
              value={profile.ward}
              onChange={setField}
              maxLength={120}
            />
          </label>
          <label>
            Party affiliation
            <input
              name="party"
              value={profile.party}
              onChange={setField}
              maxLength={120}
            />
          </label>
          <label>
            Serving status
            <select name="status" value={profile.status} onChange={setField}>
              <option>Serving</option>
              <option>Former</option>
            </select>
          </label>
          <label>
            Public contact information
            <input
              name="publicContact"
              value={profile.publicContact}
              onChange={setField}
              maxLength={254}
              placeholder="Optional"
            />
          </label>
          <label className="wide-field">
            Biography
            <textarea
              name="bio"
              value={profile.bio}
              onChange={setField}
              rows="4"
              maxLength={3000}
            />
          </label>
          <label>
            Previous positions
            <textarea
              name="previousRoles"
              value={profile.previousRoles}
              onChange={setField}
              rows="3"
              placeholder="One position per line"
            />
          </label>
          <label>
            Education & professional background
            <textarea
              name="education"
              value={profile.education}
              onChange={setField}
              rows="3"
              placeholder="One item per line"
            />
          </label>
          <label className="wide-field">
            Future positions or constituencies
            <input
              name="intendedContests"
              value={profile.intendedContests}
              onChange={setField}
              maxLength={1000}
              placeholder="Optional, one item per line"
            />
          </label>
          <label className="wide-field file-field">
            <Upload size={15} />
            Profile photo
            <input
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <RequiredDeclaration checked={attested} onChange={setAttested} />
          <button
            className="button button-dark account-button wide-field"
            disabled={busy}
          >
            {busy ? "Submitting…" : "Submit profile for review"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>
      {profileState?.published && (
        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <p className="eyebrow">PUBLIC ACTIVITY</p>
              <h2>Share a community update</h2>
            </div>
            <Plus size={20} />
          </div>
          <form className="dashboard-form" onSubmit={submitPost}>
            <label className="wide-field">
              Post title
              <input
                value={post.title}
                onChange={(event) =>
                  setPost({ ...post, title: event.target.value })
                }
                required
                maxLength={160}
              />
            </label>
            <label>
              Category
              <select
                value={post.category}
                onChange={(event) =>
                  setPost({ ...post, category: event.target.value })
                }
              >
                <option>Community</option>
                <option>Infrastructure</option>
                <option>Public services</option>
                <option>Education</option>
                <option>Health</option>
                <option>Environment</option>
              </select>
            </label>
            <label className="wide-field">
              Update
              <textarea
                value={post.description}
                onChange={(event) =>
                  setPost({ ...post, description: event.target.value })
                }
                required
                rows="4"
                maxLength={5000}
              />
            </label>
            <label className="wide-field file-field">
              <Upload size={15} />
              Photos or videos (up to 8, 25 MB each)
              <input
                name="media"
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                multiple
              />
            </label>
            <RequiredDeclaration
              checked={postAttested}
              onChange={setPostAttested}
            />
            <button
              className="button button-dark account-button wide-field"
              disabled={busy}
            >
              {busy ? "Publishing…" : "Submit post for review"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
          <div className="own-post-list">
            <h3>Your recent posts</h3>
            {posts.length ? (
              posts.map((item) => (
                <div className="own-post-row" key={item.id}>
                  <span>{item.title}</span>
                  <small>{item.reviewStatus}</small>
                </div>
              ))
            ) : (
              <p>No posts submitted yet.</p>
            )}
          </div>
        </section>
      )}
      <div className="directory-note">
        <ShieldCheck size={18} />
        <span>
          Your public profile and posts remain hidden until an administrator
          approves them.
        </span>
      </div>
    </main>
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

function ReviewMedia({ url }) {
  const resolvedUrl = resolveMediaUrl(url);
  return /\.(mp4|webm)(?:[?#]|$)/i.test(url) ? (
    <video
      src={resolvedUrl}
      controls
      preload="metadata"
      aria-label="Submitted post video"
    />
  ) : (
    <a href={resolvedUrl} target="_blank" rel="noopener noreferrer">
      <img src={resolvedUrl} alt="Uploaded post attachment" loading="lazy" />
    </a>
  );
}

export function AdminDashboard() {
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
  );
}

export default InvitationRegistrationPage;
