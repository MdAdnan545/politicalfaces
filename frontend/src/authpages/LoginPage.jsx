import React from 'react'
import { useState } from 'react';
import { apiRequest, resolveMediaUrl, useAuth } from '../auth.jsx';
import { Link, Navigate, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  LogOut,
  Plus,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

export const LoginPage = () => {
  
   const { signIn } = useAuth();
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");
   const [message, setMessage] = useState("");
   const [error, setError] = useState("");
   const [busy, setBusy] = useState(false);
   const navigate = useNavigate();

   function PageStatus({ message, error = false }) {
  if (!message) return null;
  return (
    <div
      className={error ? "form-alert form-alert-error" : "form-alert"}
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
       if (result.status === "PENDING") {
         setMessage(
           "Your account is awaiting administrator approval. You will be able to access your dashboard once it is approved.",
         );
         return;
       }
       signIn(result.accessToken, {
         email,
         role: result.role,
         status: result.status,
       });
       navigate(result.role === "ADMIN" ? "/admin" : "/dashboard", {
         replace: true,
       });
     } catch (cause) {
       setError(cause.message);
     } finally {
       setBusy(false);
     }
   }
 
   return (
     <main className="account-shell">
       <div className="account-card">
         <p className="eyebrow">INVITED CONTRIBUTORS</p>
         <h1>Welcome back.</h1>
         <p className="account-intro">
           Sign in to your approved representative account or review the
           submissions queue as an administrator.
         </p>
         <PageStatus message={message} />
         <PageStatus message={error} error />
         <form onSubmit={submit} className="account-form">
           <label>
             Email address
             <input
               type="email"
               autoComplete="username"
               value={email}
               onChange={(event) => setEmail(event.target.value)}
               required
             />
           </label>
           <label>
             Password
             <input
               type="password"
               autoComplete="current-password"
               value={password}
               onChange={(event) => setPassword(event.target.value)}
               required
             />
           </label>
           <button className="button button-dark account-button" disabled={busy}>
             {busy ? "Signing in…" : "Sign in"} <ArrowRight size={16} />
           </button>
         </form>
         <p className="account-footnote">
           There is no public account registration.{" "}
           <Link to="/">Return to the public directory</Link>
         </p>
       </div>
     </main>
 



  );
}
