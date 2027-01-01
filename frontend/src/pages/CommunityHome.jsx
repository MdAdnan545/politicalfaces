import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  ImagePlus,
  Landmark,
  LocateFixed,
  MapPin,
  Users,
} from "lucide-react";
import PartyLogoBadge from "../components/PartyLogoBadge.jsx";
import {
  administrativeLocationFromResponse,
  apiRequest,
  resolveMediaUrl,
  useAuth,
} from "../auth.jsx";

const COMMUNITY_CATEGORIES = [
  "Top trending",
  "Upcoming campaigns",
  "Elections",
  "Latest news",
  "Political events",
];

function locationPart(location, level) {
  const value = location?.[level];
  if (typeof value === "string") return { name: value, code: "" };
  if (value) return value;
  const title = location?.[`${level}Name`];
  const code = location?.[`${level}Code`];
  return title || code ? { name: title || "", code: code || "" } : null;
}

function locationLabel(location) {
  return ["ward", "municipality", "district", "state"]
    .map((level) => locationPart(location, level)?.name)
    .filter(Boolean)
    .join(", ");
}

function getCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser does not support location access."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
      (error) => {
        const messages = {
          1: "Location access was denied. Allow it in your browser settings and try again.",
          2: "Your location could not be determined. Please try again.",
          3: "Location request timed out. Please try again.",
        };
        reject(new Error(messages[error.code] || "Could not access your current location."));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  });
}

function PublicPostCard({ post }) {
  const media = post.mediaUrls?.[0];
  const location = [post.ward, post.district, post.state].filter(Boolean).join(", ")
    || post.location;
  return (
    <article className="overflow-hidden rounded-xl border border-[#e5e8e0] bg-white shadow-sm">
      {media ? (
        <img
          src={resolveMediaUrl(media)}
          alt=""
          loading="lazy"
          className="h-64 w-full bg-[#eef1ea] object-cover"
        />
      ) : (
        <div className="grid h-52 place-items-center bg-[#eff2eb] text-[#66806a]">
          <ImagePlus size={38} strokeWidth={1.4} />
        </div>
      )}
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#eff3ed] px-3 py-1 text-xs font-bold text-[#45664d]">
            {post.category}
          </span>
          <span className="text-xs text-[#818980]">
            {post.date ? new Date(post.date).toLocaleDateString() : ""}
          </span>
        </div>
        <h2 className="mb-2 mt-4 font-[Manrope] text-xl font-bold tracking-tight text-[#26382d]">
          {post.title}
        </h2>
        <p className="whitespace-pre-wrap text-sm leading-6 text-[#707a71]">
          {post.description}
        </p>
        <div className="mt-4 flex items-center gap-2 border-t border-[#edf0e9] pt-4 text-xs text-[#768176]">
          <span className="font-semibold text-[#46584a]">{post.author || "Community member"}</span>
          {location && (
            <span className="ml-auto inline-flex items-center gap-1 text-right">
              <MapPin size={14} className="shrink-0" />
              {location}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function CommunityHome() {
  const { token, user, signIn } = useAuth();
  const [searchParams] = useSearchParams();
  const category = searchParams.get("category") || "";
  const [location, setLocation] = useState(user?.location || null);
  const [representatives, setRepresentatives] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [locatingFeed, setLocatingFeed] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [incidentLocation, setIncidentLocation] = useState(null);
  const [incidentArea, setIncidentArea] = useState(null);
  const [incidentBusy, setIncidentBusy] = useState(false);
  const [incidentError, setIncidentError] = useState("");
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const [postMessage, setPostMessage] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(COMMUNITY_CATEGORIES[0]);

  useEffect(() => {
    setLocation(user?.location || null);
  }, [user]);

  const ward = locationPart(location, "ward");
  const district = locationPart(location, "district");

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (category && category !== "Top trending") query.set("category", category);
    if (ward?.code) query.set("wardCode", ward.code);
    if (district?.code) query.set("districtCode", district.code);
    const suffix = query.size ? `?${query}` : "";
    setLoading(true);
    setError("");
    Promise.all([
      fetch(`${import.meta.env.VITE_API_BASE_URL || ""}/api/public/posts${suffix}`, {
        signal: controller.signal,
      }).then((response) => {
        if (!response.ok) throw new Error(`Could not load community posts (${response.status}).`);
        return response.json();
      }),
      fetch(`${import.meta.env.VITE_API_BASE_URL || ""}/api/public/representatives`, {
        signal: controller.signal,
      }).then((response) => {
        if (!response.ok) throw new Error(`Could not load local representatives (${response.status}).`);
        return response.json();
      }),
    ])
      .then(([postItems, people]) => {
        setPosts(Array.isArray(postItems) ? postItems : []);
        setRepresentatives(Array.isArray(people) ? people : []);
      })
      .catch((cause) => {
        if (cause.name !== "AbortError") setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [category, district?.code, refresh, ward?.code]);

  const areaPoliticians = useMemo(() => {
    const wardName = ward?.name?.trim().toLowerCase();
    const districtName = district?.name?.trim().toLowerCase();
    const sameWard = wardName
      ? representatives.filter((person) => person.ward?.trim().toLowerCase() === wardName)
      : [];
    const sameDistrict = districtName
      ? representatives.filter((person) => person.district?.trim().toLowerCase() === districtName)
      : [];
    return { sameWard, sameDistrict };
  }, [district?.name, representatives, ward?.name]);

  const wardPosts = useMemo(() => {
    const wardName = ward?.name?.trim().toLocaleLowerCase();
    return posts.filter((post) => {
      if (ward?.code && post.wardCode === ward.code) return true;
      return wardName && (post.location || "").split(",")
        .some((part) => part.trim().toLocaleLowerCase() === wardName);
    });
  }, [posts, ward?.code, ward?.name]);

  const districtPosts = useMemo(() => {
    const districtName = district?.name?.trim().toLocaleLowerCase();
    return posts.filter((post) => {
      if (district?.code && post.districtCode === district.code) return true;
      return districtName && (post.location || "").split(",")
        .some((part) => part.trim().toLocaleLowerCase() === districtName);
    });
  }, [district?.code, district?.name, posts]);

  const wardCouncillors = areaPoliticians.sameWard.filter((person) =>
    /councillor|councilor|ward member/i.test(person.title || ""));
  const wardMlaMp = areaPoliticians.sameWard.filter((person) =>
    /\bmla\b|\bmp\b|member of (?:the )?(?:legislative assembly|parliament)/i.test(person.title || ""));
  const districtMlas = areaPoliticians.sameDistrict.filter((person) =>
    /\bmla\b|member of (?:the )?legislative assembly/i.test(person.title || ""));
  const districtMps = areaPoliticians.sameDistrict.filter((person) =>
    /\bmp\b|member of (?:the )?parliament/i.test(person.title || ""));
  const districtWards = new Set(
    areaPoliticians.sameDistrict.map((person) => person.ward?.trim()).filter(Boolean),
  ).size;
  const partyCounts = areaPoliticians.sameDistrict.reduce((counts, person) => {
    const party = person.party?.trim();
    if (party) counts.set(party, (counts.get(party) || 0) + 1);
    return counts;
  }, new Map());
  const wardStats = [
    ["Active politician profiles", areaPoliticians.sameWard.filter((person) => person.status?.toLowerCase() === "serving").length],
    ["Ward councillor profiles", wardCouncillors.length],
    ["MLA & MP profiles", wardMlaMp.length],
    ["Public works posts", wardPosts.length],
  ];
  const districtStats = [
    ["MLA profiles", districtMlas.length],
    ["MP profiles", districtMps.length],
    ["Wards with profiles", districtWards],
    ["Public posts", districtPosts.length],
  ];

  const sortedPosts = useMemo(() => {
    const scoped = [...posts];
    const wardCode = ward?.code;
    const districtCode = district?.code;
    const proximity = (post) => {
      const locationParts = (post.location || "")
        .split(",")
        .map((part) => part.trim().toLocaleLowerCase());
      const wardName = ward?.name?.trim().toLocaleLowerCase();
      const districtName = district?.name?.trim().toLocaleLowerCase();
      if ((wardCode && post.wardCode === wardCode)
        || (wardName && locationParts.includes(wardName))) return 0;
      if ((districtCode && post.districtCode === districtCode)
        || (districtName && locationParts.includes(districtName))) return 1;
      return 2;
    };
    scoped.sort((a, b) => {
      const localOrder = proximity(a) - proximity(b);
      if (localOrder) return localOrder;
      if (category === "Top trending") return (b.likes || 0) - (a.likes || 0);
      return new Date(b.date || 0) - new Date(a.date || 0);
    });
    return scoped;
  }, [category, district?.code, district?.name, posts, ward?.code, ward?.name]);

  async function resolveCurrentLocation() {
    const coordinates = await getCoordinates();
    const resolved = await apiRequest("public/boundaries/locate", {
      method: "POST",
      body: JSON.stringify(coordinates),
    });
    return { coordinates, resolved };
  }

  async function locateFeed() {
    setLocatingFeed(true);
    setLocationMessage("");
    try {
      const { resolved } = await resolveCurrentLocation();
      setLocation(resolved);
      if (token && user) signIn(token, {
        ...user,
        location: administrativeLocationFromResponse(resolved) || resolved,
      });
      setLocationMessage(locationLabel(resolved) || "No imported local boundary covers this location yet.");
    } catch (cause) {
      setLocationMessage(cause.message);
    } finally {
      setLocatingFeed(false);
    }
  }

  async function locateIncident() {
    setIncidentBusy(true);
    setIncidentError("");
    setIncidentLocation(null);
    setIncidentArea(null);
    try {
      const { coordinates, resolved } = await resolveCurrentLocation();
      setIncidentLocation(coordinates);
      setIncidentArea(resolved);
    } catch (cause) {
      setIncidentError(cause.message);
    } finally {
      setIncidentBusy(false);
    }
  }

  async function submitCommunityPost(event) {
    event.preventDefault();
    if (!token) {
      setPostError("Sign in to share a community post.");
      return;
    }
    if (!incidentLocation || !incidentArea) {
      setPostError("Access the current location of the incident before posting.");
      return;
    }
    if (!locationPart(incidentArea, "ward")?.name) {
      setPostError("The backend could not match this point to an imported ward. This post needs a verified ward location.");
      return;
    }
    setPosting(true);
    setPostError("");
    setPostMessage("");
    try {
      const form = event.currentTarget;
      const files = Array.from(form.elements.media.files || []);
      if (files.length > 8) throw new Error("Choose no more than 8 photos.");
      if (files.some((file) => file.size > 25 * 1024 * 1024)) {
        throw new Error("Each photo must be 25 MB or smaller.");
      }
      const mediaUrls = await Promise.all(files.map(async (file) => {
        const body = new FormData();
        body.append("file", file);
        const uploaded = await apiRequest("media", {
          method: "POST",
          token,
          body,
        });
        return uploaded.url;
      }));
      const result = await apiRequest("posts", {
        method: "POST",
        token,
        body: JSON.stringify({
          title: form.elements.title.value,
          description: form.elements.description.value,
          category: selectedCategory,
          mediaUrls,
          ...incidentLocation,
        }),
      });
      setPostMessage(result.message || "Your post has been published.");
      setIncidentLocation(null);
      setIncidentArea(null);
      form.reset();
      setRefresh((current) => current + 1);
    } catch (cause) {
      setPostError(cause.message || "Could not publish your post.");
    } finally {
      setPosting(false);
    }
  }

  const placeName = locationPart(location, "municipality")?.name
    || district?.name || ward?.name || "Your community";
  const people = location ? areaPoliticians.sameDistrict : representatives;

  return (
    <main className="min-h-[65vh] bg-[#f8f8f3]">
      <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 lg:px-8">
        <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)_320px]">
          <aside className="grid gap-4 lg:sticky lg:top-36">
            <section className="rounded-xl border border-[#e4e8e0] bg-white p-5">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#788078]">
                <MapPin size={15} /> YOUR AREA
              </p>
              <h1 className="mb-1 mt-0 font-[Manrope] text-lg font-bold text-[#26382d]">
                {ward?.name || "Location not set"}
              </h1>
              <p className="mb-4 mt-0 text-sm text-[#768176]">
                {[district?.name, locationPart(location, "state")?.name].filter(Boolean).join(", ") || "Allow location access to see local information."}
              </p>
              <button
                type="button"
                onClick={locateFeed}
                disabled={locatingFeed}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#264d3a] hover:text-[#183b2c] disabled:opacity-60"
              >
                <LocateFixed size={15} />
                {locatingFeed ? "Finding your area…" : location ? "Change location" : "Set my location"}
              </button>
              {locationMessage && (
                <p className="mb-0 mt-3 text-xs leading-5 text-[#647564]" role="status">{locationMessage}</p>
              )}
              {location && (
                <p className="mb-0 mt-3 border-t border-[#edf0e9] pt-3 text-xs text-[#788078]">
                  Ward code <span className="font-semibold text-[#536951]">{ward?.code || "Not available"}</span>
                </p>
              )}
            </section>

            <section className="rounded-xl border border-[#e4e8e0] bg-white p-5">
              <h2 className="mb-3 mt-0 font-[Manrope] text-base font-bold text-[#2b3c30]">
                {ward?.name ? `${ward.name} stats` : "Ward stats"}
              </h2>
              <table className="w-full border-collapse text-sm" aria-label="Ward statistics">
                <tbody>
                  {wardStats.map(([label, value]) => (
                    <tr key={label} className="border-t border-[#edf0e9] first:border-0">
                      <th scope="row" className="py-2.5 pr-2 text-left font-medium text-[#68756b]">{label}</th>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-[#344439]">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mb-0 mt-2 text-[11px] leading-5 text-[#92998f]">
                Counts are from profiles and posts on this platform.
              </p>
            </section>

            <section className="rounded-xl border border-[#e4e8e0] bg-white p-5">
              <h2 className="mb-1 mt-0 font-[Manrope] text-base font-bold text-[#2b3c30]">
                {district?.name || "District"} overview
              </h2>
              <p className="mb-3 mt-0 text-xs text-[#8a9289]">Registered public information</p>
              <table className="w-full border-collapse text-sm" aria-label="District statistics">
                <tbody>
                  {districtStats.map(([label, value]) => (
                    <tr key={label} className="border-t border-[#edf0e9] first:border-0">
                      <th scope="row" className="py-2.5 pr-2 text-left font-medium text-[#68756b]">{label}</th>
                      <td className="py-2.5 text-right font-semibold tabular-nums text-[#344439]">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {partyCounts.size > 0 && (
                <div className="mt-4 border-t border-[#edf0e9] pt-3">
                  <h3 className="mb-2 mt-0 text-xs font-semibold text-[#68756b]">Party split · profiles</h3>
                  <div className="grid gap-1.5">
                    {[...partyCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([party, count]) => (
                      <div key={party} className="flex justify-between gap-3 text-xs text-[#68756b]">
                        <span className="truncate">{party}</span>
                        <span className="font-semibold tabular-nums text-[#344439]">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </aside>

          <section className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[1.4px] text-[#788478]">YOUR COMMUNITY</p>
                <h2 className="m-0 font-[Manrope] text-2xl font-semibold tracking-[-.7px] text-[#26382d] sm:text-3xl">
                  {placeName}
                </h2>
              </div>
              <Link to="/directory" className="inline-flex items-center gap-1 text-sm font-semibold text-[#264d3a] hover:text-[#183b2c]">
                Browse directory <ChevronRight size={16} />
              </Link>
            </div>

            {error && <p className="mb-4 rounded-lg bg-[#fcf2ef] p-4 text-sm text-[#a04e44]" role="alert">{error}</p>}

            {areaPoliticians.sameWard.length > 0 && (
              <section className="mb-6">
                <div className="mb-3 flex items-end justify-between gap-3">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-[1.2px] text-[#788478]">NEARBY</p>
                    <h3 className="m-0 font-[Manrope] text-lg font-bold text-[#2b3c30]">
                      Representatives in {ward?.name || placeName}
                    </h3>
                  </div>
                  <Link to="/directory" className="shrink-0 text-xs font-semibold text-[#264d3a] hover:underline">Browse all</Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {areaPoliticians.sameWard.slice(0, 3).map((person) => (
                    <article key={person.id} className="flex min-h-[220px] flex-col items-center rounded-xl border border-[#e4e8e0] bg-white p-5 text-center">
                      <span className="relative mb-3 inline-grid">
                        {person.photoUrl ? (
                          <img src={resolveMediaUrl(person.photoUrl)} alt="" className="h-16 w-16 rounded-full object-cover" />
                        ) : (
                          <span className="grid h-16 w-16 place-items-center rounded-full bg-[#e6ede4] font-[Manrope] text-lg font-bold text-[#526b55]">
                            {(person.name || "P").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                          </span>
                        )}
                        <PartyLogoBadge logoUrl={person.partyLogoUrl} partyName={person.party} />
                      </span>
                      <h4 className="mb-1 mt-0 font-[Manrope] text-base font-bold text-[#2d3e32]">{person.name}</h4>
                      <p className="mb-1 mt-0 text-sm text-[#68756b]">{person.title || "Public representative"}</p>
                      <p className="mb-4 mt-0 text-xs text-[#8a9289]">
                        {[person.constituency, person.party].filter(Boolean).join(" · ")}
                      </p>
                      <Link to={`/profile/${person.id}`} className="mt-auto inline-flex w-full items-center justify-center rounded-full bg-[#f0f2ed] px-4 py-2.5 text-sm font-semibold text-[#344439] hover:bg-[#e6ebe3]">
                        View profile
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {user?.role !== "ADMIN" && (
              <section className="mb-6 rounded-xl border border-[#e4e8e0] bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-[#eff3ed] text-[#55715c]"><Users size={19} /></span>
                    <div>
                      <p className="mb-0.5 mt-0 text-xs font-bold uppercase tracking-[1.1px] text-[#788478]">COMMUNITY VOICE</p>
                      <h3 className="m-0 font-[Manrope] text-base font-bold text-[#2b3c30]">Share an update from your area</h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerOpen((open) => !open)}
                    className="rounded-lg bg-[#264d3a] px-4 py-2.5 text-sm font-bold !text-white hover:bg-[#183b2c]"
                  >
                    {composerOpen ? "Close" : "Create a post"}
                  </button>
                </div>
                {composerOpen && (
                  <form onSubmit={submitCommunityPost} className="mt-5 grid gap-4 border-t border-[#edf0e9] pt-5">
                    {!token && (
                      <p className="m-0 text-sm text-[#7a8279]">
                        <Link className="font-bold text-[#264d3a]" to="/login">Sign in</Link> to publish a community post.
                      </p>
                    )}
                    <label className="grid gap-2 text-sm font-semibold text-[#455349]">
                      Category
                      <select
                        value={selectedCategory}
                        onChange={(event) => setSelectedCategory(event.target.value)}
                        className="min-h-12 rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 text-sm outline-none focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
                      >
                        {COMMUNITY_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#455349]">
                      Headline
                      <input name="title" required maxLength={160} className="min-h-12 rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 text-sm outline-none focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10" />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#455349]">
                      What happened?
                      <textarea name="description" rows={4} required maxLength={5000} className="resize-y rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm outline-none focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10" />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#455349]">
                      Add photos (up to 8, 25 MB each)
                      <input name="media" type="file" accept="image/jpeg,image/png,image/webp" multiple required className="rounded-lg border border-dashed border-[#cbd6c9] bg-[#f8faf6] p-3 text-sm" />
                    </label>
                    <div className="rounded-lg border border-[#e3e8e0] bg-[#f8f9f5] p-4">
                      <button
                        type="button"
                        onClick={locateIncident}
                        disabled={incidentBusy || !token}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#cbd8cc] bg-white px-4 py-3 text-sm font-bold text-[#264d3a] hover:bg-[#eff3ed] disabled:opacity-60"
                      >
                        <LocateFixed size={17} />
                        {incidentBusy ? "Accessing location…" : "Access current location of incident"}
                      </button>
                      {incidentArea && (
                        <p className="mb-0 mt-3 flex items-start gap-2 text-sm text-[#526853]" role="status">
                          <MapPin size={16} className="mt-0.5 shrink-0" />
                          {locationLabel(incidentArea) || "Location found; no matching imported ward boundary."}
                        </p>
                      )}
                      {incidentError && <p className="mb-0 mt-3 text-sm text-[#a04e44]" role="alert">{incidentError}</p>}
                    </div>
                    {(postError || postMessage) && (
                      <p className={`m-0 text-sm ${postError ? "text-[#a04e44]" : "text-[#45664d]"}`} role="status">
                        {postError || postMessage}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={posting || !token}
                      className="rounded-lg bg-[#264d3a] px-5 py-3.5 text-sm font-bold !text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60"
                    >
                      {posting ? "Publishing…" : "Publish community post"}
                    </button>
                  </form>
                )}
              </section>
            )}

            <section>
              <div className="mb-3 flex items-end justify-between gap-3 border-b border-[#e4e8e0] pb-3">
                <div>
                  <p className="mb-1 text-xs font-bold uppercase tracking-[1.2px] text-[#788478]">ACTIVITY</p>
                  <h3 className="m-0 font-[Manrope] text-lg font-bold text-[#2b3c30]">{category || "Nearby public work"}</h3>
                </div>
                {locationLabel(location) && (
                  <span className="inline-flex items-center gap-1 text-right text-xs text-[#7b857b]">
                    <MapPin size={14} /> {locationLabel(location)}
                  </span>
                )}
              </div>
              {loading ? (
                <p className="py-8 text-sm text-[#7a8279]">Loading community posts…</p>
              ) : sortedPosts.length ? (
                <div className="divide-y divide-[#e9ece6] rounded-xl border border-[#e4e8e0] bg-white px-4 sm:px-5">
                  {sortedPosts.map((post) => (
                    <article key={post.id} className="flex gap-4 py-4">
                      {post.mediaUrls?.[0] ? (
                        <img src={resolveMediaUrl(post.mediaUrls[0])} alt="" loading="lazy" className="h-[76px] w-[96px] shrink-0 rounded-lg bg-[#eef1ea] object-cover sm:h-[88px] sm:w-[112px]" />
                      ) : (
                        <span className="grid h-[76px] w-[96px] shrink-0 place-items-center rounded-lg bg-[#eff2eb] text-[#66806a] sm:h-[88px] sm:w-[112px]"><Landmark size={26} /></span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-xs font-bold text-[#45664d]">{post.author || "Community member"}</span>
                          <span className="text-xs text-[#969d94]">{post.date ? new Date(post.date).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : ""}</span>
                        </div>
                        <h4 className="mb-1 mt-0 font-[Manrope] text-sm font-bold text-[#334439] sm:text-base">{post.title}</h4>
                        <p className="mb-1 mt-0 line-clamp-2 text-xs leading-5 text-[#768176]">{post.description}</p>
                        <p className="mb-0 mt-1 flex flex-wrap items-center gap-x-1 text-[11px] text-[#8a9289]">
                          <span className="font-semibold text-[#657467]">{post.category}</span>
                          {post.location && <><span>·</span><MapPin size={12} /><span>{post.location}</span></>}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#d8ddd5] bg-white p-7 text-center">
                  <Users className="mx-auto text-[#8b9b8b]" size={27} />
                  <h4 className="mb-1 mt-3 font-[Manrope] text-base font-bold text-[#334439]">No posts in this category yet</h4>
                  <p className="mb-0 text-sm text-[#7b857b]">Be the first to share a community update.</p>
                </div>
              )}
            </section>
          </section>

          <aside className="rounded-xl border border-[#e4e8e0] bg-white p-5 lg:sticky lg:top-36">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="m-0 font-[Manrope] text-base font-bold text-[#2b3c30]">People</h2>
              <Link to="/directory" className="text-xs font-semibold text-[#264d3a] hover:underline">See all</Link>
            </div>
            <p className="mb-2 mt-0 text-xs text-[#8a9289]">
              {district?.name ? `Profiles near ${district.name}` : "Public representative profiles"}
            </p>
            {people.length ? (
              <ul className="m-0 divide-y divide-[#edf0e9] p-0">
                {people.slice(0, 8).map((person) => (
                  <li key={person.id} className="flex items-center gap-3 py-3 first:pt-2">
                    <span className="relative inline-grid h-11 w-11 shrink-0">
                      {person.photoUrl ? (
                        <img src={resolveMediaUrl(person.photoUrl)} alt="" className="h-11 w-11 rounded-full object-cover" />
                      ) : (
                        <span className="grid h-11 w-11 place-items-center rounded-full bg-[#e6ede4] text-xs font-bold text-[#526b55]">
                          {(person.name || "P").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                        </span>
                      )}
                      <PartyLogoBadge logoUrl={person.partyLogoUrl} partyName={person.party} size="small" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link to={`/profile/${person.id}`} className="block truncate text-sm font-semibold text-[#344439] hover:text-[#264d3a]">
                        {person.name}
                      </Link>
                      <p className="mb-0 mt-0.5 truncate text-xs text-[#7b857b]">
                        {[person.title, person.constituency || person.district].filter(Boolean).join(", ")}
                      </p>
                      {person.party && <p className="mb-0 mt-0.5 truncate text-[11px] text-[#90988f]">{person.party}</p>}
                    </div>
                    <Link to={`/profile/${person.id}`} aria-label={`View ${person.name}'s profile`} className="shrink-0 text-[#264d3a]">
                      <ChevronRight size={17} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-0 mt-4 text-sm leading-6 text-[#7b857b]">
                {location ? "No representative profiles are matched to this district yet." : "Set your area to see nearby people."}
              </p>
            )}
            <Link to="/directory" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#264d3a] hover:underline">
              Explore directory <ArrowRight size={15} />
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
