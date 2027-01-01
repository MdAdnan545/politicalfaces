import React from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth, resolveMediaUrl, apiRequest } from "../auth.jsx";
import PartyLogoBadge from "../components/PartyLogoBadge.jsx";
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

function partyKey(value = "") {
  return value.normalize("NFKD").toLocaleLowerCase()
    .replace(/\p{M}+/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export const RepresentativeDashboard = () => {
  const navigate = useNavigate();

  const { token, user, signOut } = useAuth();
  const [profile, setProfile] = useState(blankProfile);
  const [partyLogoUrl, setPartyLogoUrl] = useState("");
  const [partyLogos, setPartyLogos] = useState([]);
  const [partyLogoError, setPartyLogoError] = useState("");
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

function RequiredDeclaration({ checked, onChange, label }) {
  return (
    <label className="grid grid-cols-[20px_1fr] items-start gap-[9px] rounded-[5px] border border-[#e3e7df] bg-[#f8f9f5] p-4">
      <input
        type="checkbox"
        className="mt-0.5 h-[18px] min-h-[18px] w-[18px] accent-[#315b3f]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        required
      />
      <span className="flex flex-col gap-[5px]">
        <strong className="text-sm text-[#415342]">Required accuracy declaration</strong>
        <small className="text-xs font-normal leading-[1.65] text-[#778077]">“{accuracyDeclaration}”</small>
        {label && <small className="text-xs font-normal leading-[1.65] text-[#778077]">{label}</small>}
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
          setPartyLogoUrl(profileResult.partyLogoUrl || "");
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

  useEffect(() => {
    let active = true;
    apiRequest("public/party-logos")
      .then((catalog) => {
        if (active) setPartyLogos(Array.isArray(catalog) ? catalog : []);
      })
      .catch((cause) => {
        if (active) setPartyLogoError(cause.message || "Party logos could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, []);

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
      setPartyLogoUrl(result.partyLogoUrl || "");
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
  const selectedPartyLogo = partyLogos.find((logo) =>
    [logo.partyName, ...(logo.aliases || [])].some((name) => partyKey(name) === partyKey(profile.party)));
  if (!user || !token) return <Navigate to="/login" replace />;

  if (user.role === "USER") {
    return (
      <main className="grid min-h-[62vh] place-items-start justify-items-center bg-[#f3f4ee] px-[18px] pt-[54px] pb-[75px] max-[680px]:px-[13px] max-[680px]:pt-[34px] max-[680px]:pb-[50px]">
        <div className="w-full max-w-[520px] rounded-[9px] border border-[#e4e8e0] bg-white p-9 shadow-[0_12px_35px_#233a2510] max-[680px]:px-5 max-[680px]:py-[26px]">
          <p className="mb-[9px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">YOUR ACCOUNT</p>
          <h1 className="m-0 font-[Manrope] text-[34px] font-bold tracking-[-.6px] text-[#27382c] max-[680px]:text-[29px]">Welcome, {user.email}</h1>
          <p className="my-2 mb-5 text-base leading-[1.7] text-[#788178] max-[680px]:text-sm">
            Your free account lets you browse and view public political profiles. Subscribe to create and publish your own representative profile.
          </p>
          <button
            type="button"
            className="mt-1 mb-3 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-xs font-bold text-white hover:bg-[#183b2c]"
            onClick={() => navigate("/subscription-checkout", { state: { returnTo: "/dashboard" } })}
          >
            Choose a plan <ArrowRight size={16} />
          </button>
          <button type="button" className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[13px] text-xs font-bold text-[#264d3a] hover:bg-[#eff1ea]" onClick={signOut}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </main>
    );
  }

  if (user.role !== "REPRESENTATIVE") return <Navigate to="/admin" replace />;

  return (
    <main className="mx-auto max-w-[1120px] px-5 pt-[52px] pb-20 max-[680px]:px-[13px] max-[680px]:pt-8 max-[680px]:pb-14">
      <div className="mb-5 flex items-start justify-between gap-[18px] max-[680px]:flex-col">
        <div>
          <p className="mb-[7px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">YOUR PRIVATE DASHBOARD</p>
          <h1 className="m-0 break-words font-[Manrope] text-[34px] font-bold tracking-[-.6px] text-[#27382c] max-[680px]:text-[29px]">Welcome, {user.email}</h1>
          <p className="mt-[6px] text-base leading-[1.65] text-[#7a837b] max-[680px]:text-sm">Your public profile is published when you submit it.</p>
        </div>
        <button className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea] max-[680px]:self-end" onClick={signOut}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
      <PageStatus message={message} />
      <PageStatus message={error} error />
      {!profileLoaded ? <p className="py-5 text-sm text-[#818980]">Loading your profile…</p> : null}
      {profileLoaded && profileState?.removed && (
        <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
          <p className="mb-[7px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">PROFILE REMOVED</p>
          <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Your profile is no longer public</h2>
          <p className="my-2 mb-5 text-base leading-[1.7] text-[#788178]">
            Reason: {profileState.removalReason || "No reason was provided."}
          </p>
        </section>
      )}
      {profileLoaded && !profileState?.removed && (!profileState?.published || editingProfile) && <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
        <div className="mb-5 flex items-center justify-between text-[#648068]">
          <div>
            <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">PROFILE DETAILS</p>
            <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">
              {profileState?.published
                ? "Update your public profile"
                : "Create your public profile"}
            </h2>
          </div>
        </div>
        <form className="grid grid-cols-2 gap-3 text-sm max-[680px]:grid-cols-1 max-[680px]:gap-[10px] [&_label]:flex [&_label]:flex-col [&_label]:gap-[6px] [&_label]:font-bold [&_label]:text-[#516051] [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-[5px] [&_input]:border [&_input]:border-[#e1e6de] [&_input]:bg-[#fcfcfa] [&_input]:px-[10px] [&_input]:py-[9px] [&_input]:text-[15px] [&_input]:font-normal [&_input]:text-[#344439] [&_input]:outline-none [&_input:focus]:border-[#9bb39c] [&_input:focus]:ring-[3px] [&_input:focus]:ring-[#8ba68c]/10 [&_select]:min-h-12 [&_select]:w-full [&_select]:rounded-[5px] [&_select]:border [&_select]:border-[#e1e6de] [&_select]:bg-[#fcfcfa] [&_select]:px-[10px] [&_select]:py-[9px] [&_select]:text-[15px] [&_select]:text-[#344439] [&_textarea]:min-h-[75px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[5px] [&_textarea]:border [&_textarea]:border-[#e1e6de] [&_textarea]:bg-[#fcfcfa] [&_textarea]:px-[10px] [&_textarea]:py-[9px] [&_textarea]:text-[15px] [&_textarea]:text-[#344439] [&_textarea]:outline-none [&_textarea:focus]:border-[#9bb39c] [&_textarea:focus]:ring-[3px] [&_textarea:focus]:ring-[#8ba68c]/10" onSubmit={saveProfile}>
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
              list="party-logo-options"
              value={profile.party}
              onChange={setField}
              maxLength={120}
            />
            <datalist id="party-logo-options">
              {partyLogos.map((logo) => <option key={logo.id} value={logo.partyName} />)}
            </datalist>
            {selectedPartyLogo ? (
              <span className="mt-1 inline-flex items-center gap-2 text-xs font-normal text-[#68756b]">
                <img src={resolveMediaUrl(selectedPartyLogo.logoUrl)} alt="" className="h-6 w-6 rounded-full border border-[#e4e8e0] bg-white object-contain p-0.5" />
                {selectedPartyLogo.partyName} logo will appear on your profile.
              </span>
            ) : profile.party.trim() ? (
              <span className="mt-1 text-xs font-normal text-[#879087]">No approved logo is listed for this party yet.</span>
            ) : null}
            {partyLogoError && <span className="mt-1 text-xs font-normal text-[#a04e44]" role="alert">{partyLogoError}</span>}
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
          <label className="col-span-2 max-[680px]:col-span-1">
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
          <label className="col-span-2 max-[680px]:col-span-1">
            Future positions or constituencies
            <input
              name="intendedContests"
              value={profile.intendedContests}
              onChange={setField}
              maxLength={1000}
              placeholder="Optional, one item per line"
            />
          </label>
          <div className="col-span-2 rounded-md border border-[#e5e8e0] bg-[#fbfcf8] p-[14px] max-[680px]:col-span-1">
            <div>
              <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC SERVICE SNAPSHOT</p>
              <p className="m-0 text-[10px] text-[#7c867c]">These figures and recognitions are self-reported by you.</p>
            </div>
            <div className="mt-[11px] grid grid-cols-2 gap-[10px] max-[680px]:grid-cols-1">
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
              <label className="col-span-2 max-[680px]:col-span-1">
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
          <label className="col-span-2 flex min-h-[46px] flex-row items-center gap-[9px] rounded-[5px] border border-dashed border-[#cbd6c9] bg-[#f8faf6] p-[11px] text-sm text-[#5a725b] max-[680px]:col-span-1">
            <Upload size={15} />
            Profile photo
            <input className="ml-auto max-w-[70%] border-0 bg-transparent p-0.5 text-xs"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <RequiredDeclaration checked={attested} onChange={setAttested} />
          <button
            className="col-span-2 mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-sm font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60 max-[680px]:col-span-1"
            disabled={busy}
          >
            {busy ? "Saving…" : profileState?.published ? "Save profile changes" : "Publish profile"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>}
      {profileLoaded && profileState?.published && !profileState?.removed && !editingProfile && (
        <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
          <div className="mb-5 flex items-center justify-between text-[#648068]">
            <div>
              <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">YOUR PUBLIC PROFILE</p>
              <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">{profile.name}</h2>
            </div>
            <button type="button" className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[14px] text-sm font-bold text-[#264d3a] hover:bg-[#eff1ea]" onClick={() => setEditingProfile(true)}>
              Update profile
            </button>
          </div>
          <div className="flex items-center gap-4">
            <span className="relative inline-grid h-16 w-16 shrink-0">
              {profile.photoUrl ? (
                <img src={resolveMediaUrl(profile.photoUrl)} alt="" className="h-16 w-16 rounded-full object-cover" />
              ) : (
                <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e6ede4] font-[Manrope] text-lg font-bold text-[#526b55]">
                  {(profile.name || "P").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </span>
              )}
              <PartyLogoBadge logoUrl={partyLogoUrl || selectedPartyLogo?.logoUrl} partyName={profile.party} />
            </span>
            <div>
              <p>{profile.office} · {[profile.constituency, profile.state].filter(Boolean).join(", ")}</p>
              {profile.party && <p className="text-sm text-[#68756b]">{profile.party}</p>}
            </div>
          </div>
        </section>
      )}
      {profileState?.published && !profileState?.removed && (
        <section className="mt-[15px] rounded-lg border border-[#e4e8e0] bg-white p-7 max-[680px]:px-4 max-[680px]:py-5">
          <div className="mb-5 flex items-center justify-between text-[#648068]">
            <div>
              <p className="mb-[5px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC ACTIVITY</p>
              <h2 className="m-0 font-[Manrope] text-2xl font-bold text-[#2c3e31]">Share a community update</h2>
            </div>
            <Plus size={20} />
          </div>
          <form className="grid grid-cols-2 gap-3 text-sm max-[680px]:grid-cols-1 max-[680px]:gap-[10px] [&_label]:flex [&_label]:flex-col [&_label]:gap-[6px] [&_label]:font-bold [&_label]:text-[#516051] [&_input]:min-h-12 [&_input]:w-full [&_input]:rounded-[5px] [&_input]:border [&_input]:border-[#e1e6de] [&_input]:bg-[#fcfcfa] [&_input]:px-[10px] [&_input]:py-[9px] [&_input]:text-[15px] [&_input]:font-normal [&_input]:text-[#344439] [&_input]:outline-none [&_input:focus]:border-[#9bb39c] [&_input:focus]:ring-[3px] [&_input:focus]:ring-[#8ba68c]/10 [&_select]:min-h-12 [&_select]:w-full [&_select]:rounded-[5px] [&_select]:border [&_select]:border-[#e1e6de] [&_select]:bg-[#fcfcfa] [&_select]:px-[10px] [&_select]:py-[9px] [&_select]:text-[15px] [&_select]:text-[#344439] [&_textarea]:min-h-[75px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[5px] [&_textarea]:border [&_textarea]:border-[#e1e6de] [&_textarea]:bg-[#fcfcfa] [&_textarea]:px-[10px] [&_textarea]:py-[9px] [&_textarea]:text-[15px] [&_textarea]:text-[#344439] [&_textarea]:outline-none [&_textarea:focus]:border-[#9bb39c] [&_textarea:focus]:ring-[3px] [&_textarea:focus]:ring-[#8ba68c]/10" onSubmit={submitPost}>
            <label className="col-span-2 max-[680px]:col-span-1">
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
            <label className="col-span-2 max-[680px]:col-span-1">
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
            <label className="col-span-2 flex min-h-[46px] flex-row items-center gap-[9px] rounded-[5px] border border-dashed border-[#cbd6c9] bg-[#f8faf6] p-[11px] font-bold text-[#5a725b] max-[680px]:col-span-1">
              <Upload size={15} />
              Photos or videos (up to 8, 25 MB each)
              <input className="ml-auto max-w-[70%] border-0 bg-transparent p-0.5 text-xs"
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
              className="col-span-2 mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-sm font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60 max-[680px]:col-span-1"
              disabled={busy}
            >
              {busy ? "Publishing…" : "Publish update"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
          <div className="mt-[19px] border-t border-[#eaede6] pt-3">
            <h3 className="mb-2 mt-0 font-[Manrope] text-base font-bold">Your recent posts</h3>
            {posts.length ? (
              posts.map((item) => (
                <div className="flex items-center justify-between gap-[10px] border-t border-[#f0f1ec] py-[9px] text-sm" key={item.id}>
                  <span>{item.title}</span>
                  <small className="rounded-full bg-[#f6f1e4] px-[7px] py-1 text-[11px] text-[#8e7c51]">{new Date(item.createdAt).toLocaleDateString()}</small>
                </div>
              ))
            ) : (
              <p className="text-[13px] text-[#838b82]">No posts submitted yet.</p>
            )}
          </div>
        </section>
      )}
    </main>

   
    
  )
}
