import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUpRight, Landmark, Menu, X } from "lucide-react";
import { useAuth } from "../auth.jsx";

export default function Header() {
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
