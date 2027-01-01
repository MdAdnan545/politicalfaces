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
import CommunityHome from "./pages/CommunityHome.jsx";
import OnboardingFlow from "./SignInPages/OnboardingFlow.jsx";
import PartyLogoBadge from "./components/PartyLogoBadge.jsx";

const API = import.meta.env.VITE_API_BASE_URL || "";
const avatarColors = ["sage", "sand", "lilac", "blue", "yellow", "rose"];
const postCategories = [
  "Top trending",
  "Upcoming campaigns",
  "Elections",
  "Latest news",
  "Political events",
];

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
  return <header className="sticky top-0 z-20 h-[88px] border-b border-[#e8e9e3] bg-[#f8f8f3]/95 backdrop-blur-2xl max-[680px]:h-[72px]">
    <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-12 max-[900px]:px-6 max-[680px]:px-[17px]">
      <Link to="/" className="flex shrink-0 items-center gap-[11px]" aria-label="The Political Face home">
        <span className="grid h-[42px] w-[42px] place-items-center rounded-[11px] bg-forest text-white max-[680px]:h-[38px] max-[680px]:w-[38px]"><Landmark size={21} strokeWidth={2.2} /></span>
        <span className="font-[Manrope] text-base font-extrabold lowercase leading-[1.15] tracking-[-.45px] max-[680px]:text-sm">The Political Face<span className="mt-1 block font-sans text-[10px] font-bold uppercase tracking-[1.15px] text-[#879087] max-[680px]:text-[9px]">PUBLIC SERVICE, MADE VISIBLE</span></span>
      </Link>
      <button className="hidden place-items-center border-0 bg-transparent p-2 text-[#43594a] max-[680px]:grid" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={`${menuOpen ? "flex" : "flex"} items-center gap-9 text-sm font-semibold text-[#70796f] [&_a:hover]:text-[#264d3a] [&_a.active]:text-[#264d3a] max-[900px]:gap-5 max-[900px]:text-[13px] max-[680px]:absolute max-[680px]:left-0 max-[680px]:right-0 max-[680px]:top-[71px] max-[680px]:flex-col max-[680px]:items-stretch max-[680px]:gap-0 max-[680px]:border-b max-[680px]:border-[#e4e6df] max-[680px]:bg-[#fbfcf8] max-[680px]:px-5 max-[680px]:pt-4 max-[680px]:pb-[19px] max-[680px]:shadow-[0_10px_20px_#18261b16] ${menuOpen ? "max-[680px]:flex" : "max-[680px]:hidden"}`} aria-label="Main navigation">
        <NavLink className="max-[680px]:border-b max-[680px]:border-[#eef0ea] max-[680px]:px-1 max-[680px]:py-[13px]" to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink className="max-[680px]:border-b max-[680px]:border-[#eef0ea] max-[680px]:px-1 max-[680px]:py-[13px]" to="/directory" onClick={() => setMenuOpen(false)}>Directory</NavLink>
        <NavLink className="max-[680px]:border-b max-[680px]:border-[#eef0ea] max-[680px]:px-1 max-[680px]:py-[13px]" to="/find" onClick={() => setMenuOpen(false)}>Find your public servant</NavLink>
        <a className="max-[680px]:border-b max-[680px]:border-[#eef0ea] max-[680px]:px-1 max-[680px]:py-[13px]" href="#about" onClick={() => setMenuOpen(false)}>About</a>
        {token ? <><Link className="ml-[7px] inline-flex items-center gap-[9px] rounded-[7px] bg-forest px-[18px] py-[14px] text-white hover:bg-forest-dark hover:text-white max-[680px]:mx-0 max-[680px]:mt-3 max-[680px]:justify-center" to={user?.role === 'ADMIN' ? '/admin' : '/dashboard'} onClick={() => setMenuOpen(false)}>Dashboard <ArrowUpRight size={16} /></Link><button className="cursor-pointer border-0 bg-transparent px-2 py-3 text-left text-sm font-semibold text-[#738071] hover:text-[#a04e44] max-[680px]:px-1" onClick={signOut}>Sign out</button></> :
          <Link className="ml-[7px] inline-flex items-center gap-[9px] rounded-[7px] bg-forest px-[18px] py-[14px] text-white hover:bg-forest-dark hover:text-white max-[680px]:mx-0 max-[680px]:mt-3 max-[680px]:justify-center" to="/login" onClick={() => setMenuOpen(false)}>Sign in <ArrowUpRight size={16} /></Link>}
      </nav>
    </div>
  </header>;
}

function PostCategoryBar() {
  const [params] = useSearchParams();
  const selected = params.get("category") || "";
  return (
    <nav
      className="sticky top-[88px] z-10 border-b border-[#e4e6df] bg-white max-[680px]:top-[72px]"
      aria-label="Post categories"
    >
      <div className="mx-auto flex max-w-[1320px] gap-2 overflow-x-auto px-5 py-3 sm:px-8 lg:px-10">
        {postCategories.map((category) => (
          <Link
            key={category}
            to={selected === category ? "/" : `/?category=${encodeURIComponent(category)}`}
            aria-current={selected === category ? "page" : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              selected === category
                ? "border-[#264d3a] bg-[#264d3a] text-white"
                : "border-[#e4e8e0] bg-[#fcfcf8] text-[#566458] hover:border-[#b8c9b8] hover:text-[#264d3a]"
            }`}
          >
            {category}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Avatar({ initials, color, size = "normal", photoUrl, partyLogoUrl, partyName }) {
  const colorClasses = {
    sage: "bg-[#dce9df] text-[#45614b]",
    sand: "bg-[#f0e2d3] text-[#90683f]",
    lilac: "bg-[#e7e3f2] text-[#716685]",
    blue: "bg-[#dce8f0] text-[#547186]",
    yellow: "bg-[#f2e7cb] text-[#947539]",
    rose: "bg-[#f0dfe1] text-[#94656c]",
  };
  const sizeClasses = {
    small: "h-[34px] w-[34px] text-[10px]",
    large: "h-[100px] w-[100px] border-4 border-[#f8f8f3] text-2xl max-[680px]:h-[63px] max-[680px]:w-[63px] max-[680px]:border-[3px] max-[680px]:text-[17px]",
    normal: "h-[52px] w-[52px] text-sm",
  };
  return (
    <span className={`relative inline-grid shrink-0 ${sizeClasses[size]}`}>
      <span className={`grid h-full w-full place-items-center rounded-full border border-white/60 font-[Manrope] font-bold ${colorClasses[color] || colorClasses.sage}`}>
        {photoUrl ? (
          <img className="h-full w-full rounded-[inherit] object-cover" src={resolveMediaUrl(photoUrl)} alt="" />
        ) : (
          initials || "TP"
        )}
      </span>
      <PartyLogoBadge logoUrl={partyLogoUrl} partyName={partyName} size={size} />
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
    <div className="mb-6 flex items-end justify-between [&_.eyebrow]:mb-2 [&_h2]:m-0 [&_h2]:font-[Manrope] [&_h2]:text-[30px] [&_h2]:font-semibold [&_h2]:leading-[1.3] [&_h2]:tracking-[-.8px] [&_h2]:text-[#26382d] max-[680px]:items-start max-[680px]:gap-[10px] max-[680px]:[&_h2]:text-2xl">
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c] max-[680px]:text-[10px]">{eyebrow}</p>
        <h2>{title}</h2>
      </div>
      {action && (
        <Link className="flex items-center gap-2 pb-1 text-[13px] font-bold text-[#264d3a] max-[680px]:gap-1 max-[680px]:whitespace-nowrap max-[680px]:pt-[14px] max-[680px]:text-[11px]" to={to}>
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
      className={`block rounded-[9px] border border-[#e6e8e1] bg-[#fcfcf8] px-[19px] pt-[18px] pb-[15px] transition-[transform,border-color,box-shadow] duration-[180ms] hover:-translate-y-[3px] hover:border-[#b9c9b8] hover:shadow-[0_11px_26px_#263b2410] max-[680px]:p-[15px] ${compact ? "p-[13px]" : ""}`}
      to={`/profile/${person.id}`}
    >
      <div className="mb-[14px] flex items-start justify-between">
        <Avatar
          initials={person.initials || getInitials(person.name)}
          color={avatarColors[person.id.length % avatarColors.length]}
          photoUrl={person.photoUrl}
          partyLogoUrl={person.partyLogoUrl}
          partyName={person.party}
        />
        {person.featured && (
          <span className="flex items-center gap-1 rounded-full bg-[#f6f0e4] px-2 py-[5px] text-[10px] font-bold text-[#997542] max-[680px]:text-[7px]">
            <Sparkles size={12} /> Preview
          </span>
        )}
      </div>
      <h3 className="mb-[5px] flex items-center gap-[5px] font-[Manrope] text-[17px] font-bold max-[680px]:text-base">{person.name}</h3>
      <p className="mb-[11px] text-[13px] text-[#6e786f] max-[680px]:text-xs">{person.title}</p>
      <p className="mb-[17px] flex items-center gap-1 text-xs text-[#818a80]">
        <MapPin size={14} />
        {person.constituency}, {person.state}
      </p>
      <div className="flex items-center justify-between border-t border-[#e9ebe5] pt-3 text-[#71836f]">
        <span className="rounded-[3px] bg-[#eff1ea] px-[7px] py-[5px] text-[10px] text-[#687568]">{person.party}</span>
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
      <p className="py-5 text-sm text-[#818980]">
        <span className="mr-2 inline-block h-[7px] w-[7px] animate-pulse rounded-full bg-[#79957c]" /> Loading public information…
      </p>
    );
  if (error) return <p className="py-5 text-sm text-[#a04e44]">{error}</p>;
  return <p className="py-5 text-sm text-[#818980]">{empty}</p>;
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
      className="fixed inset-0 z-50 grid place-items-center bg-[#17241d]/75 p-5 backdrop-blur-[3px]"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section
        className="relative w-full max-w-[390px] rounded-[10px] bg-[#fbfcf8] p-[26px] shadow-[0_20px_70px_#1122153a] max-[680px]:px-5 max-[680px]:py-[23px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
      >
        <button className="absolute top-[14px] right-[14px] cursor-pointer border-0 bg-transparent text-[#758175]" onClick={close} aria-label="Close">
          <X size={20} />
        </button>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PASS IT ON</p>
        <h2 className="mb-2 mt-0 font-[Manrope] text-[26px] font-bold tracking-[-.5px]" id="share-title">Share this update</h2>
        <p className="mb-[19px] mt-0 text-sm leading-[1.7] text-[#7b847b]">Help more people discover public service in their community.</p>
        <div className="grid grid-cols-2 gap-[7px] [&_a]:flex [&_a]:items-center [&_a]:justify-between [&_a]:rounded-[5px] [&_a]:border [&_a]:border-[#e5e9e1] [&_a]:p-[11px] [&_a]:text-sm [&_a]:text-[#506553] [&_a:hover]:bg-[#f2f4ee]">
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
        <button className="mt-[9px] inline-flex w-full cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[13px] text-xs font-bold text-[#264d3a] hover:bg-[#eff1ea]" onClick={copy}>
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
    <article className="relative overflow-hidden rounded-lg border border-[#e5e7e0] bg-[#fcfcf8]">
      <div className={`relative flex h-[151px] items-center justify-center overflow-hidden text-[#56705c] after:absolute after:h-[135px] after:w-[135px] after:rounded-full after:border after:border-[#59765f]/20 after:shadow-[0_0_0_18px_#ffffff17,0_0_0_37px_#ffffff12] ${
        ["bg-[#dfe9de]", "bg-[#efe2d3] text-[#a27749] after:bottom-[-80px] after:right-[-20px] after:h-[230px] after:w-[230px] after:border-[#8e6e49]/20", "bg-[#e1e7ee] text-[#5d7185]", "bg-[#e9e2ef] text-[#756184] after:bottom-[-80px] after:right-[-20px] after:h-[230px] after:w-[230px] after:border-[#8e6e49]/20"][index % 4]
      }`}>
        <div className="absolute inset-[-30px] bg-[repeating-linear-gradient(130deg,transparent_0_28px,#ffffff40_29px_30px,transparent_31px_59px)]" />
        <span className="absolute top-3 left-[13px] z-[2] rounded-[3px] bg-white/80 px-[7px] py-[5px] text-[10px] font-bold text-[#526652]">{post.category}</span>
        {post.mediaUrls?.[0] ? (
          post.mediaUrls[0].match(/\.(mp4|webm)(?:$|\?)/i) ? (
            <video
              className="absolute inset-0 z-[1] h-full w-full object-cover"
              src={resolveMediaUrl(post.mediaUrls[0])}
              controls
              preload="metadata"
            />
          ) : (
            <img
              className="absolute inset-0 z-[1] h-full w-full object-cover"
              src={resolveMediaUrl(post.mediaUrls[0])}
              alt=""
              loading="lazy"
            />
          )
        ) : (
          <span className="z-[1] grid h-[72px] w-[72px] place-items-center rounded-full border border-white/50 bg-white/25">
            {index % 2 === 0 ? (
              <Landmark size={42} strokeWidth={1.2} />
            ) : (
              <BookOpenText size={42} strokeWidth={1.2} />
            )}
          </span>
        )}
        <span className="absolute right-[13px] bottom-3 z-[2] text-[11px] text-[#5b6b5b]">{post.location}</span>
      </div>
      <div className="p-[14px]">
        <div className="flex items-center gap-2">
          <Avatar
            initials={post.initials || getInitials(post.author)}
            color={avatarColors[post.author.length % avatarColors.length]}
            size="small"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-[3px] [&_strong]:text-xs [&_span]:text-[11px] [&_span]:text-[#8a9289]">
            <strong>{post.author}</strong>
            <span>
              {dateLabel(post.date)} · {post.state}
            </span>
          </div>
        </div>
        <h3 className="mt-[14px] mb-[6px] font-[Manrope] text-base font-bold leading-[1.45] tracking-[-.25px]">{post.title}</h3>
        <p className="mb-[14px] mt-0 min-h-0 text-[13px] leading-[1.7] text-[#7a827a]">{post.description}</p>
        <div className="flex items-center gap-[17px] border-t border-[#eaebe5] pt-[10px]">
          <button
            className={`flex cursor-pointer items-center gap-[5px] border-0 bg-transparent p-0 text-xs text-[#777f77] hover:text-[#af5d56] ${liked ? "text-[#af5d56]" : ""}`}
            onClick={toggleLike}
            aria-label={liked ? "Unlike post" : "Like post"}
          >
            <Heart size={17} fill={liked ? "currentColor" : "none"} />
            {likes}
          </button>
          <button
            className="flex cursor-pointer items-center gap-[5px] border-0 bg-transparent p-0 text-xs text-[#777f77] hover:text-[#af5d56]"
            onClick={toggleComments}
            aria-label="View comments"
          >
            <MessageCircle size={17} />
            {post.comments}
          </button>
          <button
            className="ml-auto flex cursor-pointer items-center gap-[5px] border-0 bg-transparent p-0 text-xs font-semibold text-[#536951]"
            onClick={() => setSharing(true)}
          >
            <Share2 size={16} /> Share
          </button>
        </div>
        {actionMessage && (
          <p className="mt-2 mb-0 text-xs leading-[1.55] text-[#8b6740]">
            {actionMessage} {!canInteract && <Link to="/login">Sign in</Link>}
          </p>
        )}
        {commenting && (
          <div className="mt-[11px] border-t border-[#eaebe5] pt-2">
            {comments.map((item) => (
              <p className="my-1 mb-[7px] text-xs text-[#68736b]" key={item.id}>
                <strong>{item.author}</strong> {item.body}
              </p>
            ))}
            {canInteract ? (
              <form onSubmit={submitComment}>
                <div className="flex overflow-hidden rounded border border-[#e3e7df]">
                  <input
                    className="min-w-0 flex-1 border-0 p-[9px] text-xs outline-none"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Add a thoughtful comment…"
                    aria-label="Write a comment"
                    required
                    maxLength={1200}
                  />
                  <button className="grid w-[34px] cursor-pointer place-items-center border-0 bg-[#edf1e9] text-[#506b53]" type="submit" aria-label="Submit comment">
                    <ArrowRight size={17} />
                  </button>
                </div>
                <small className="mt-[5px] block text-[11px] text-[#92988f]">
                  Comments publish immediately.
                </small>
              </form>
            ) : (
              <small className="mt-[5px] block text-[11px] text-[#92988f]">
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

function LegacyHomePage() {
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



      <section className="flex flex-col justify-between">
        <div className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-5 border-b border-[#e4e6df] px-5 py-[29px] max-[680px]:mx-[17px] max-[680px]:w-auto max-[680px]:grid max-[680px]:grid-cols-2 max-[680px]:gap-x-[9px] max-[680px]:gap-y-4 max-[680px]:px-0 max-[680px]:py-[21px] [&>div]:flex [&>div]:flex-col [&>div]:gap-1 [&>div>strong]:font-[Manrope] [&>div>strong]:text-[18px] [&>div>strong]:font-bold [&>div>strong]:text-[#324839] [&>div>span]:text-[13px] [&>div>span]:text-[#818980] [&>div:last-child]:flex-row [&>div:last-child]:items-center [&>div:last-child]:gap-[10px] [&>div:last-child]:text-[#637a65] [&>i]:h-8 [&>i]:w-px [&>i]:bg-[#e1e4dc] max-[680px]:[&>i]:hidden max-[680px]:[&>div>strong]:text-base max-[680px]:[&>div>span]:text-[11px] max-[680px]:[&>div:last-child]:col-span-2 max-[680px]:[&>div:last-child]:border-t max-[680px]:[&>div:last-child]:border-[#e4e6df] max-[680px]:[&>div:last-child]:pt-[13px]">
          <div>
          <strong>36</strong>
          <span>States & union territories</span>
        </div>
        <i className="h-8 w-px bg-[#e1e4dc] max-[680px]:hidden" />
        <div>
          <strong>Every level</strong>
          <span>From Parliament to your ward</span>
        </div>
        <i className="h-8 w-px bg-[#e1e4dc] max-[680px]:hidden" />
        <div>
          <strong>Public first</strong>
          <span>Open access, no sign-in</span>
        </div>
        <i className="h-8 w-px bg-[#e1e4dc] max-[680px]:hidden" />
        <div className="flex flex-row items-center gap-[10px] text-[#637a65] max-[680px]:col-span-2 max-[680px]:border-t max-[680px]:border-[#e4e6df] max-[680px]:pt-[13px]">
          <ShieldCheck size={19} />
          <span>
            Illustrative records only.
            <br />
            No official information is verified.
          </span>
        </div>

        </div>

        
        <div className="flex flex-row justify-around max-[680px]:flex-col max-[680px]:gap-3 max-[680px]:px-[17px]">
          <form className="flex h-[57px] w-[min(490px,100%)] items-center gap-3 rounded-lg border border-[#e3e5dd] bg-white py-0 pr-[9px] pl-[17px] text-[#6b756c] shadow-[0_6px_24px_#283f2410] max-[680px]:h-[52px]" onSubmit={goToSearch}>
              <Search size={19} />
              <input
                className="min-w-0 flex-1 border-0 bg-transparent text-xs text-[#202b24] outline-none placeholder:text-[#a0a69e] max-[680px]:text-[10px]"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search a name, place or public office"
                aria-label="Search a name, place or public office"
              />
              <button className="grid h-[39px] w-10 cursor-pointer place-items-center rounded-md border-0 bg-[#264d3a] text-white" type="submit" aria-label="Search">
                <ArrowRight size={19} />
              </button>
            </form>

            <div className="mt-[15px] flex items-center gap-[17px] text-xs text-[#7a8279] max-[680px]:gap-[10px] max-[680px]:text-[9px] [&_a]:flex [&_a]:items-center [&_a]:gap-1 [&_a]:font-bold [&_a]:text-[#264d3a] [&>span]:border-l [&>span]:border-[#d5d9d0] [&>span]:pl-[17px] max-[680px]:[&>span]:pl-[10px]">
              <Link to="/directory">
                Explore the directory <ArrowUpRight size={15} />
              </Link>
              <span>Open to everyone · No account needed</span>
            </div>

        </div>
        

      </section>

      <section className="mx-auto max-w-[1140px] px-5 py-[69px] max-[900px]:px-[22px] max-[900px]:py-[57px] max-[680px]:px-[17px] max-[680px]:py-[43px]">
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
          <div className="grid grid-cols-3 gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
            {featured.map((person) => (
              <RepresentativeCard key={person.id} person={person} />
            ))}
          </div>
        )}
      </section>

      <section className="relative mx-auto mb-[2px] flex max-w-[1100px] items-center gap-[25px] overflow-hidden rounded-lg bg-[#294e3a] px-[38px] py-8 text-white before:absolute before:right-[70px] before:top-[-130px] before:h-[320px] before:w-[320px] before:rounded-full before:border before:border-white/10 before:shadow-[0_0_0_40px_#ffffff08,0_0_0_80px_#ffffff06] max-[900px]:mx-5 max-[900px]:p-[27px] max-[680px]:mx-3 max-[680px]:flex-wrap max-[680px]:gap-[14px] max-[680px]:px-[17px] max-[680px]:py-[22px]">
        <div className="relative grid h-[74px] w-[74px] shrink-0 place-items-center rounded-full border border-white/25 text-[#d4dfcb] max-[680px]:h-[52px] max-[680px]:w-[52px]">
          <Compass size={48} strokeWidth={1.2} />
          <span className="absolute h-[97px] w-[97px] rounded-full border border-white/15 max-[680px]:h-[70px] max-[680px]:w-[70px]" />
          <span className="absolute h-[120px] w-[120px] rounded-full border border-dashed border-white/10 max-[680px]:h-[87px] max-[680px]:w-[87px]" />
        </div>
        <div className="z-[1] flex-1">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#c3d0be]">YOUR AREA, YOUR REPRESENTATIVES</p>
          <h2 className="m-0 font-[Manrope] text-[26px] font-semibold leading-[1.3] tracking-[-.8px] text-white max-[680px]:text-xl">Start with where you live.</h2>
          <p className="mt-[7px] mb-0 text-sm leading-[1.6] text-[#d0d9ce] max-[680px]:text-xs">
            Move from state to district and local area to discover the people
            serving your community.
          </p>
        </div>
        <Link to="/find" className="z-[1] inline-flex items-center justify-center gap-[9px] rounded-md bg-[#f6f6ef] px-[18px] py-[13px] text-[13px] font-bold text-[#294c39] hover:bg-white max-[680px]:mt-[7px] max-[680px]:w-full max-[680px]:text-xs">
          Find your public servant <ArrowRight size={17} />
        </Link>
      </section>

      <section className="mx-auto max-w-[1140px] px-5 pt-[71px] pb-[69px] max-[900px]:px-[22px] max-[900px]:pt-[57px] max-[680px]:px-[17px] max-[680px]:pt-[43px]">
        <SectionTitle
          eyebrow="From the ground up"
          title="Public service, in action"
          action="More community updates"
          to="/directory#updates"
        />
        {posts.loading || posts.error ? (
          <StatusMessage loading={posts.loading} error={posts.error} />
        ) : posts.items.length ? (
          <div className="grid grid-cols-3 items-start gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
            {posts.items.slice(0, 3).map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </div>
        ) : (
          <p className="py-5 text-sm text-[#818980]">No community updates yet.</p>
        )}
      </section>

      <section className="mx-auto mt-[2px] flex max-w-[1100px] items-center gap-[19px] rounded-[7px] bg-[#f0f1e9] px-[30px] py-[27px] max-[900px]:mx-5 max-[900px]:gap-3 max-[900px]:px-[23px] max-[680px]:mx-3 max-[680px]:flex-wrap max-[680px]:items-start max-[680px]:gap-[11px] max-[680px]:px-[15px] max-[680px]:py-[18px]" id="about">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#dfe7da] text-[#55715c] max-[680px]:h-[39px] max-[680px]:w-[39px]">
          <Users size={25} />
        </div>
        <div className="flex-1">
          <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">FOR PUBLIC REPRESENTATIVES</p>
          <h2 className="m-0 font-[Manrope] text-xl font-semibold leading-[1.3] tracking-[-.8px] text-[#26382d] max-[680px]:text-[17px]">Make your public work easier to find.</h2>
          <p className="mt-[5px] mb-0 text-[13px] leading-[1.65] text-[#788078] max-[680px]:text-xs">
            Create a free account to browse public profiles. Subscribe when
            you’re ready to publish your representative profile.
          </p>
        </div>
        <Link className="inline-flex items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-[13px] font-bold text-white hover:bg-[#183b2c] max-[680px]:w-full" to="/register">
          Create a free account <ArrowRight size={16} />
        </Link>
      </section>
      <section className="mx-auto flex max-w-[1100px] items-center gap-[9px] px-1 py-[19px] text-[#818880] max-[680px]:mx-4">
        <CircleHelp size={17} />
        <p className="m-0 text-[13px] leading-[1.7] max-[680px]:text-xs">
          Profiles and updates are provided by their respective contributors.
          Information is shown as submitted and remains the responsibility of
          the individual.
        </p>
      </section>
    </main>
  );
}

export function HomePage() {
  return <CommunityHome />;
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
    <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[900px]:px-6 max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
      <div className="pb-8 pt-[15px] max-[680px]:pt-[6px] max-[680px]:pb-[23px] [&_h1]:my-5 [&_h1]:mb-[11px] [&_h1]:font-[Manrope] [&_h1]:text-[54px] [&_h1]:font-semibold [&_h1]:leading-[1.13] [&_h1]:tracking-[-3.2px] [&_h1]:text-[#24342a] [&_h1_span]:text-[#71836d] [&>p:last-child]:m-0 [&>p:last-child]:max-w-[470px] [&>p:last-child]:text-base [&>p:last-child]:leading-[1.8] [&>p:last-child]:text-[#788078] max-[680px]:[&_h1]:text-[43px] max-[680px]:[&_h1]:tracking-[-2px] max-[680px]:[&>p:last-child]:text-sm">
        <p className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
          <span className="inline-block h-px w-[25px] bg-[#a5834a]" /> THE PUBLIC DIRECTORY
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
      <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-[10px] rounded-lg bg-[#f1f2eb] p-[11px] max-[680px]:grid-cols-1 max-[680px]:p-2">
        <label className="flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] [&_input]:min-w-0 [&_input]:flex-1 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-[#202b24] [&_input]:outline-none [&_input]:placeholder:text-[#a0a69e] max-[680px]:h-[41px]">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, office, constituency…"
            aria-label="Search directory"
          />
        </label>
        <label className="relative flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] max-[680px]:h-[41px] [&_select]:min-w-0 [&_select]:flex-1 [&_select]:appearance-none [&_select]:border-0 [&_select]:bg-transparent [&_select]:text-sm [&_select]:text-[#626e64] [&_select]:outline-none [&_svg:last-child]:pointer-events-none">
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
        <label className="relative flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] max-[680px]:h-[41px] [&_select]:min-w-0 [&_select]:flex-1 [&_select]:appearance-none [&_select]:border-0 [&_select]:bg-transparent [&_select]:text-sm [&_select]:text-[#626e64] [&_select]:outline-none [&_svg:last-child]:pointer-events-none">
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
      <div className="flex items-center justify-between py-5 pb-[13px] text-xs text-[#828a80]">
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
        <div className="grid grid-cols-3 gap-[14px] [grid-row-gap:12px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
          {filtered.map((person) => (
            <RepresentativeCard key={person.id} person={person} />
          ))}
        </div>
      ) : (
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-[#d8ddd5] text-center text-[#849083] [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-[Manrope] [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#334439] [&_p]:mb-[15px] [&_p]:mt-0 [&_p]:text-sm">
          <Search size={30} />
          <h3>No matching profiles yet</h3>
          <p>Try a different search or explore another state or territory.</p>
          <button
            className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[13px] text-xs font-bold text-[#264d3a] hover:bg-[#eff1ea]"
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
      <div className="mt-[25px] flex items-center gap-[9px] rounded-[5px] bg-[#f0f2eb] p-[14px] text-xs text-[#6e796f]">
        <ShieldCheck size={18} />
        <span>
          Political profiles appear in the public directory after they are submitted.
        </span>
      </div>
      <section className="mx-auto max-w-[1140px] px-5 pt-16 pb-[69px] max-[900px]:px-[22px] max-[680px]:px-[17px] max-[680px]:pt-10" id="updates">
        <SectionTitle
          eyebrow="Latest activity"
          title="Work happening in communities"
          action="Back to home"
          to="/"
        />
        {posts.loading || posts.error ? (
          <StatusMessage loading={posts.loading} error={posts.error} />
        ) : posts.items.length ? (
          <div className="grid grid-cols-3 items-start gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
            {posts.items.slice(0, 3).map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </div>
        ) : (
          <p className="py-5 text-sm text-[#818980]">No community updates yet.</p>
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
    <main className="mx-auto max-w-[1140px] px-5 pt-[55px] pb-[85px] max-[900px]:px-6 max-[680px]:px-[17px] max-[680px]:pt-[30px] max-[680px]:pb-[57px]">
      <div className="pb-[31px] pt-[15px] text-center [&_.eyebrow]:justify-center [&_h1]:mt-4 [&_h1]:mb-[11px] [&_h1]:font-[Manrope] [&_h1]:text-[49px] [&_h1]:font-semibold [&_h1]:leading-[1.13] [&_h1]:tracking-[-3.2px] [&_h1]:text-[#24342a] [&_h1_span]:text-[#71836d] [&>p:last-child]:mx-auto [&>p:last-child]:my-0 [&>p:last-child]:max-w-[410px] [&>p:last-child]:text-base [&>p:last-child]:leading-[1.8] [&>p:last-child]:text-[#788078] max-[680px]:pb-[31px] max-[680px]:[&_h1]:text-[41px] max-[680px]:[&>p:last-child]:text-sm">
        <p className="mb-0 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
          <span className="inline-block h-px w-[25px] bg-[#a5834a]" /> INDIA, FROM LOCAL TO NATIONAL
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
      <div className="grid grid-cols-[1fr_.88fr] items-stretch gap-4 max-[760px]:grid-cols-1">
        <div className="min-h-[600px] rounded-lg border border-[#e5e8e0] bg-white px-[23px] py-[22px] max-[900px]:p-[18px] max-[680px]:min-h-0 max-[680px]:p-[17px]">
          <div className="flex items-start justify-between">
            <div>
              <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
                STEP{" "}
                {selectedState
                  ? String(selectedAreas.length + 2).padStart(2, "0")
                  : "01"}
              </p>
              <h2 className="m-0 font-[Manrope] text-[21px] font-bold text-[#2d3d31]">
                {lastArea?.name || selectedState || "Choose a state or UT"}
              </h2>
            </div>
            {selectedState && (
              <button className="flex cursor-pointer items-center gap-[5px] border-0 bg-transparent text-[13px] font-semibold text-[#60745f]" onClick={clearRegion}>
                <ArrowLeft size={15} /> All regions
              </button>
            )}
          </div>
          {!selectedState ? (
            <>
              <p className="my-[9px] mb-[15px] text-[13px] text-[#879087]">
                Select a region to begin exploring its public directory.
              </p>
              <div className="mb-[10px] flex items-center gap-[7px] border-y border-[#eaebe5] py-[11px] text-[11px] tracking-[.7px] text-[#899188]">
                <span className="text-[11px]">STATES</span>
                <strong className="mr-2 font-[Manrope] text-base font-bold text-[#3f5b45]">28</strong>
                <span className="text-[11px]">UNION TERRITORIES</span>
                <strong className="mr-2 font-[Manrope] text-base font-bold text-[#3f5b45]">8</strong>
              </div>
              <div className="grid grid-cols-2 gap-x-[7px] gap-y-[5px] max-[900px]:grid-cols-1 max-[680px]:grid-cols-2">
                {regions.map((region) => (
                  <button
                    key={region.name}
                    className="grid min-h-[42px] cursor-pointer grid-cols-[7px_minmax(0,1fr)_auto_13px] items-center gap-[6px] rounded border border-[#eceee8] bg-white px-[7px] text-left text-xs text-[#536156] hover:border-[#cdd8cb] hover:bg-[#f3f5ef] max-[680px]:min-h-[38px] max-[680px]:grid-cols-[6px_minmax(0,1fr)_auto_10px] max-[680px]:gap-1 max-[680px]:px-[5px] max-[680px]:text-[11px]"
                    onClick={() => chooseRegion(region)}
                  >
                    <span className="h-[5px] w-[5px] rounded-full bg-[#8ba18a]" />
                    <span>{region.name}</span>
                    <small className="text-[9px] tracking-[.5px] text-[#9aa197]">{region.type === "State" ? "STATE" : "UT"}</small>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="my-4 mb-[10px] flex flex-wrap items-center gap-[7px] text-xs text-[#90988e] [&_button]:cursor-pointer [&_button]:border-0 [&_button]:bg-transparent [&_button]:p-0 [&_button]:text-xs [&_button]:text-[#60775f] [&_strong]:font-semibold [&_strong]:text-[#405342]">
                <button onClick={clearRegion}>India</button>
                <span>/</span>
                <button onClick={() => setSelectedAreas([])}>
                  {selectedState}
                </button>
                {selectedAreas.map((area, index) => (
                  <span className="inline-flex items-center gap-[7px]" key={area.code}>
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
                  <p className="my-[9px] mb-[15px] text-[13px] text-[#879087]">
                    Choose a {childrenLevel.toLowerCase()} to continue
                    exploring.
                  </p>
                  <div className="mt-[21px] grid grid-cols-2 gap-2 max-[680px]:grid-cols-1">
                    {currentFeatures.map((feature) => (
                      <button
                        className="flex cursor-pointer items-center gap-[7px] rounded border border-[#e6e9e2] bg-[#fbfcf9] px-[9px] py-3 text-left text-[13px] text-[#5d715e] hover:border-[#bac9b8] hover:bg-[#f5f7f1]"
                        key={feature.properties.code}
                        onClick={() => chooseArea(feature.properties)}
                      >
                        <MapPin size={16} />
                        <span className="flex-1 text-[#394b3d]">{feature.properties.name}</span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {currentFeatures.length === 0 && (
                <div className="mt-[18px] flex flex-col items-center gap-2 rounded-md border border-dashed border-[#d8ded5] px-[15px] py-[22px] text-center text-[#7c8e7c]">
                  <MapPin size={23} />
                  <strong className="text-[13px] text-[#485b4a]">
                    {boundaryError
                      ? "Boundary data unavailable"
                      : "No child boundaries imported"}
                  </strong>
                  <span className="text-xs leading-[1.6] text-[#838b82]">
                    {boundaryError ||
                      `Import licensed GeoJSON boundaries for ${lastArea?.name || selectedState} to browse the next administrative level.`}
                  </span>
                </div>
              )}
              <div className="mt-[22px] border-t border-[#eaebe5] pt-[14px]">
                <div className="mb-[6px] flex items-center justify-between">
                  <p className="mb-0 text-[10px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC SERVANTS IN THIS AREA</p>
                  <span className="text-[11px] text-[#8a9288]">{lastArea?.name || selectedState}</span>
                </div>
                {representatives.loading || representatives.error ? (
                  <StatusMessage
                    loading={representatives.loading}
                    error={representatives.error}
                  />
                ) : districtMembers.length ? (
                  districtMembers.map((person) => (
                    <Link
                      className="flex items-center gap-[9px] border-b border-[#eef0ea] py-[10px] [&>span:nth-child(2)]:flex [&>span:nth-child(2)]:min-w-0 [&>span:nth-child(2)]:flex-1 [&>span:nth-child(2)]:flex-col [&>span:nth-child(2)]:gap-[3px] [&_strong]:text-[13px] [&_small]:text-xs [&_small]:text-[#899087] [&>svg]:text-[#738571]"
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
                        partyLogoUrl={person.partyLogoUrl}
                        partyName={person.party}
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
                  <div className="flex items-center gap-[9px] border-b border-[#eef0ea] py-[10px] [&>span:nth-child(2)]:flex [&>span:nth-child(2)]:flex-1 [&>span:nth-child(2)]:flex-col [&>span:nth-child(2)]:gap-[3px] [&_strong]:text-[13px] [&_small]:text-xs [&_small]:text-[#899087]">
                    <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#f1f3ed] text-[#7c927c]">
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
                  className="mt-3 flex cursor-pointer items-center gap-[5px] border-0 bg-transparent text-xs text-[#667966]"
                  onClick={() => setPopup(true)}
                >
                  Looking for someone not listed? <CircleHelp size={15} />
                </button>
              </div>
            </>
          )}
        </div>
        <div className="relative min-h-[600px] overflow-hidden rounded-lg border border-[#e5e8e0] bg-[#f2f3ec] p-[17px] max-[680px]:h-[440px] max-[760px]:min-h-0">
          <div className="relative z-[2] flex justify-between text-[11px] font-bold tracking-[.8px] text-[#798578]">
            <span>
              <span className="mr-[5px] inline-block h-[6px] w-[6px] rounded-full bg-[#739674]" /> INDIA REGION GUIDE
            </span>
            <span>36 REGIONS</span>
          </div>
          <div className="absolute inset-[45px_0_60px] grid place-items-center overflow-hidden max-[680px]:inset-[43px_0_50px]">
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
          <div className="absolute bottom-4 left-[19px] right-[19px] z-[2] flex justify-between bg-[#f2f3ec]/90 py-1 text-[10px] text-[#818a80]">
            <span>
              <i className="h-[5px] w-[5px] rounded-full bg-[#bd8d4a]" />{" "}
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
          <div className="absolute right-[15px] bottom-[47px] z-[2] text-right text-[#718070]">
            <span className="font-serif text-[30px] text-[#b68a50]">“</span>
            <p className="m-0 font-[Manrope] text-sm font-semibold leading-[1.5]">
              Good representation begins
              <br />
              with knowing who serves you.
            </p>
            <small className="text-[10px] text-[#8f988c]">A directory for every community</small>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-[5px] bg-[#f0f2eb] px-[15px] py-[13px] text-xs leading-[1.65] text-[#738073]">
        <ShieldCheck size={17} />
        <span>
          Boundary outlines appear only after an administrator imports a
          licensed GeoJSON source. These maps do not independently certify
          official jurisdiction or election information.
        </span>
      </div>
      {popup && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#17241d]/75 p-5 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setPopup(false)
          }
        >
          <section
            className="relative w-full max-w-[390px] rounded-[10px] bg-[#fbfcf8] p-[26px] text-left shadow-[0_20px_70px_#1122153a] max-[680px]:px-5 max-[680px]:py-[23px]"
            role="dialog"
            aria-modal="true"
          >
            <button
              className="absolute top-[14px] right-[14px] cursor-pointer border-0 bg-transparent text-[#758175]"
              onClick={() => setPopup(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <span className="mb-[15px] grid h-11 w-11 place-items-center rounded-full bg-[#f1f3ed] text-[#7c927c]">
              <Landmark size={21} />
            </span>
            <h2 className="mb-2 mt-0 font-[Manrope] text-[26px] font-bold tracking-[-.5px]">Not on the directory yet</h2>
            <p className="mb-[19px] mt-0 text-sm leading-[1.7] text-[#7b847b]">{unavailableMessage}</p>
            <button
              className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark"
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
      <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
        <StatusMessage loading />
      </main>
    );
  if (error)
    return (
      <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
        <StatusMessage error={error} />
      </main>
    );
  if (!person)
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-5 text-center text-[#718271] [&_h1]:m-0 [&_h1]:font-[Manrope] [&_h1]:text-[34px] [&_h1]:font-bold [&_h1]:text-[#304235] [&_p]:m-0 [&_p]:mb-[7px] [&_p]:text-sm [&_p]:text-[#848d84]">
        <Landmark size={32} />
        <h1>Profile not found</h1>
        <p>This profile may not have been published yet.</p>
        <Link className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark" to="/directory">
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
    <main className="pb-[30px]">
      <div className="relative h-[260px] overflow-hidden bg-[#e6ece2] px-[max(calc((100vw_-_1120px)/2),40px)] pt-10 before:absolute before:inset-0 before:bg-[linear-gradient(#ffffff32_1px,transparent_1px),linear-gradient(90deg,#ffffff32_1px,transparent_1px)] before:bg-[size:45px_45px] max-[680px]:h-[194px] max-[680px]:px-5">
        <div className="absolute top-[-180px] right-[12%] h-[440px] w-[440px] rounded-full border border-[#94ad96]/25 shadow-[0_0_0_30px_#ffffff19,0_0_0_62px_#ffffff17,0_0_0_100px_#ffffff10]" />
        <Link to="/directory" className="relative z-[1] flex items-center gap-[6px] text-[13px] font-semibold text-[#567058]">
          <ArrowLeft size={16} /> Back to directory
        </Link>
        <span className="absolute right-[max(calc((100vw_-_1120px)/2),40px)] bottom-[30px] text-right font-[Manrope] text-[34px] font-extrabold leading-[.95] tracking-[-1px] text-[#b2c0ad] max-[680px]:right-5 max-[680px]:bottom-5 max-[680px]:text-[25px]">
          PUBLIC SERVICE
          <br />
          IN FOCUS
        </span>
      </div>
      <section className="relative mx-auto -mt-[58px] max-w-[1120px] px-5 max-[680px]:mx-3 max-[680px]:mt-[-42px] max-[680px]:px-[10px]">
        <div className="flex items-end gap-[26px] border-b border-[#e5e8e0] pb-[26px] max-[680px]:grid max-[680px]:grid-cols-[60px_1fr] max-[680px]:gap-[11px] max-[680px]:pb-[18px]">
          <Avatar
            initials={person.initials || getInitials(person.name)}
            color={avatarColors[person.id.length % avatarColors.length]}
            size="large"
            photoUrl={person.photoUrl}
            partyLogoUrl={person.partyLogoUrl}
            partyName={person.party}
          />
          <div className="flex-1 pb-1 max-[680px]:min-w-0">
            <div className="mb-[9px] flex gap-[7px] max-[680px]:mb-[5px]">
              <span className="flex items-center gap-1 rounded-full bg-[#f1f0e9] px-[10px] py-[6px] text-[11px] font-bold text-[#7c765e] max-[680px]:px-[6px] max-[680px]:py-1 max-[680px]:text-[9px]">{person.status}</span>
            </div>
            <h1 className="mb-[5px] mt-0 font-[Manrope] text-4xl font-bold tracking-[-1px] text-[#27382c] max-[680px]:text-2xl">{person.name}</h1>
            <p className="mb-[7px] mt-0 text-[15px] text-[#6e786f] max-[680px]:text-xs">
              {person.title} <span className="px-1 text-[#b4bab1]">·</span> {person.party}
            </p>
            <div className="flex items-center gap-[5px] text-[13px] text-[#8a9289] max-[680px]:text-[11px]">
              <MapPin size={15} /> {person.constituency}, {person.district},{" "}
              {person.state}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-[50px] pt-9 max-[900px]:gap-7 max-[760px]:grid-cols-1 max-[760px]:gap-[18px] max-[760px]:pt-6">
          <div>
            <section className="mb-[25px] rounded-[7px] border border-[#e5e8e0] bg-[#fcfcf8] p-4" aria-label="Public service snapshot">
              <div className="flex items-start justify-between text-[#68866d]">
                <div>
                  <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC SERVICE SNAPSHOT</p>
                  <small className="text-[8px] text-[#8a9289]">Figures and recognitions are self-reported.</small>
                </div>
                <ShieldCheck size={18} />
              </div>
              <div className="my-[15px] mb-[13px] grid grid-cols-3">
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.citizenPoints ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Service points</span>
                </div>
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.complaintsRaised ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Concerns raised</span>
                </div>
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.complaintsAddressed ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Concerns addressed</span>
                </div>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-center gap-[7px] text-[8px] text-[#7a847a]">
                <span>Addressed</span>
                <strong className="text-[9px] text-[#4e7656]">{addressedPercent}%</strong>
                <div
                  className="col-span-2 h-[5px] overflow-hidden rounded-full bg-[#e9ede6]"
                  role="img"
                  aria-label={`${addressedPercent}% of reported concerns addressed`}
                >
                  <span className="block h-full rounded-[inherit] bg-[#698c6c]" style={{ width: `${addressedPercent}%` }} />
                </div>
              </div>
            </section>
            {person.badges?.length > 0 && (
              <section className="mb-[18px] mt-6">
                <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">ACHIEVEMENTS & BADGES</p>
                <div className="grid grid-cols-2 gap-2">
                  {person.badges.map((badge) => (
                    <div className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-md bg-[#f1f2ed] p-[11px] text-center text-[#596c59]" key={badge}>
                      <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#e2e8de] text-[#628164]">
                        <Award size={18} />
                      </span>
                      <strong className="text-[8px] leading-[1.45]">{badge}</strong>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">ABOUT</p>
            <p className="mb-6 mt-0 max-w-[600px] text-base leading-[1.75] text-[#667167]">{person.bio}</p>
            <div className="mb-[18px]">
              <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PREVIOUS EXPERIENCE</p>
              {person.previousRoles.map((role) => (
                <span className="mr-1.5 mb-[5px] inline-flex rounded bg-[#eff1eb] px-3 py-[9px] text-[13px] text-[#617061]" key={role}>
                  {role}
                </span>
              ))}
            </div>
            <div className="mb-[18px]">
              <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">EDUCATION & BACKGROUND</p>
              {person.education.map((item) => (
                <span className="mr-1.5 mb-[5px] inline-flex rounded bg-[#eff1eb] px-3 py-[9px] text-[13px] text-[#617061]" key={item}>
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-[22px] flex items-start gap-[10px] rounded-md border border-[#e6e9e2] p-4 text-[#718171]">
              <ShieldCheck size={19} />
              <p className="m-0 text-xs leading-[1.7]">“{accuracyDeclaration}”</p>
            </div>
          </div>
          <aside className="grid grid-cols-2 gap-3 max-[760px]:gap-2">
            <div className="rounded-md border border-[#e5e8e0] p-5 max-[680px]:p-3">
              <span className="mb-[13px] grid h-[34px] w-[34px] place-items-center rounded-full bg-[#edf1e9] text-[#658067]">
                <MapPin size={19} />
              </span>
              <p className="mb-[5px] text-[10px] font-bold uppercase tracking-[1.45px] text-[#68776c]">SERVING</p>
              <strong className="block font-[Manrope] text-base font-bold">{person.constituency}</strong>
              <span className="mt-1 block text-xs text-[#7f887f]">
                {person.district}, {person.state}
              </span>
              <div className="my-[13px] mb-[10px] h-px bg-[#eaebe6]" />
              <span className="text-[11px] text-[#838b83]">
                Profile updated {dateLabel(person.updatedAt)}
              </span>
            </div>
          </aside>
        </div>
        <div className="mt-6 flex items-start gap-[9px] rounded-[5px] border border-[#e4e8df] bg-[#f1f3ed] p-[18px] text-[#6b796b] max-[680px]:p-[14px]">
          <ShieldCheck size={18} />
          <p className="m-0 text-xs leading-[1.7]">
            Submitted information and media remain the responsibility of the
            representative. “{accuracyDeclaration}”
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1140px] px-5 pt-[54px] pb-[69px] max-[900px]:px-[22px] max-[680px]:px-[17px] max-[680px]:pt-[34px]">
        <SectionTitle
          eyebrow="ON THE GROUND"
          title="Public work and community updates"
          action="Explore all profiles"
        />
        <div className="mb-[18px] mt-[-8px] flex flex-wrap gap-[6px] max-[680px]:mt-0" aria-label="Public work categories">
          {workCategories.map((category) => (
            <span className="rounded-full border border-[#e1e6de] bg-[#fcfcf8] px-[9px] py-[6px] text-[8px] text-[#637263]" key={category}>{category}</span>
          ))}
        </div>
        <div className="grid grid-cols-3 items-start gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
          {personPosts.length ? (
            personPosts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))
          ) : (
            <p className="py-5 text-sm text-[#818980]">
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
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center text-[#718271] [&_h1]:m-0 [&_h1]:font-[Manrope] [&_h1]:text-[34px] [&_h1]:font-bold [&_h1]:text-[#304235]">
      <h1>Page not found</h1>
      <Link to="/" className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark">
        Return home <ArrowRight size={16} />
      </Link>
    </main>
  );
}

<Footer />;
export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const isRegistrationPage = location.pathname === "/register";
  const isHomePage = location.pathname === "/";
  useEffect(() => {
    let handlingUnauthorized = false;
    const handleUnauthorized = () => {
      if (handlingUnauthorized || ["/login", "/register"].includes(location.pathname)) return;
      handlingUnauthorized = true;
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      signOut();
      navigate("/login", {
        replace: true,
        state: { returnTo, sessionExpired: true },
      });
    };
    window.addEventListener("tpf:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("tpf:unauthorized", handleUnauthorized);
  }, [location.hash, location.pathname, location.search, navigate, signOut]);
  return (
    <>
      {!isRegistrationPage && <Header />}
      {!isRegistrationPage && (
        <div className="flex min-h-[38px] items-center justify-center gap-[7px] bg-[#f3ecdc] px-3.5 py-2 text-center text-xs font-semibold tracking-[.1px] text-[#79643e] max-[680px]:text-[11px]">
          <ShieldCheck size={13} /> Paid representatives can publish and update
          their public profiles.
        </div>
      )}
      {!isRegistrationPage && isHomePage && <PostCategoryBar />}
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
