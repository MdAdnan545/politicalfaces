import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { apiRequest, resolveMediaUrl, useAuth } from "../auth.jsx";

import {
  Check,
  CircleAlert,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

const BHARATLAS_API = "https://bharatlas.com/api/v1";
const BHARATLAS_DOWNLOAD_HOSTS = new Set([
  "bharatlas.com",
  "data.bharatlas.com",
]);

function isBharatlasDownloadUrl(value) {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      BHARATLAS_DOWNLOAD_HOSTS.has(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return "Size unavailable";
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB"];
  let size = value / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(1)} ${units[unit]}`;
}

export const AdminDashboard = () => {

  const { token, user, signOut } = useAuth();
  const [boundaryMessage, setBoundaryMessage] = useState("");
  const [bharatlasLayers, setBharatlasLayers] = useState([]);
  const [bharatlasLayerId, setBharatlasLayerId] = useState("");
  const [bharatlasSearch, setBharatlasSearch] = useState("");
  const [bharatlasLoaded, setBharatlasLoaded] = useState(false);
  const [bharatlasLoading, setBharatlasLoading] = useState(false);
  const [bharatlasError, setBharatlasError] = useState("");
  const [wardImportJob, setWardImportJob] = useState(null);
  const [wardImportStarting, setWardImportStarting] = useState(false);
  const [partyLogoCatalog, setPartyLogoCatalog] = useState([]);
  const [partyLogoBusy, setPartyLogoBusy] = useState(false);
  const [partyLogoMessage, setPartyLogoMessage] = useState("");
  const [partyLogoError, setPartyLogoError] = useState("");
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

  useEffect(() => {
    if (!wardImportJob || !["QUEUED", "RUNNING"].includes(wardImportJob.status)) return undefined;
    const timer = setTimeout(() => {
      apiRequest(`admin/boundaries/import/jobs/${encodeURIComponent(wardImportJob.id)}`, { token })
        .then(setWardImportJob)
        .catch((cause) => {
          setWardImportJob((current) => current
            ? { ...current, status: "FAILED", error: cause.message }
            : current);
        });
    }, 3000);
    return () => clearTimeout(timer);
  }, [token, wardImportJob]);

  useEffect(() => {
    let active = true;
    if (!token || user?.role !== "ADMIN") return () => { active = false; };
    apiRequest("admin/party-logos", { token })
      .then((catalog) => {
        if (active) setPartyLogoCatalog(Array.isArray(catalog) ? catalog : []);
      })
      .catch((cause) => {
        if (active) setPartyLogoError(cause.message);
      });
    return () => {
      active = false;
    };
  }, [token, user?.role]);

  function PageStatus({ message, error = false }) {
    if (!message) return null;
    return (
      <div
        className={`my-[11px] flex items-start gap-2 rounded-[5px] border p-[14px] text-sm leading-[1.6] ${
          error
            ? "border-[#eddbd5] bg-[#fbf2ef] text-[#a05447]"
            : "border-[#d5e5d4] bg-[#f1f7f0] text-[#4f704e]"
        } [&_svg]:shrink-0`}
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

  async function importBharatlasWards() {
    setWardImportStarting(true);
    setError("");
    try {
      const job = await apiRequest("admin/boundaries/import/bharatlas-sbm-wards", {
        method: "POST",
        token,
      });
      setWardImportJob(job);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setWardImportStarting(false);
    }
  }

  async function savePartyLogo(event) {
    event.preventDefault();
    setPartyLogoBusy(true);
    setPartyLogoError("");
    setPartyLogoMessage("");
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("rightsConfirmed", form.elements.rightsConfirmed.checked ? "true" : "false");
    try {
      const result = await apiRequest("admin/party-logos", {
        method: "POST",
        token,
        body: data,
      });
      setPartyLogoCatalog((current) => [
        ...current.filter((logo) => logo.id !== result.partyLogo.id),
        result.partyLogo,
      ].sort((a, b) => a.partyName.localeCompare(b.partyName)));
      setPartyLogoMessage(result.message);
      form.reset();
    } catch (cause) {
      setPartyLogoError(cause.message);
    } finally {
      setPartyLogoBusy(false);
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
            layer.id === "sbm_wards" ||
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
    <main className="mx-auto max-w-[1160px] px-5 pt-[52px] pb-20 max-[680px]:px-[13px] max-[680px]:pt-8 max-[680px]:pb-14">
      <div className="mb-5 flex items-start justify-between gap-[18px] max-[680px]:flex-col">
        <div>
          <p className="mb-[7px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">SUPER ADMIN</p>
          <h1 className="m-0 break-words font-[Manrope] text-[34px] font-bold tracking-[-.7px] text-[#27382c] max-[680px]:text-[29px]">Super administration</h1>
          <p className="mt-[6px] text-base leading-[1.65] text-[#7a837b] max-[680px]:text-sm">Manage accounts, public profiles, and geographic directory data.</p>
        </div>
        <button className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea] max-[680px]:self-end" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        <div className="mb-5 flex items-center justify-between text-[#648068]">
          <div>
            <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">ACCOUNT MANAGEMENT</p>
            <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Registered users</h2>
          </div>
          <ShieldCheck size={20} />
        </div>
        <p className="my-2 mb-5 text-[15px] leading-[1.7] text-[#788178]">
          Review every account by role. Removing a profile hides it from the
          public directory and records your reason; the account remains active.
        </p>
        <div className="my-[14px] mb-[17px] flex flex-wrap gap-2" role="tablist" aria-label="User sections">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={userSection === section.id}
              className={`inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md px-[13px] py-[10px] text-xs font-bold transition-colors max-[680px]:px-[9px] max-[680px]:py-[9px] max-[680px]:text-[10px] ${
                userSection === section.id
                  ? "bg-[#264d3a] text-white hover:bg-[#183b2c]"
                  : "border border-[#d9ded6] bg-transparent text-[#264d3a] hover:bg-[#eff1ea]"
              } [&_span]:inline-grid [&_span]:h-5 [&_span]:min-w-5 [&_span]:place-items-center [&_span]:rounded-full [&_span]:bg-white/20 [&_span]:px-[5px] [&_span]:text-[10px]`}
              onClick={() => setUserSection(section.id)}
            >
              {section.label} <span>{section.count}</span>
            </button>
          ))}
        </div>
        <PageStatus message={usersError} error />
        {usersError ? null : usersLoading ? (
          <p className="py-1.5 text-sm text-[#879087]">Loading registered users…</p>
        ) : userSection === "removed" ? (
          removedProfiles.length ? (
            <div className="border-t border-[#e8ebe4]">
              {removedProfiles.map((profile) => (
                <article className="flex items-start justify-between gap-[18px] border-b border-[#eceee8] py-[17px] max-[680px]:flex-col" key={profile.profileId}>
                  <div>
                    <strong>{profile.profileName || "Unnamed profile"}</strong>
                    <small>{profile.accountEmail || "Account unavailable"} · Removed {formatDate(profile.removedAt)}</small>
                    <p><strong>Reason:</strong> {profile.reason}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="py-1.5 text-sm text-[#879087]">No profiles have been removed.</p>
          )
        ) : visibleUsers.length ? (
          <div className="border-t border-[#e8ebe4]">
            {visibleUsers.map((item) => (
              <article className="flex items-start justify-between gap-[18px] border-b border-[#eceee8] py-[17px] max-[680px]:flex-col" key={item.id}>
                <div className="flex min-w-0 flex-col gap-[5px]">
                  <strong className="break-words text-sm text-[#34483a]">{userName(item)}</strong>
                  <small className="break-words text-[11px] leading-[1.5] text-[#7e887f]">{item.email} · {item.role} · {item.status}</small>
                  <small className="break-words text-[11px] leading-[1.5] text-[#7e887f]">
                    Joined {formatDate(item.createdAt)}
                    {item.city || item.country
                      ? ` · ${[item.city, item.country].filter(Boolean).join(", ")}`
                      : ""}
                  </small>
                  {item.profileId && (
                    <p className="my-0.5 break-words text-xs leading-[1.5] text-[#68756b]">
                      Profile: {item.profileName || "Unnamed profile"}
                      {item.profileRemoved ? " · Removed" : ""}
                    </p>
                  )}
                  {item.profileRemoved && item.removalReason && (
                    <p className="my-0.5 break-words text-xs leading-[1.5] text-[#68756b]"><strong>Removal reason:</strong> {item.removalReason}</p>
                  )}
                </div>
                {item.profileId && !item.profileRemoved && (
                  <div className="w-full max-w-[390px] shrink-0 max-[680px]:w-full">
                    {removeProfileId === item.profileId ? (
                      <form
                        className="grid gap-[9px] [&_label]:grid [&_label]:gap-[6px] [&_label]:text-[11px] [&_label]:font-bold [&_label]:text-[#536354] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[5px] [&_textarea]:border [&_textarea]:border-[#e1e6de] [&_textarea]:bg-[#fcfcfa] [&_textarea]:px-[10px] [&_textarea]:py-[9px] [&_textarea]:text-xs [&_textarea]:leading-[1.5] [&>div]:flex [&>div]:justify-end [&>div]:gap-2 max-[680px]:[&>div]:flex-col"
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
                            className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-3 py-2.5 text-[11px] font-bold text-[#264d3a] hover:bg-[#eff1ea] max-[680px]:flex-1"
                            type="button"
                            disabled={removeBusy}
                            onClick={() => {
                              setRemoveProfileId("");
                              setRemoveReason("");
                            }}
                          >
                            Cancel
                          </button>
                          <button className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-3 py-2.5 text-[11px] font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60 max-[680px]:flex-1">
                            <Trash2 size={15} /> {removeBusy ? "Removing…" : "Remove profile"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="inline-flex cursor-pointer items-center justify-center gap-[9px] whitespace-nowrap rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea] max-[680px]:w-full"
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
          <p className="py-1.5 text-sm text-[#879087]">No users in this section.</p>
        )}
      </section>
      <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        <div className="mb-4 flex items-center justify-between gap-3 text-[#648068]">
          <div>
            <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">PARTY IDENTITY</p>
            <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Authorized party logos</h2>
          </div>
          <ShieldCheck size={20} />
        </div>
        <p className="my-2 mb-4 text-sm leading-6 text-[#788178]">
          Upload only logos you are authorized to store and display. Politicians’ party names are matched against the party name and aliases; a matched logo appears as a badge on their photo and profile.
        </p>
        <form className="grid grid-cols-2 gap-3 text-sm max-[680px]:grid-cols-1 [&_label]:flex [&_label]:flex-col [&_label]:gap-[6px] [&_label]:font-semibold [&_label]:text-[#516051] [&_input]:min-h-11 [&_input]:w-full [&_input]:rounded-[5px] [&_input]:border [&_input]:border-[#e1e6de] [&_input]:bg-[#fcfcfa] [&_input]:px-[10px] [&_input]:py-[9px] [&_input]:text-sm [&_input]:font-normal [&_input]:text-[#344439] [&_input]:outline-none [&_input:focus]:border-[#9bb39c] [&_input:focus]:ring-[3px] [&_input:focus]:ring-[#8ba68c]/10 [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[5px] [&_textarea]:border [&_textarea]:border-[#e1e6de] [&_textarea]:bg-[#fcfcfa] [&_textarea]:px-[10px] [&_textarea]:py-[9px] [&_textarea]:text-sm [&_textarea]:font-normal [&_textarea]:text-[#344439]"
          onSubmit={savePartyLogo}
        >
          <label>
            Party name
            <input name="partyName" required maxLength={120} />
          </label>
          <label>
            Image file (JPEG, PNG, or WebP; up to 5 MB)
            <input name="file" type="file" accept="image/jpeg,image/png,image/webp" required />
          </label>
          <label className="col-span-2 max-[680px]:col-span-1">
            Alternate names (one per line)
            <textarea name="aliases" rows={2} placeholder="Common abbreviations and alternate spellings" />
          </label>
          <label>
            License
            <input name="license" required maxLength={120} placeholder="e.g. CC BY 4.0, public domain, permission" />
          </label>
          <label>
            Attribution / creator
            <input name="attribution" required maxLength={240} />
          </label>
          <label className="col-span-2 max-[680px]:col-span-1">
            Source URL (optional)
            <input name="sourceUrl" type="url" placeholder="https://…" />
          </label>
          <label className="col-span-2 max-[680px]:col-span-1">
            Rights basis
            <input name="rightsBasis" required maxLength={500} placeholder="Why this logo may be stored and displayed" />
          </label>
          <label className="col-span-2 flex flex-row items-start gap-2 font-normal text-[#68756b] max-[680px]:col-span-1">
            <input name="rightsConfirmed" type="checkbox" required className="mt-1 h-4 w-4 accent-[#315b3f]" />
            I confirm that this logo may be stored and displayed by this service under the license or permission stated above.
          </label>
          <button className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#264d3a] px-4 py-2 text-sm font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60 max-[680px]:col-span-1" disabled={partyLogoBusy}>
            <Upload size={15} /> {partyLogoBusy ? "Saving logo…" : "Save party logo"}
          </button>
        </form>
        <PageStatus message={partyLogoMessage} />
        <PageStatus message={partyLogoError} error />
        {partyLogoCatalog.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-4">
            {partyLogoCatalog.map((logo) => (
              <li key={logo.id} className="flex items-center gap-2 rounded-md border border-[#e8ebe4] p-2 text-xs text-[#536354]">
                <img src={resolveMediaUrl(logo.logoUrl)} alt="" className="h-8 w-8 rounded-full border border-[#e4e8e0] bg-white object-contain p-1" />
                <span className="min-w-0">
                  <strong className="block truncate">{logo.partyName}</strong>
                  <small className="text-[#879087]">{logo.license}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        <div className="mb-5 flex items-center justify-between text-[#648068]">
          <div>
            <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">GEOGRAPHIC DIRECTORY</p>
            <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Import licensed GeoJSON boundaries</h2>
          </div>
          <ShieldCheck size={20} />
        </div>
        <p className="my-2 mb-5 text-[15px] leading-[1.7] text-[#788178]">
          Import state, district, constituency, municipality, or ward features.
          Each feature needs           <code className="rounded-[3px] bg-[#f0f3ed] px-1 py-0.5 text-xs text-[#49664e]">properties.code</code>,{" "}
          <code className="rounded-[3px] bg-[#f0f3ed] px-1 py-0.5 text-xs text-[#49664e]">properties.name</code>, <code className="rounded-[3px] bg-[#f0f3ed] px-1 py-0.5 text-xs text-[#49664e]">properties.level</code>, an
          optional <code className="rounded-[3px] bg-[#f0f3ed] px-1 py-0.5 text-xs text-[#49664e]">properties.parentCode</code>, and Polygon or
          MultiPolygon geometry.
        </p>
        <form className="grid grid-cols-2 gap-3 text-sm max-[680px]:grid-cols-1 max-[680px]:gap-[10px] [&_label]:flex [&_label]:flex-col [&_label]:gap-[6px] [&_label]:text-sm [&_label]:font-bold [&_label]:text-[#516051] [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-[5px] [&_input]:border [&_input]:border-[#e1e6de] [&_input]:bg-[#fcfcfa] [&_input]:px-[10px] [&_input]:py-[9px] [&_input]:text-[15px] [&_input]:font-normal [&_input]:text-[#344439] [&_input]:outline-none [&_input:focus]:border-[#9bb39c] [&_input:focus]:ring-[3px] [&_input:focus]:ring-[#8ba68c]/10" onSubmit={importBoundaries}>
          <label className="col-span-2 flex min-h-12 flex-row items-center gap-[9px] rounded-[5px] border border-dashed border-[#cbd6c9] bg-[#f8faf6] p-[11px] text-sm text-[#5a725b] max-[680px]:col-span-1">
            <Upload size={15} />
            GeoJSON FeatureCollection
            <input className="ml-auto max-w-[70%] border-0 bg-transparent p-0.5 text-xs"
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
          <button           className="col-span-2 mt-1 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[14px] text-sm font-bold text-white hover:bg-[#183b2c] max-[680px]:col-span-1">
            <Upload size={15} /> Import boundary data
          </button>
        </form>
        {boundaryMessage && <PageStatus message={boundaryMessage} />}
      </section>
      <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        <div className="mb-5 flex items-center justify-between text-[#648068]">
          <div>
            <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">ON-DEMAND DATA CATALOG</p>
            <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Bharatlas boundary layers</h2>
          </div>
          <a
            className="text-sm font-bold text-[#60775f]"
            href="https://bharatlas.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Bharatlas ↗
          </a>
        </div>
        <p className="my-2 mb-5 text-[15px] leading-[1.7] text-[#788178]">
          Browse LGD block and panchayat boundaries and city ward datasets.
          Loading the catalog only retrieves layer metadata; it does not
          download or import boundary data.
        </p>
        <div className="flex flex-wrap items-end gap-3 [&_label]:flex [&_label]:min-w-[190px] [&_label]:flex-1 [&_label]:flex-col [&_label]:gap-[6px] [&_label]:text-sm [&_label]:font-bold [&_label]:text-[#516051] [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-[5px] [&_input]:border [&_input]:border-[#e1e6de] [&_input]:bg-[#fcfcfa] [&_input]:px-[10px] [&_input]:py-[9px] [&_input]:text-[15px] [&_input]:font-normal [&_input]:text-[#344439] [&_input:focus]:border-[#9bb39c] [&_input:focus]:outline-none [&_input:focus]:ring-[3px] [&_input:focus]:ring-[#8ba68c]/10">
          <button
            className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea] disabled:cursor-wait disabled:opacity-60"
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
          <p className="my-3 mb-[7px] text-[13px] text-[#818980]">
            {visibleBharatlasLayers.length} of {bharatlasLayers.length} relevant
            layers
          </p>
        )}
        {bharatlasLoaded && visibleBharatlasLayers.length > 0 && (
          <div className="grid max-h-[290px] overflow-auto rounded-[5px] border border-[#e7eae3]">
            {visibleBharatlasLayers.map((layer) => {
              const label =
                layer.level_meta?.label || `${layer.level} · ${layer.id}`;
              return (
                <button
                  className={`flex w-full items-center justify-between gap-3 border-0 border-b border-[#edf0e9] bg-white px-3 py-[13px] text-left last:border-b-0 hover:bg-[#f2f5ef] ${
                    bharatlasLayerId === layer.id ? "bg-[#f2f5ef]" : ""
                  }`}
                  type="button"
                  key={layer.id}
                  onClick={() => setBharatlasLayerId(layer.id)}
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <strong className="text-sm text-[#405342]">{label}</strong>
                    <small className="break-words text-xs text-[#818980]">
                      {layer.id} · {layer.source} ·{" "}
                      {Number(layer.rows).toLocaleString()} features
                    </small>
                  </span>
                  <span className="shrink-0 text-xs text-[#6b796b]">{layer.licence}</span>
                </button>
              );
            })}
          </div>
        )}
        {bharatlasLoaded && visibleBharatlasLayers.length === 0 && (
          <p className="py-1.5 text-sm text-[#879087]">No matching layers. Try another search.</p>
        )}
        {selectedBharatlasLayer && (
          <div className="mt-[14px] rounded-[5px] border border-[#e6e9e2] bg-[#fafbf8] p-[14px] [&_p]:my-[6px] [&_p]:break-words [&_p]:text-[13px] [&_p]:leading-[1.6] [&_p]:text-[#687469] [&_h3]:mt-0 [&_h3]:mb-2 [&_h3]:font-[Manrope] [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#344a39] [&_code]:text-xs [&_a]:rounded [&_a]:border [&_a]:border-[#dfe6dc] [&_a]:bg-white [&_a]:px-[9px] [&_a]:py-[7px] [&_a]:text-xs [&_a]:font-bold [&_a]:text-[#506c52] [&_a:hover]:bg-[#eff4ed]">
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
              <p className="rounded border border-[#eadfc8] bg-[#f8f4e9] p-[9px] text-[#806c3f]">
                {selectedBharatlasLayer.licence_notice}
              </p>
            )}
            {selectedBharatlasLayer.id === "sbm_wards" && (
              <div className="mt-3 rounded border border-[#e7e2d4] bg-[#fbf8ef] p-3">
                <p className="m-0 text-sm leading-6 text-[#675f4b]">
                  This dataset has 70,417 source features from Oct 2021–Jan 2025, but coverage and delimitation quality vary. It has no ward boundaries for West Bengal, Tripura, Mizoram, or Manipur. Only approved features are imported; uncovered points will remain without a ward rather than receive a guessed number. Exact user coordinates stay in this app and are not sent to Bharatlas.
                </p>
                <button
                  type="button"
                  className="mt-3 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#264d3a] px-4 py-2 text-sm font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60"
                  onClick={importBharatlasWards}
                  disabled={wardImportStarting || ["QUEUED", "RUNNING"].includes(wardImportJob?.status)}
                >
                  <Upload size={15} />
                  {wardImportStarting
                    ? "Loading local ward data…"
                    : ["QUEUED", "RUNNING"].includes(wardImportJob?.status)
                      ? "Loading ward data…"
                      : wardImportJob?.status === "COMPLETED"
                        ? "Reload local ward file"
                        : "Load approved ward polygons locally"}
                </button>
                {wardImportJob && (
                  <div className="mt-3">
                    {wardImportJob.status === "FAILED" ? (
                      <PageStatus message={wardImportJob.error} error />
                    ) : (
                      <PageStatus
                        message={wardImportJob.status === "COMPLETED"
                          ? `Local file ready: ${wardImportJob.imported.toLocaleString()} approved wards indexed; ${wardImportJob.skipped.toLocaleString()} non-approved rows skipped (${wardImportJob.rowsSeen.toLocaleString()} source rows processed).`
                          : `${wardImportJob.status === "QUEUED" ? "Queued" : "Loading"}: ${wardImportJob.imported.toLocaleString()} approved wards indexed; ${wardImportJob.rowsSeen.toLocaleString()} rows processed.`}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-[7px]">
              {Object.entries(selectedBharatlasLayer.downloads || {}).map(
                ([format, download]) =>
                  download && isBharatlasDownloadUrl(download.url) && (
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
            <p className="mt-3 text-[#8a7049]">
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
