import React from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth, resolveMediaUrl, apiRequest } from "../auth.jsx";
import { accuracyDeclaration, regions, workCategories } from "../data.js";
import {
  Award,
  ArrowRight,
  Check,
  CircleAlert,
  LogOut,
  Plus,
  Upload,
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
  citizenPoints: 0,
  complaintsRaised: 0,
  complaintsAddressed: 0,
  badges: "",
};


export const RepresentativeDashboard = () => {
  const navigate = useNavigate();

  const { token, user, signOut } = useAuth();
  const [profile, setProfile] = useState(blankProfile);
  const [profileState, setProfileState] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [editingProfile, setEditingProfile] = useState(true);
  const [posts, setPosts] = useState([]);
  const [post, setPost] = useState({
    title: "",
    description: "",
    category: workCategories[0],
    mediaUrls: [],
  });
  const [attested, setAttested] = useState(false);
  const [postAttested, setPostAttested] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);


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

  useEffect(() => {
    if (user?.role !== "REPRESENTATIVE") return;
    Promise.all([
      apiRequest("representative/me", { token }),
      apiRequest("representative/profile", { token }),
      apiRequest("representative/posts", { token }),
    ])
      .then(([dashboard, profileResult, ownPosts]) => {
        setProfileState(dashboard.profile);
        if (profileResult.profile) {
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
            citizenPoints: profileResult.profile.citizenPoints ?? 0,
            complaintsRaised: profileResult.profile.complaintsRaised ?? 0,
            complaintsAddressed:
              profileResult.profile.complaintsAddressed ?? 0,
            badges: (profileResult.profile.badges || []).join("\n"),
          });
          setEditingProfile(false);
        } else {
          setEditingProfile(true);
        }
        setPosts(ownPosts);
        setProfileLoaded(true);
      })
      .catch((cause) => {
        setError(cause.message);
        setProfileLoaded(true);
      });
  }, [token, user?.role]);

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
        badges: toList(profile.badges),
        citizenPoints: Number(profile.citizenPoints),
        complaintsRaised: Number(profile.complaintsRaised),
        complaintsAddressed: Number(profile.complaintsAddressed),
        accuracyConfirmed: attested,
      };

      const result = await apiRequest("representative/profile", {
        method: "PUT",
        token,
        body: JSON.stringify(submission),
      });
      setProfileState({ published: true, removed: false });
      setEditingProfile(false);
      setAttested(false);
      setMessage(result.message);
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
        category: workCategories[0],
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
  if (!user || !token) return <Navigate to="/login" replace />;

  if (user.role === "USER") {
    return (
      <main className="account-shell">
        <div className="account-card">
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>Welcome, {user.email}</h1>
          <p className="account-intro">
            Your free account lets you browse and view public political profiles. Subscribe to create and publish your own representative profile.
          </p>
          <button
            type="button"
            className="button button-dark account-button"
            onClick={() => navigate("/subscription-checkout", { state: { returnTo: "/dashboard" } })}
          >
            Choose a plan <ArrowRight size={16} />
          </button>
          <button type="button" className="button button-outline" onClick={signOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </main>
    );
  }

  if (user.role !== "REPRESENTATIVE") return <Navigate to="/admin" replace />;

  return (
    <main className="dashboard-shell">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">YOUR PRIVATE DASHBOARD</p>
          <h1>Welcome, {user.email}</h1>
          <p>Your public profile is published when you submit it.</p>
        </div>
        <button className="button button-outline" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      {!profileLoaded ? <p className="status-message">Loading your profile…</p> : null}
      {profileLoaded && profileState?.removed && (
        <section className="dashboard-card">
          <p className="eyebrow">PROFILE REMOVED</p>
          <h2>Your profile is no longer public</h2>
          <p className="account-intro">
            Reason: {profileState.removalReason || "No reason was provided."}
          </p>
        </section>
      )}
      {profileLoaded && !profileState?.removed && (!profileState?.published || editingProfile) && <section className="dashboard-card">
        <div className="dashboard-card-heading">
          <div>
            <p className="eyebrow">PROFILE DETAILS</p>
            <h2>
              {profileState?.published
                ? "Update your public profile"
                : "Create your public profile"}
            </h2>
          </div>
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
          <div className="wide-field profile-metrics-editor">
            <div>
              <p className="eyebrow">PUBLIC SERVICE SNAPSHOT</p>
              <p>These figures and recognitions are self-reported by you.</p>
            </div>
            <div className="dashboard-form profile-metrics-fields">
              <label>
                Public service points
                <input
                  name="citizenPoints"
                  type="number"
                  min="0"
                  max="100000000"
                  value={profile.citizenPoints}
                  onChange={setField}
                />
              </label>
              <label>
                Complaints raised
                <input
                  name="complaintsRaised"
                  type="number"
                  min="0"
                  max="100000000"
                  value={profile.complaintsRaised}
                  onChange={setField}
                />
              </label>
              <label>
                Complaints addressed
                <input
                  name="complaintsAddressed"
                  type="number"
                  min="0"
                  max="100000000"
                  value={profile.complaintsAddressed}
                  onChange={setField}
                />
              </label>
              <label className="wide-field">
                Achievements and badges
                <textarea
                  name="badges"
                  value={profile.badges}
                  onChange={setField}
                  rows="3"
                  maxLength="1600"
                  placeholder="One recognition or achievement per line"
                />
              </label>
            </div>
          </div>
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
            {busy ? "Saving…" : profileState?.published ? "Save profile changes" : "Publish profile"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>}
      {profileLoaded && profileState?.published && !profileState?.removed && !editingProfile && (
        <section className="dashboard-card">
          <div className="dashboard-card-heading">
            <div>
              <p className="eyebrow">YOUR PUBLIC PROFILE</p>
              <h2>{profile.name}</h2>
            </div>
            <button type="button" className="button button-outline" onClick={() => setEditingProfile(true)}>
              Update profile
            </button>
          </div>
          <p>{profile.office} · {[profile.constituency, profile.state].filter(Boolean).join(", ")}</p>
        </section>
      )}
      {profileState?.published && !profileState?.removed && (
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
                {workCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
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
              {busy ? "Publishing…" : "Publish update"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
          <div className="own-post-list">
            <h3>Your recent posts</h3>
            {posts.length ? (
              posts.map((item) => (
                <div className="own-post-row" key={item.id}>
                  <span>{item.title}</span>
                  <small>{new Date(item.createdAt).toLocaleDateString()}</small>
                </div>
              ))
            ) : (
              <p>No posts submitted yet.</p>
            )}
          </div>
        </section>
      )}
    </main>

   
    
  )
}
