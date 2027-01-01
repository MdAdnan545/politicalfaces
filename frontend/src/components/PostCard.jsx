import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpenText, Heart, Landmark, MessageCircle, Share2 } from "lucide-react";
import { apiRequest, resolveMediaUrl, useAuth } from "../auth.jsx";
import Avatar from "./Avatar.jsx";
import ShareDialog from "./ShareDialog.jsx";
import { avatarColors, dateLabel, getInitials } from "./profileDisplay.js";

export default function PostCard({ post, index = 0 }) {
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
