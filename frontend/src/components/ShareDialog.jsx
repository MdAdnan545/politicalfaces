import { ArrowUpRight, Share2, X } from "lucide-react";

export default function ShareDialog({ post, close }) {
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
