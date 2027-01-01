import { ArrowUpRight, MapPin, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar.jsx";
import { avatarColors, getInitials } from "./profileDisplay.js";

export default function RepresentativeCard({ person, compact = false }) {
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
