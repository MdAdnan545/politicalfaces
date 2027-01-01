import { resolveMediaUrl } from "../auth.jsx";

const sizes = {
  small: "h-3.5 w-3.5",
  normal: "h-[18px] w-[18px]",
  large: "h-8 w-8",
};

export default function PartyLogoBadge({ logoUrl, partyName, size = "normal" }) {
  if (!logoUrl) return null;
  return (
    <span
      className={`absolute -bottom-1 -right-1 z-[2] grid place-items-center overflow-hidden rounded-full border-2 border-white bg-white shadow-sm ${sizes[size] || sizes.normal}`}
      title={`${partyName || "Political party"} logo`}
    >
      <img
        className="h-full w-full object-contain"
        src={resolveMediaUrl(logoUrl)}
        alt={`${partyName || "Political party"} logo`}
      />
    </span>
  );
}
