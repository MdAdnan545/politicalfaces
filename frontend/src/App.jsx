import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpenText,
  Check,
  ChevronDown,
  CircleHelp,
  Compass,
  Heart,
  Landmark,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  accuracyDeclaration,
  regions,
  unavailableMessage,
  workCategories,
} from "./data.js";
import { RepresentativeDashboard } from "./pages/RepresentativeDashboard.jsx";
import { LoginPage } from "./authpages/LoginPage.jsx";

import { AdminDashboard } from "./pages/AdminDashboard.jsx";
import { apiRequest, resolveMediaUrl, useAuth } from "./auth.jsx";
import BoundaryMap from "./BoundaryMap.jsx";
import { IndiaMap } from "indiamap";
import { Footer } from "./pages/Footer.jsx";
import { SubscriptionCheckout } from "./pages/SubscriptionCheckout.jsx";
import OnboardingFlow from "./SignInPages/OnboardingFlow.jsx";

const API = import.meta.env.VITE_API_BASE_URL || "";
const avatarColors = ["sage", "sand", "lilac", "blue", "yellow", "rose"];

function IndiaMapWithLabels({ onClick, onHover }) {
  const mapRef = useRef(null);
  useEffect(() => {
    const svg = mapRef.current?.querySelector("svg");
    if (!svg) return undefined;
    const labels = document.createElementNS("http://www.w3.org/2000/svg", "g");
    labels.setAttribute("aria-hidden", "true");
    labels.setAttribute("class", "india-map-labels");

    svg.querySelectorAll("path[id][name]").forEach((path) => {
      const bounds = path.getBBox();
      if (!bounds.width || !bounds.height) return;
      const label = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text",
      );
      label.setAttribute("x", String(bounds.x + bounds.width / 2));
      label.setAttribute("y", String(bounds.y + bounds.height / 2));
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "central");
      label.setAttribute("class", "india-map-label");
      label.textContent = path.getAttribute("name");
      labels.appendChild(label);
    });

    svg.appendChild(labels);
    return () => labels.remove();
  }, []);

  return (
    <div ref={mapRef} className="india-map-container">
      <IndiaMap
        width="100%"
        height="100%"
        zoom={1}
        onClick={onClick}
        onHover={onHover}
      />
    </div>
  );
}

function usePublicData(path) {
  const [result, setResult] = useState({ items: [], loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/public/${path}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok)
          throw new Error(`The directory service returned ${response.status}.`);
        return response.json();
      })
      .then((items) => setResult({ items, loading: false, error: "" }))
      .catch((error) => {
        if (error.name !== "AbortError")
          setResult({
            items: [],
            loading: false,
            error:
              "We could not load this information right now. Please try again in a moment.",
          });
      });
    return () => controller.abort();
  }, [path]);
  return result;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { token, user, signOut } = useAuth();
  return <header className="site-header">
    <div className="header-inner">
      <Link to="/" className="brand" aria-label="The Political Face home">
        <span className="brand-mark"><Landmark size={21} strokeWidth={2.2} /></span>
        <span className="brand-copy">The Political Face<span>PUBLIC SERVICE, MADE VISIBLE</span></span>
      </Link>
      <button className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/directory" onClick={() => setMenuOpen(false)}>Directory</NavLink>
        <NavLink to="/find" onClick={() => setMenuOpen(false)}>Find your public servant</NavLink>
        <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
        {token ? <><Link className="nav-cta" to={user?.role === 'ADMIN' ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)}>Dashboard <ArrowUpRight size={16} /></Link><button className="nav-signout" onClick={signOut}>Sign out</button></> :
          <Link className="nav-cta" to="/login" onClick={() => setMenuOpen(false)}>Sign in <ArrowUpRight size={16} /></Link>}
      </nav>
    </div>
  </header>;
}

function Avatar({ initials, color, size = "normal", photoUrl }) {
  return (
    <span className={`avatar avatar-${color || "sage"} avatar-${size}`}>
      {photoUrl ? (
        <img src={resolveMediaUrl(photoUrl)} alt="" />
      ) : (
        initials || "TP"
      )}
    </span>
  );
}

function getInitials(name = "") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || "")
      .join("")
      .toUpperCase() || "TP"
  );
}

function dateLabel(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function SectionTitle({ eyebrow, title, action, to = "/directory" }) {
  return (
    <div className="section-title">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {action && (
        <Link className="text-link" to={to}>
          {action}
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

function RepresentativeCard({ person, compact = false }) {
  return (
    <Link
      className={`person-card ${compact ? "person-card-compact" : ""}`}
      to={`/profile/${person.id}`}
    >
      <div className="person-card-top">
        <Avatar
          initials={person.initials || getInitials(person.name)}
          color={avatarColors[person.id.length % avatarColors.length]}
          photoUrl={person.photoUrl}
        />
        {person.featured && (
          <span className="featured-label">
            <Sparkles size={12} /> Preview
          </span>
        )}
      </div>
      <h3>{person.name}</h3>
      <p className="person-title">{person.title}</p>
      <p className="person-meta">
        <MapPin size={14} />
        {person.constituency}, {person.state}
      </p>
      <div className="person-card-bottom">
        <span className="party-tag">{person.party}</span>
        <ArrowUpRight size={17} />
      </div>
    </Link>
  );
}

function StatusMessage({
  error,
  loading,
  empty = "Nothing to show here yet.",
}) {
  if (loading)
    return (
      <p className="status-message">
        <span className="loading-dot" /> Loading public information…
      </p>
    );
  if (error) return <p className="status-message error-message">{error}</p>;
  return <p className="status-message">{empty}</p>;
}

function ShareDialog({ post, close }) {
  const link = `${window.location.origin}/profile/${post.representativeId}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      close();
    } catch {
      window.prompt("Copy this link to share:", link);
    }
  };
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        className="share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
      >
        <button className="modal-close" onClick={close} aria-label="Close">
          <X size={20} />
        </button>
        <p className="eyebrow">PASS IT ON</p>
        <h2 id="share-title">Share this update</h2>
        <p>Help more people discover public service in their community.</p>
        <div className="share-options">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${link}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp <ArrowUpRight size={16} />
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(post.title)}`}
            target="_blank"
            rel="noreferrer"
          >
            Telegram <ArrowUpRight size={16} />
          </a>
          <a
            href={`sms:?body=${encodeURIComponent(`${post.title} — ${link}`)}`}
          >
            SMS <ArrowUpRight size={16} />
          </a>
        </div>
        <button className="button button-outline copy-link" onClick={copy}>
          Copy profile link <Share2 size={16} />
        </button>
      </section>
    </div>
  );
}

function PostCard({ post, index = 0 }) {
  const { token, user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(post.likes || 0);
  const [commenting, setCommenting] = useState(false);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([]);
  const [sharing, setSharing] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const canInteract = token && user?.role === "REPRESENTATIVE";

  useEffect(() => {
    if (!canInteract) return;
    apiRequest(`representative/posts/${post.id}/like`, { token })
      .then((result) => {
        setLiked(result.liked);
        setLikes(result.likes);
      })
      .catch(() => {});
  }, [canInteract, post.id, token]);

  async function toggleLike() {
    setActionMessage("");
    if (!canInteract) {
      setActionMessage(
        "Liking and commenting are available to representative accounts.",
      );
      return;
    }
    try {
      const result = await apiRequest(`representative/posts/${post.id}/like`, {
        token,
        method: liked ? "DELETE" : "POST",
      });
      setLiked(result.liked);
      setLikes(result.likes);
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  async function toggleComments() {
    const opening = !commenting;
    setCommenting(opening);
    setActionMessage("");
    if (!opening) return;
    try {
      setComments(await apiRequest(`public/posts/${post.id}/comments`));
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    if (!canInteract) {
      setActionMessage(
        "Sign in with a representative account to comment.",
      );
      return;
    }
    try {
      const result = await apiRequest(
        `representative/posts/${post.id}/comments`,
        { token, method: "POST", body: JSON.stringify({ body: comment }) },
      );
      setComment("");
      setActionMessage(result.message);
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  return (
    <article className="post-card">
      <div className={`post-art post-art-${index % 4}`}>
        <div className="post-art-lines" />
        <span className="post-category">{post.category}</span>
        {post.mediaUrls?.[0] ? (
          post.mediaUrls[0].match(/\.(mp4|webm)(?:$|\?)/i) ? (
            <video
              className="post-media"
              src={resolveMediaUrl(post.mediaUrls[0])}
              controls
              preload="metadata"
            />
          ) : (
            <img
              className="post-media"
              src={resolveMediaUrl(post.mediaUrls[0])}
              alt=""
              loading="lazy"
            />
          )
        ) : (
          <span className="post-art-illustration">
            {index % 2 === 0 ? (
              <Landmark size={42} strokeWidth={1.2} />
            ) : (
              <BookOpenText size={42} strokeWidth={1.2} />
            )}
          </span>
        )}
        <span className="post-art-caption">{post.location}</span>
      </div>
      <div className="post-content">
        <div className="post-author">
          <Avatar
            initials={post.initials || getInitials(post.author)}
            color={avatarColors[post.author.length % avatarColors.length]}
            size="small"
          />
          <div>
            <strong>{post.author}</strong>
            <span>
              {dateLabel(post.date)} · {post.state}
            </span>
          </div>
        </div>
        <h3>{post.title}</h3>
        <p>{post.description}</p>
        <div className="post-actions">
          <button
            className={liked ? "post-action liked" : "post-action"}
            onClick={toggleLike}
            aria-label={liked ? "Unlike post" : "Like post"}
          >
            <Heart size={17} fill={liked ? "currentColor" : "none"} />
            {likes}
          </button>
          <button
            className="post-action"
            onClick={toggleComments}
            aria-label="View comments"
          >
            <MessageCircle size={17} />
            {post.comments}
          </button>
          <button
            className="post-action share-action"
            onClick={() => setSharing(true)}
          >
            <Share2 size={16} /> Share
          </button>
        </div>
        {actionMessage && (
          <p className="post-action-message">
            {actionMessage} {!canInteract && <Link to="/login">Sign in</Link>}
          </p>
        )}
        {commenting && (
          <div className="comment-box">
            {comments.map((item) => (
              <p className="new-comment" key={item.id}>
                <strong>{item.author}</strong> {item.body}
              </p>
            ))}
            {canInteract ? (
              <form onSubmit={submitComment}>
                <div>
                  <input
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Add a thoughtful comment…"
                    aria-label="Write a comment"
                    required
                    maxLength={1200}
                  />
                  <button type="submit" aria-label="Submit comment">
                    <ArrowRight size={17} />
                  </button>
                </div>
                <small>
                  Comments publish immediately.
                </small>
              </form>
            ) : (
              <small>
                Comments are available to representative accounts.
              </small>
            )}
          </div>
        )}
      </div>
      {sharing && <ShareDialog post={post} close={() => setSharing(false)} />}
    </article>
  );
}

function HomePage() {
  const representatives = usePublicData("representatives");
  const posts = usePublicData("posts");
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const featured = representatives.items.slice(0, 3);
  const goToSearch = (event) => {
    event.preventDefault();
    navigate(
      `/directory${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`,
    );
  };
  return (
    <main>
      {/* <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="kicker-line" /> A clearer view of public service
            </div>
            <h1>
              Meet the peoples
              <br />
              behind <span>public service.</span>
            </h1>
            <p>
              Discover your representatives, follow the work happening in your
              community, and find the public servants who serve you.
            </p>


            <form className="hero-search" onSubmit={goToSearch}>
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search a name, place or public office"
                aria-label="Search a name, place or public office"
              />
              <button type="submit" aria-label="Search">
                <ArrowRight size={19} />
              </button>
            </form>
            <div className="hero-links">
              <Link to="/directory">
                Explore the directory <ArrowUpRight size={15} />
              </Link>
              <span>Open to everyone · No account needed</span>
            </div>


          </div>
          <div className="hero-visual">
            <div className="hero-visual-top">
              <span>
                <span className="live-dot" /> INDIA, IN FOCUS
              </span>
              <span>01 — 36</span>
            </div>
            <div className="india-art" aria-label="Illustration of India's map">
              <svg
                viewBox="0 0 310 350"
                role="img"
                aria-labelledby="india-map-title"
              >
                <title id="india-map-title">
                  Illustration of India with public service locations
                </title>
                <defs>
                  <linearGradient id="landGradient" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#dfe9dc" />
                    <stop offset="100%" stopColor="#c5d6c6" />
                  </linearGradient>
                </defs>
                <path
                  className="india-silhouette"
                  d="M75 26 113 37 135 28 158 45 183 39 202 58 230 56 246 77 236 96 256 115 241 140 252 158 230 179 221 202 204 222 196 248 180 266 168 292 153 319 140 295 130 271 112 248 105 225 83 208 75 185 54 170 63 148 45 129 60 111 53 89 66 74 59 51Z"
                  fill="url(#landGradient)"
                />
                <path
                  className="india-border"
                  d="M75 26 113 37 135 28 158 45 183 39 202 58 230 56 246 77 236 96 256 115 241 140 252 158 230 179 221 202 204 222 196 248 180 266 168 292 153 319 140 295 130 271 112 248 105 225 83 208 75 185 54 170 63 148 45 129 60 111 53 89 66 74 59 51Z"
                />
                <path
                  className="coastline"
                  d="M93 60 119 74 140 64 160 80 188 73 210 88M76 104 102 118 130 108 153 126 183 116 214 129M68 148 101 160 126 148 155 167 192 155 229 166M83 190 111 181 140 199 167 185 208 198M111 228 136 216 160 237 188 224M130 265 153 250 177 267"
                />
                <circle className="map-pulse" cx="156" cy="155" r="13" />
                <circle className="map-point" cx="156" cy="155" r="4" />
                <circle
                  className="map-point point-secondary"
                  cx="112"
                  cy="210"
                  r="4"
                />
                <circle
                  className="map-point point-secondary"
                  cx="198"
                  cy="112"
                  r="4"
                />
                <circle
                  className="map-point point-secondary"
                  cx="177"
                  cy="244"
                  r="4"
                />
              </svg>
              <span className="map-label label-west">MAHARASHTRA</span>
              <span className="map-label label-north">DELHI</span>
              <span className="map-label label-south">KERALA</span>
              <div className="map-caption">
                <span className="caption-dot" /> Your community, in view
              </div>
            </div>
            <div className="hero-visual-bottom">
              <span>36 STATES & UNION TERRITORIES</span>
              <span>
                EXPLORE THE MAP <ArrowDown size={13} />
              </span>
            </div>
          </div>
          <div className="hero-index">
            THE PEOPLE'S DIRECTORY <span>EST. 2025</span>
          </div>
        </div>
      </section> */}



      <section className=" flex justify-between flex-col">
        <div className="stats-strip">
          <div >
          <strong>36</strong>
          <span>States & union territories</span>
        </div>
        <i />
        <div>
          <strong>Every level</strong>
          <span>From Parliament to your ward</span>
        </div>
        <i />
        <div>
          <strong>Public first</strong>
          <span>Open access, no sign-in</span>
        </div>
        <i />
        <div className="stats-note">
          <ShieldCheck size={19} />
          <span>
            Illustrative records only.
            <br />
            No official information is verified.
          </span>
        </div>

        </div>

        
        <div className="flex justify-around flex-row">
          <form className="hero-search" onSubmit={goToSearch}>
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search a name, place or public office"
                aria-label="Search a name, place or public office"
              />
              <button type="submit" aria-label="Search">
                <ArrowRight size={19} />
              </button>
            </form>

            <div className="hero-links">
              <Link to="/directory">
                Explore the directory <ArrowUpRight size={15} />
              </Link>
              <span>Open to everyone · No account needed</span>
            </div>

        </div>
        

      </section>

      <section className="content-section featured-section">
        <SectionTitle
          eyebrow="A place to start"
          title="People serving communities"
          action="View all representatives"
        />
        {representatives.loading || representatives.error ? (
          <StatusMessage
            loading={representatives.loading}
            error={representatives.error}
          />
        ) : (
          <div className="people-grid">
            {featured.map((person) => (
              <RepresentativeCard key={person.id} person={person} />
            ))}
          </div>
        )}
      </section>

      <section className="find-band">
        <div className="find-band-graphic">
          <Compass size={48} strokeWidth={1.2} />
          <span className="compass-orbit orbit-one" />
          <span className="compass-orbit orbit-two" />
        </div>
        <div>
          <p className="eyebrow">YOUR AREA, YOUR REPRESENTATIVES</p>
          <h2>Start with where you live.</h2>
          <p>
            Move from state to district and local area to discover the people
            serving your community.
          </p>
        </div>
        <Link to="/find" className="button button-light">
          Find your public servant <ArrowRight size={17} />
        </Link>
      </section>

      <section className="content-section updates-section">
        <SectionTitle
          eyebrow="From the ground up"
          title="Public service, in action"
          action="More community updates"
          to="/directory#updates"
        />
        {posts.loading || posts.error ? (
          <StatusMessage loading={posts.loading} error={posts.error} />
        ) : posts.items.length ? (
          <div className="posts-grid">
            {posts.items.slice(0, 3).map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </div>
        ) : (
          <p className="status-message">No community updates yet.</p>
        )}
      </section>

      <section className="join-strip" id="about">
        <div className="join-icon">
          <Users size={25} />
        </div>
        <div>
          <p className="eyebrow">FOR PUBLIC REPRESENTATIVES</p>
          <h2>Make your public work easier to find.</h2>
          <p>
            Create a free account to browse public profiles. Subscribe when
            you’re ready to publish your representative profile.
          </p>
        </div>
        <Link className="button button-dark" to="/register">
          Create a free account <ArrowRight size={16} />
        </Link>
      </section>
      <section className="disclaimer-band">
        <CircleHelp size={17} />
        <p>
          Profiles and updates are provided by their respective contributors.
          Information is shown as submitted and remains the responsibility of
          the individual.
        </p>
      </section>
    </main>
  );
}

function DirectoryPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [state, setState] = useState(params.get("state") || "");
  const [office, setOffice] = useState("");
  const { items, loading, error } = usePublicData("representatives");
  const posts = usePublicData("posts");
  const filtered = useMemo(
    () =>
      items.filter(
        (person) =>
          (!state || person.state === state) &&
          (!office ||
            person.title.toLowerCase().includes(office.toLowerCase())) &&
          (!query ||
            `${person.name} ${person.title} ${person.party} ${person.state} ${person.district} ${person.constituency}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [items, state, office, query],
  );
  const updateState = (value) => {
    setState(value);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      value ? next.set("state", value) : next.delete("state");
      return next;
    });
  };
  return (
    <main className="page-shell">
      <div className="page-heading">
        <p className="eyebrow">
          <span className="kicker-line" /> THE PUBLIC DIRECTORY
        </p>
        <h1>
          Find the people
          <br />
          who <span>serve you.</span>
        </h1>
        <p>
          Explore public representatives and officials across India's states,
          districts and communities.
        </p>
      </div>
      <div className="directory-toolbar">
        <label className="filter-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, office, constituency…"
            aria-label="Search directory"
          />
        </label>
        <label className="select-wrap">
          <MapPin size={16} />
          <select
            value={state}
            onChange={(event) => updateState(event.target.value)}
            aria-label="Filter by state"
          >
            <option value="">All states & UTs</option>
            {regions.map((region) => (
              <option value={region.name} key={region.name}>
                {region.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <label className="select-wrap">
          <Landmark size={16} />
          <select
            value={office}
            onChange={(event) => setOffice(event.target.value)}
            aria-label="Filter by office"
          >
            <option value="">Every public office</option>
            <option>Member</option>
            <option>Municipal</option>
            <option>Ward</option>
            <option>Officer</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <div className="results-caption">
        <span>
          {loading
            ? "Loading directory…"
            : `${filtered.length} public profiles`}
        </span>
        <span>
          Public profiles submitted by representatives{" "}
          <ShieldCheck size={14} />
        </span>
      </div>
      {loading || error ? (
        <StatusMessage loading={loading} error={error} />
      ) : filtered.length ? (
        <div className="people-grid directory-grid">
          {filtered.map((person) => (
            <RepresentativeCard key={person.id} person={person} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={30} />
          <h3>No matching profiles yet</h3>
          <p>Try a different search or explore another state or territory.</p>
          <button
            className="button button-outline"
            onClick={() => {
              setQuery("");
              setOffice("");
              updateState("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <div className="directory-note">
        <ShieldCheck size={18} />
        <span>
          Political profiles appear in the public directory after they are submitted.
        </span>
      </div>
      <section className="content-section directory-updates" id="updates">
        <SectionTitle
          eyebrow="Latest activity"
          title="Work happening in communities"
          action="Back to home"
          to="/"
        />
        {posts.loading || posts.error ? (
          <StatusMessage loading={posts.loading} error={posts.error} />
        ) : posts.items.length ? (
          <div className="posts-grid">
            {posts.items.slice(0, 3).map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </div>
        ) : (
          <p className="status-message">No community updates yet.</p>
        )}
      </section>
    </main>
  );
}

function FindPage() {
  const navigate = useNavigate();
  const { name: routeStateName } = useParams();
  const [selectedState, setSelectedState] = useState("");
  const [selectedStateCode, setSelectedStateCode] = useState("");
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [stateBoundaries, setStateBoundaries] = useState({
    type: "FeatureCollection",
    features: [],
  });
  const [childBoundaries, setChildBoundaries] = useState({
    type: "FeatureCollection",
    features: [],
  });
  const [boundaryError, setBoundaryError] = useState("");
  const [popup, setPopup] = useState(false);
  const representatives = usePublicData("representatives");
  useEffect(() => {
    if (!routeStateName) return;
    const region = regions.find(
      (item) => item.name.toLowerCase() === routeStateName.toLowerCase(),
    );
    if (!region) return;
    const boundaryCode = stateBoundaries.features.find(
      (feature) => feature.properties.name === region.name,
    )?.properties.code;
    if (selectedState !== region.name || (!selectedStateCode && boundaryCode)) {
      chooseRegion({ ...region, code: boundaryCode });
    }
  }, [routeStateName, selectedState, selectedStateCode, stateBoundaries]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/public/boundaries?level=STATE`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Boundary data is unavailable.");
        return response.json();
      })
      .then(setStateBoundaries)
      .catch((error) => {
        if (error.name !== "AbortError")
          setBoundaryError(
            "Administrative boundary data has not been imported yet.",
          );
      });
    return () => controller.abort();
  }, []);
  const parentCode =
    selectedAreas[selectedAreas.length - 1]?.code || selectedStateCode;
  useEffect(() => {
    if (!selectedStateCode) {
      setChildBoundaries({ type: "FeatureCollection", features: [] });
      return undefined;
    }
    const controller = new AbortController();
    fetch(
      `${API}/api/public/boundaries?parentCode=${encodeURIComponent(parentCode)}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (!response.ok) throw new Error("Boundary data is unavailable.");
        return response.json();
      })
      .then(setChildBoundaries)
      .catch((error) => {
        if (error.name !== "AbortError")
          setBoundaryError(
            "Boundary data has not been imported for this area yet.",
          );
      });
    return () => controller.abort();
  }, [parentCode, selectedStateCode]);
  const stateMembers = representatives.items.filter(
    (person) => person.state === selectedState,
  );
  const currentFeatures = selectedState
    ? childBoundaries.features
    : stateBoundaries.features;
  const mapData = selectedState ? childBoundaries : stateBoundaries;
  const lastArea = selectedAreas[selectedAreas.length - 1];
  const selectedAreaNames = selectedAreas.map((area) =>
    area.name.toLowerCase(),
  );
  const districtMembers = stateMembers.filter((person) => {
    const personAreas = [
      person.district,
      person.constituency,
      person.municipality,
      person.ward,
    ]
      .filter(Boolean)
      .map((value) => value.toLowerCase());
    return selectedAreaNames.every((areaName) =>
      personAreas.includes(areaName),
    );
  });
  function chooseRegion(region) {
    setSelectedState(region.name);
    setSelectedStateCode(
      region.code ||
        stateBoundaries.features.find(
          (feature) => feature.properties.name === region.name,
        )?.properties.code ||
        "",
    );
    setSelectedAreas([]);
  }
  function clearRegion() {
    setSelectedState("");
    setSelectedStateCode("");
    setSelectedAreas([]);
    if (routeStateName) navigate("/find");
  }
  function chooseArea(area) {
    setSelectedAreas((current) => [...current, area]);
  }
  function goToArea(index) {
    setSelectedAreas((current) => current.slice(0, index));
  }
  const childrenLevel = currentFeatures[0]?.properties.level || "";
  if (
    routeStateName &&
    !regions.some(
      (region) => region.name.toLowerCase() === routeStateName.toLowerCase(),
    )
  )
    return <NotFound />;
  return (
    <main className="page-shell find-page">
      <div className="page-heading find-heading">
        <p className="eyebrow">
          <span className="kicker-line" /> INDIA, FROM LOCAL TO NATIONAL
        </p>
        <h1>
          Find your public
          <br />
          <span>servant here.</span>
        </h1>
        <p>
          Choose your state, then explore districts and the people serving your
          area.
        </p>
      </div>
      <div className="find-layout">
        <div className="region-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">
                STEP{" "}
                {selectedState
                  ? String(selectedAreas.length + 2).padStart(2, "0")
                  : "01"}
              </p>
              <h2>
                {lastArea?.name || selectedState || "Choose a state or UT"}
              </h2>
            </div>
            {selectedState && (
              <button className="subtle-button" onClick={clearRegion}>
                <ArrowLeft size={15} /> All regions
              </button>
            )}
          </div>
          {!selectedState ? (
            <>
              <p className="panel-subtitle">
                Select a region to begin exploring its public directory.
              </p>
              <div className="region-count">
                <span>STATES</span>
                <strong>28</strong>
                <span>UNION TERRITORIES</span>
                <strong>8</strong>
              </div>
              <div className="region-list">
                {regions.map((region) => (
                  <button
                    key={region.name}
                    className="region-option"
                    onClick={() => chooseRegion(region)}
                  >
                    <span className="region-dot" />
                    <span>{region.name}</span>
                    <small>{region.type === "State" ? "STATE" : "UT"}</small>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="breadcrumb-row">
                <button onClick={clearRegion}>India</button>
                <span>/</span>
                <button onClick={() => setSelectedAreas([])}>
                  {selectedState}
                </button>
                {selectedAreas.map((area, index) => (
                  <span className="breadcrumb-entry" key={area.code}>
                    <span>/</span>
                    {index < selectedAreas.length - 1 ? (
                      <button onClick={() => goToArea(index + 1)}>
                        {area.name}
                      </button>
                    ) : (
                      <strong>{area.name}</strong>
                    )}
                  </span>
                ))}
              </div>
              {currentFeatures.length > 0 && (
                <>
                  <p className="panel-subtitle">
                    Choose a {childrenLevel.toLowerCase()} to continue
                    exploring.
                  </p>
                  <div className="district-grid">
                    {currentFeatures.map((feature) => (
                      <button
                        className="district-option"
                        key={feature.properties.code}
                        onClick={() => chooseArea(feature.properties)}
                      >
                        <MapPin size={16} />
                        <span>{feature.properties.name}</span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {currentFeatures.length === 0 && (
                <div className="empty-district">
                  <MapPin size={23} />
                  <strong>
                    {boundaryError
                      ? "Boundary data unavailable"
                      : "No child boundaries imported"}
                  </strong>
                  <span>
                    {boundaryError ||
                      `Import licensed GeoJSON boundaries for ${lastArea?.name || selectedState} to browse the next administrative level.`}
                  </span>
                </div>
              )}
              <div className="map-results">
                <div className="map-results-heading">
                  <p className="eyebrow">PUBLIC SERVANTS IN THIS AREA</p>
                  <span>{lastArea?.name || selectedState}</span>
                </div>
                {representatives.loading || representatives.error ? (
                  <StatusMessage
                    loading={representatives.loading}
                    error={representatives.error}
                  />
                ) : districtMembers.length ? (
                  districtMembers.map((person) => (
                    <Link
                      className="map-person"
                      to={`/profile/${person.id}`}
                      key={person.id}
                    >
                      <Avatar
                        initials={person.initials || getInitials(person.name)}
                        color={
                          avatarColors[person.id.length % avatarColors.length]
                        }
                        size="small"
                        photoUrl={person.photoUrl}
                      />
                      <span>
                        <strong>{person.name}</strong>
                        <small>
                          {person.title} ·{" "}
                          {person.constituency ||
                            person.ward ||
                            person.district}
                        </small>
                      </span>
                      <ArrowUpRight size={17} />
                    </Link>
                  ))
                ) : (
                  <div className="map-unavailable">
                    <span className="unavailable-icon">
                      <Landmark size={19} />
                    </span>
                    <span>
                      <strong>No published representatives in this area</strong>
                      <small>
                        Listings appear after representatives submit a profile.
                      </small>
                    </span>
                  </div>
                )}
                <button
                  className="unlisted-link"
                  onClick={() => setPopup(true)}
                >
                  Looking for someone not listed? <CircleHelp size={15} />
                </button>
              </div>
            </>
          )}
        </div>
        <div className="region-visual">
          <div className="visual-topline">
            <span>
              <span className="live-dot" /> INDIA REGION GUIDE
            </span>
            <span>36 REGIONS</span>
          </div>
          <div className="region-illustration">
            {selectedState ? (
              <BoundaryMap
                data={mapData}
                level={childrenLevel || "DISTRICT"}
                onSelect={chooseArea}
              />
            ) : (
              <IndiaMapWithLabels
                onClick={(state) => {
                  chooseRegion(state);
                  navigate(`/state/${encodeURIComponent(state.name)}`);
                }}
                onHover={(state) => console.log("Hovered:", state.name)}
              />
            )}
          </div>
          <div className="visual-legend">
            <span>
              <i />{" "}
              {selectedState
                ? "Sourced administrative boundaries"
                : "Click a state or UT to explore"}
            </span>
            <span>
              {selectedState
                ? "Map tiles © OpenStreetMap contributors"
                : "Interactive India map"}
            </span>
          </div>
          <div className="map-quote">
            <span>“</span>
            <p>
              Good representation begins
              <br />
              with knowing who serves you.
            </p>
            <small>A directory for every community</small>
          </div>
        </div>
      </div>
      <div className="map-disclaimer">
        <ShieldCheck size={17} />
        <span>
          Boundary outlines appear only after an administrator imports a
          licensed GeoJSON source. These maps do not independently certify
          official jurisdiction or election information.
        </span>
      </div>
      {popup && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setPopup(false)
          }
        >
          <section
            className="share-modal unavailable-modal"
            role="dialog"
            aria-modal="true"
          >
            <button
              className="modal-close"
              onClick={() => setPopup(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <span className="unavailable-icon">
              <Landmark size={21} />
            </span>
            <h2>Not on the directory yet</h2>
            <p>{unavailableMessage}</p>
            <button
              className="button button-dark"
              onClick={() => setPopup(false)}
            >
              Got it <Check size={16} />
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

function ProfilePage() {
  const { id } = useParams();
  const { items, loading, error } = usePublicData("representatives");
  const person = items.find((entry) => entry.id === id);
  const posts = usePublicData("posts");
  const personPosts = posts.items.filter(
    (post) => post.representativeId === id,
  );
  if (loading)
    return (
      <main className="page-shell">
        <StatusMessage loading />
      </main>
    );
  if (error)
    return (
      <main className="page-shell">
        <StatusMessage error={error} />
      </main>
    );
  if (!person)
    return (
      <main className="page-shell profile-missing">
        <Landmark size={32} />
        <h1>Profile not found</h1>
        <p>This profile may not have been published yet.</p>
        <Link className="button button-dark" to="/directory">
          Browse directory <ArrowRight size={16} />
        </Link>
      </main>
    );
  const complaintsRaised = person.complaintsRaised ?? 0;
  const complaintsAddressed = person.complaintsAddressed ?? 0;
  const addressedPercent = complaintsRaised
    ? Math.min(100, Math.round((complaintsAddressed / complaintsRaised) * 100))
    : 0;
  return (
    <main className="profile-page">
      <div className="profile-cover">
        <div className="profile-cover-lines" />
        <Link to="/directory" className="back-link">
          <ArrowLeft size={16} /> Back to directory
        </Link>
        <span className="cover-wordmark">
          PUBLIC SERVICE
          <br />
          IN FOCUS
        </span>
      </div>
      <section className="profile-main">
        <div className="profile-overview">
          <Avatar
            initials={person.initials || getInitials(person.name)}
            color={avatarColors[person.id.length % avatarColors.length]}
            size="large"
            photoUrl={person.photoUrl}
          />
          <div className="profile-title-group">
            <div className="profile-badges">
              <span className="serving-pill">{person.status}</span>
            </div>
            <h1>{person.name}</h1>
            <p>
              {person.title} <span>·</span> {person.party}
            </p>
            <div className="profile-location">
              <MapPin size={15} /> {person.constituency}, {person.district},{" "}
              {person.state}
            </div>
          </div>
        </div>
        <div className="profile-columns">
          <div className="profile-about">
            <section className="profile-impact" aria-label="Public service snapshot">
              <div className="profile-impact-heading">
                <div>
                  <p className="eyebrow">PUBLIC SERVICE SNAPSHOT</p>
                  <small>Figures and recognitions are self-reported.</small>
                </div>
                <ShieldCheck size={18} />
              </div>
              <div className="profile-impact-stats">
                <div>
                  <strong>{person.citizenPoints ?? 0}</strong>
                  <span>Service points</span>
                </div>
                <div>
                  <strong>{person.complaintsRaised ?? 0}</strong>
                  <span>Concerns raised</span>
                </div>
                <div>
                  <strong>{person.complaintsAddressed ?? 0}</strong>
                  <span>Concerns addressed</span>
                </div>
              </div>
              <div className="profile-impact-rate">
                <span>Addressed</span>
                <strong>{addressedPercent}%</strong>
                <div
                  className="profile-impact-track"
                  role="img"
                  aria-label={`${addressedPercent}% of reported concerns addressed`}
                >
                  <span style={{ width: `${addressedPercent}%` }} />
                </div>
              </div>
            </section>
            {person.badges?.length > 0 && (
              <section className="profile-detail profile-achievements">
                <p className="eyebrow">ACHIEVEMENTS & BADGES</p>
                <div className="profile-achievement-grid">
                  {person.badges.map((badge) => (
                    <div className="profile-achievement" key={badge}>
                      <span>
                        <Award size={18} />
                      </span>
                      <strong>{badge}</strong>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <p className="eyebrow">ABOUT</p>
            <p className="profile-bio">{person.bio}</p>
            <div className="profile-detail">
              <p className="eyebrow">PREVIOUS EXPERIENCE</p>
              {person.previousRoles.map((role) => (
                <span className="detail-chip" key={role}>
                  {role}
                </span>
              ))}
            </div>
            <div className="profile-detail">
              <p className="eyebrow">EDUCATION & BACKGROUND</p>
              {person.education.map((item) => (
                <span className="detail-chip" key={item}>
                  {item}
                </span>
              ))}
            </div>
            <div className="profile-declaration">
              <ShieldCheck size={19} />
              <p>“{accuracyDeclaration}”</p>
            </div>
          </div>
          <aside className="profile-aside">
            <div className="profile-aside-card">
              <span className="aside-icon">
                <MapPin size={19} />
              </span>
              <p className="eyebrow">SERVING</p>
              <strong>{person.constituency}</strong>
              <span>
                {person.district}, {person.state}
              </span>
              <div className="aside-divider" />
              <span className="updated-note">
                Profile updated {dateLabel(person.updatedAt)}
              </span>
            </div>
          </aside>
        </div>
        <div className="profile-footer-disclaimer">
          <ShieldCheck size={18} />
          <p>
            Submitted information and media remain the responsibility of the
            representative. “{accuracyDeclaration}”
          </p>
        </div>
      </section>
      <section className="profile-posts content-section">
        <SectionTitle
          eyebrow="ON THE GROUND"
          title="Public work and community updates"
          action="Explore all profiles"
        />
        <div className="profile-category-list" aria-label="Public work categories">
          {workCategories.map((category) => (
            <span key={category}>{category}</span>
          ))}
        </div>
        <div className="posts-grid">
          {personPosts.length ? (
            personPosts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))
          ) : (
            <p className="status-message">
              No public updates have been shared yet.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

function NotFound() {
  return (
    <main className="profile-missing">
      <h1>Page not found</h1>
      <Link to="/" className="button button-dark">
        Return home <ArrowRight size={16} />
      </Link>
    </main>
  );
}

<Footer />;
export default function App() {
  const isRegistrationPage = useLocation().pathname === "/register";
  return (
    <>
      {!isRegistrationPage && <Header />}
      {!isRegistrationPage && (
        <div className="preview-banner">
          <ShieldCheck size={13} /> Paid representatives can publish and update
          their public profiles.
        </div>
      )}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/directory" element={<DirectoryPage />} />
        <Route path="/find" element={<FindPage />} />
        <Route path="/state/:name" element={<FindPage />} />
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<OnboardingFlow />} />
        <Route path="/dashboard" element={<RepresentativeDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/subscription-checkout" element={<SubscriptionCheckout/>}></Route>
      </Routes>
      {!isRegistrationPage && <Footer />}
    </>
  );
}
