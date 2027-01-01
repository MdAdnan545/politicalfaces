import { ArrowRight } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";

export const NotFound = () => (
  <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center text-[#718271] [&_h1]:m-0 [&_h1]:font-[Manrope] [&_h1]:text-[34px] [&_h1]:font-bold [&_h1]:text-[#304235]">
    <h1>Page not found</h1>
    <Link
      to="/"
      className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark"
    >
      Return home <ArrowRight size={16} />
    </Link>
  </main>
);
