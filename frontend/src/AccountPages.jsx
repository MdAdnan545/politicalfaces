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
import { InvitationRegistrationPage } from "./pages/InvitationRegistrationPage.jsx";
import { RepresentativeDashboard } from "./pages/RepresentativeDashboard.jsx";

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

<InvitationRegistrationPage/>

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

<RepresentativeDashboard/>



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





