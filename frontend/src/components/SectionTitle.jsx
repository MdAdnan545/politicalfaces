import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function SectionTitle({ eyebrow, title, action, to = "/directory" }) {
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
