import React from 'react'
import { useState } from 'react';
import { administrativeLocationFromResponse, apiRequest, useAuth } from '../auth.jsx';
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  Check,
  CircleAlert
} from "lucide-react";

export const LoginPage = () => {
  
   const { signIn } = useAuth();
   const location = useLocation();
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [message, setMessage] = useState(
     location.state?.sessionExpired
       ? "Your session expired. Sign in again to continue checkout."
       : "",
   );
   const [error, setError] = useState("");
   const [busy, setBusy] = useState(false);
   const navigate = useNavigate();

   function PageStatus({ message, error = false }) {
  if (!message) return null;
  return (
    <div
       className={`my-[11px] flex items-start gap-2 rounded-[5px] border p-[14px] text-[13px] leading-[1.6] ${
         error
           ? "border-[#eddbd5] bg-[#fbf2ef] text-[#a05447]"
           : "border-[#d5e5d4] bg-[#f1f7f0] text-[#4f704e]"
       } [&_svg]:shrink-0`}
      role="status"
    >
      {error ? <CircleAlert size={16} /> : <Check size={16} />}
      {message}
    </div>
  );
}
 
   async function submit(event) {
     event.preventDefault();
     setError("");
     setMessage("");
     setBusy(true);
     try {
       const result = await apiRequest("auth/login", {
         method: "POST",
         body: JSON.stringify({ email, password }),
       });
       signIn(result.accessToken, {
         email,
         role: result.role,
         status: result.status,
         location: administrativeLocationFromResponse(result),
       });
       const destination =
         location.state?.returnTo || (result.role === "ADMIN" ? "/admin" : "/dashboard");
       navigate(destination, {
         replace: true,
         state: location.state?.checkoutReturnTo
           ? { returnTo: location.state.checkoutReturnTo }
           : undefined,
       });
     } catch (cause) {
       setError(cause.message);
     } finally {
       setBusy(false);
     }
   }
 
   return (
     <main className="grid min-h-[62vh] place-items-start center bg-[#f3f4ee] px-[18px] pt-[54px] pb-[75px] max-[680px]:px-[13px] max-[680px]:pt-[34px] max-[680px]:pb-[50px]">
       <div className="w-full max-w-[520px] rounded-[9px] border border-[#e4e8e0] bg-white p-9 shadow-[0_12px_35px_#233a2510] max-[680px]:px-5 max-[680px]:py-[26px]">
         <p className="mb-[9px] text-xs font-bold uppercase tracking-[1.45px] text-[#68776c]">THE POLITICAL FACE</p>
         <h1 className="m-0 font-[Manrope] text-[34px] font-bold tracking-[-.6px] text-[#27382c] max-[680px]:text-[29px]">Welcome back.</h1>
         <p className="my-2 mb-5 text-base leading-[1.7] text-[#788178] max-[680px]:text-sm">
           Sign in to browse public profiles or manage your representative account.
         </p>
         <PageStatus message={message} />
         <PageStatus message={error} error />
         <form onSubmit={submit} className="grid gap-3">
           <label className="flex flex-col gap-[6px] text-sm font-bold text-[#516051] max-[680px]:text-[13px]">
             Email address
             <input
               className="min-h-[48px] w-full rounded-[5px] border border-[#e1e6de] bg-[#fcfcfa] px-3 py-[11px] text-[15px] font-normal text-[#344439] outline-none focus:border-[#9bb39c] focus:ring-[3px] focus:ring-[#8ba68c]/10"
               type="email"
               autoComplete="username"
               value={email}
               onChange={(event) => setEmail(event.target.value)}
               required
             />
           </label>
           <label className="flex flex-col gap-[6px] text-sm font-bold text-[#516051] max-[680px]:text-[13px]">
             Password
             <input
               className="min-h-[48px] w-full rounded-[5px] border border-[#e1e6de] bg-[#fcfcfa] px-3 py-[11px] text-[15px] font-normal text-[#344439] outline-none focus:border-[#9bb39c] focus:ring-[3px] focus:ring-[#8ba68c]/10"
               type="password"
               autoComplete="current-password"
               value={password}
               onChange={(event) => setPassword(event.target.value)}
               required
             />
           </label>
           <button className="mt-1 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-md bg-[#264d3a] px-[18px] py-[13px] text-xs font-bold text-white hover:bg-[#183b2c] disabled:cursor-wait disabled:opacity-60" disabled={busy}>
             {busy ? "Signing in…" : "Sign in"} <ArrowRight size={16} />
           </button>
         </form>
         <p className="mt-[18px] border-t border-[#eceee8] pt-[14px] text-xs leading-[1.7] text-[#818980]">
           New here? <Link to="/register">Create a free account</Link>
         </p>
       </div>
     </main>
 



  );
}
