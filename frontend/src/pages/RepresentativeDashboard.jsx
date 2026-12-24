import React from 'react'
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth, resolveMediaUrl, apiRequest } from '../auth.jsx';
import {accuracyDeclaration, regions } from '../data.js';



import { useEffect, useRef, useState } from "react";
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


export const RepresentativeDashboard = () => {
  const navigate = useNavigate();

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

      navigate("/subscription-checkout", {
        state: {
          profileSubmission: submission,
          returnTo: "/representative/dashboard",
        },
      });
    } catch (cause) {
      setError(cause.message);
      setBusy(false);
    }
  }


  // async function saveProfile(event) {
  //   event.preventDefault();
  //   setBusy(true);
  //   setError("");
  //   setMessage("");
  //   try {
  //     const form = event.currentTarget;
  //     const photo = form.elements.photo.files[0];
  //     const photoUrl = photo ? await upload(photo) : profile.photoUrl;
  //     const toList = (value) =>
  //       value
  //         .split("\n")
  //         .map((item) => item.trim())
  //         .filter(Boolean);

  //     const submission = {
  //       ...profile,
  //       photoUrl,
  //       previousRoles: toList(profile.previousRoles),
  //       education: toList(profile.education),
  //       intendedContests: toList(profile.intendedContests),
  //       accuracyConfirmed: attested,
  //     };
  //     navigate("/subscription-checkout", {
  //     state: {
  //       profileSubmission: submission,
  //       returnTo: "/representative/dashboard", // match your route
  //     },
  //   });

  //     const result = await apiRequest("representative/profile", {
  //       method: "PUT",
  //       token,
  //       body: JSON.stringify(submission),
  //     });
  //     setMessage(result.message);
  //     setProfileState((current) => ({
  //       ...current,
  //       pendingReview: true,
  //       reviewStatus: "PENDING",
  //     }));
  //     setAttested(false);
  //   } catch (cause) {
  //     setError(cause.message);
  //   } finally {
  //     setBusy(false);
  //   }
  // }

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

   
    
  )
}
