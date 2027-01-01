import { resolveMediaUrl } from "../auth.jsx";
import PartyLogoBadge from "./PartyLogoBadge.jsx";

export default function Avatar({ initials, color, size = "normal", photoUrl, partyLogoUrl, partyName }) {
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
