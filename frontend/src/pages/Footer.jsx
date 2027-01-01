import { Landmark, ShieldCheck } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="bg-[#213b2d] px-[max(calc((100vw_-_1100px)/2),35px)] pt-[37px] pb-[18px] text-[#dfe5dc] max-[680px]:px-[18px] max-[680px]:pt-[27px] max-[680px]:pb-[15px]">
      <div className="grid grid-cols-[1fr_1.2fr_1fr] items-center gap-[30px] pb-7 max-[680px]:grid-cols-1 max-[680px]:gap-[10px] max-[680px]:pb-5">
        <Link to="/" className="flex shrink-0 items-center gap-[11px]">
          <span className="grid h-[37px] w-[37px] place-items-center rounded-[11px] bg-[#f1f3eb] text-[#31533b]">
            <Landmark size={21} />
          </span>
          <span className="font-[Manrope] text-sm font-extrabold lowercase leading-[1.15] tracking-[-.45px] text-[#f5f5ee]">
            The Political Face<span className="mt-1 block font-sans text-[10px] font-bold tracking-[1.15px] text-[#bbc6b8]">PUBLIC SERVICE, MADE VISIBLE</span>
          </span>
        </Link>
        <p className="m-0 max-w-[290px] text-[13px] leading-[1.7] text-[#b7c4b8] max-[680px]:my-1">
          A public directory for India's representatives and the communities
          they serve.
        </p>
        <div className="flex flex-col gap-[9px] text-xs text-[#d1d9d0] [&_a:hover]:text-white max-[680px]:flex-row max-[680px]:flex-wrap max-[680px]:gap-[13px]">
          <Link to="/directory">Directory</Link>
          <Link to="/find">Find your public servant</Link>
          <a href="/#about">About the platform</a>
        </div>
      </div>
      <div className="flex justify-between gap-[18px] border-t border-white/15 pt-[14px] text-[11px] text-[#aab8aa] max-[680px]:flex-col max-[680px]:gap-[7px]">
        <span>© 2026 The Political Face · An independent public directory</span>
        <span className="flex items-center gap-[5px]">
          <ShieldCheck size={14} /> Contributors are responsible for submitted
          information.
        </span>
      </div>
    </footer>
  );
};
