// import React from 'react'
// import { useEffect, useRef, useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import {
//   ArrowRight,
//   Check,
//   CircleAlert,
//   } from "lucide-react";


// export const InvitationRegistrationPage = () => {
   
//       const [token] = useState(() => {
//         const fragment = new URLSearchParams(window.location.hash.slice(1));
//         const query = new URLSearchParams(window.location.search);
//         return fragment.get("token") || query.get("token") || "";
//       });
//       const invitationCheckStarted = useRef(false);
//       const [invite, setInvite] = useState(null);
//       const [password, setPassword] = useState("");
//       const [confirmPassword, setConfirmPassword] = useState("");
//       const [message, setMessage] = useState("");
//       const [error, setError] = useState("");
//       const [busy, setBusy] = useState(false);
//       const navigate = useNavigate();
    
//       useEffect(() => {
//         if (!token) {
//           setError(
//             "This invitation link is missing its token. Ask an administrator to send a new link.",
//           );
//           return;
//         }
//         window.history.replaceState(
//           null,
//           "",
//           `${window.location.pathname}${window.location.search}`,
//         );
//         if (invitationCheckStarted.current) return;
//         invitationCheckStarted.current = true;
//         apiRequest("auth/invitation", {
//           method: "POST",
//           body: JSON.stringify({ token }),
//         })
//           .then(setInvite)
//           .catch((cause) => {
//             if ([401, 403, 410].includes(cause.status)) {
//               setError(
//                 "This invitation link is invalid, expired, or has already been used. Ask an administrator to send a new invitation.",
//               );
//             } else {
//               setError(cause.message);
//             }
//           });
//       }, [token]);

//       function PageStatus({ message, error = false }) {
//       if (!message) return null;
//       return (
//         <div
//           className={error ? "form-alert form-alert-error" : "form-alert"}
//           role="status"
//         >
//           {error ? <CircleAlert size={16} /> : <Check size={16} />}
//           {message}
//         </div>
//       );
    
//       async function submit(event) {
//         event.preventDefault();
//         setError("");
//         if (password !== confirmPassword) {
//           setError("The passwords do not match.");
//           return;
//         }
//         setBusy(true);
//         try {
//           const result = await apiRequest("auth/register", {
//             method: "POST",
//             body: JSON.stringify({ token, email: invite.email, password }),
//           });
//           setMessage(result.message);
//           setPassword("");
//           setConfirmPassword("");
//         } catch (cause) {
//           setError(cause.message);
//         } finally {
//           setBusy(false);
//         }
//       }
    
//       return (
//         <main className="account-shell">
//           <div className="account-card">
//             <p className="eyebrow">PRIVATE INVITATION</p>
//             <h1>Create your account.</h1>
//             <p className="account-intro">
//               This private link is for one invited public representative. Your
//               account remains pending until an administrator reviews it.
//             </p>
//             <PageStatus message={error} error />
//             {message ? (
//               <>
//                 <PageStatus message={message} />
//                 <Link className="button button-dark account-button" to="/login">
//                   Continue to sign in <ArrowRight size={16} />
//                 </Link>
//               </>
//             ) : invite ? (
//               <form onSubmit={submit} className="account-form">
//                 <label>
//                   Email address
//                   <input value={invite.email} readOnly />
//                 </label>
//                 <label>
//                   Create password
//                   <input
//                     type="password"
//                     autoComplete="new-password"
//                     minLength="12"
//                     maxLength="72"
//                     value={password}
//                     onChange={(event) => setPassword(event.target.value)}
//                     required
//                   />
//                 </label>
//                 <label>
//                   Confirm password
//                   <input
//                     type="password"
//                     autoComplete="new-password"
//                     minLength="12"
//                     maxLength="72"
//                     value={confirmPassword}
//                     onChange={(event) => setConfirmPassword(event.target.value)}
//                     required
//                   />
//                 </label>
//                 <p className="form-help">
//                   Use at least 12 characters. Your invitation expires 7 days after
//                   it was issued and works once.
//                 </p>
//                 <button
//                   className="button button-dark account-button"
//                   disabled={busy}
//                 >
//                   {busy ? "Creating account…" : "Create account"}{" "}
//                   <ArrowRight size={16} />
//                 </button>
//               </form>
//             ) : !error ? (
//               <p className="status-message">Checking private invitation…</p>
//             ) : null}
//             <p className="account-footnote">
//               Have an account? <Link to="/login">Sign in</Link>
//             </p>
//           </div>
//         </main>
    
//   )
// }


import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
// import { apiRequest, resolveMediaUrl, useAuth } from '../auth.jsx';

// Import your apiRequest helper (adjust the path if needed)
// import { apiRequest } from "../api";
import { apiRequest } from "../auth";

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

export const InvitationRegistrationPage = () => {
  const [token] = useState(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    return fragment.get("token") || query.get("token") || "";
  });

  const invitationCheckStarted = useRef(false);
  const [invite, setInvite] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setError(
        "This invitation link is missing its token. Ask an administrator to send a new link."
      );
      return;
    }

    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`
    );

    if (invitationCheckStarted.current) return;
    invitationCheckStarted.current = true;

    apiRequest("auth/invitation", {
      method: "POST",
      body: JSON.stringify({ token }),
    })
      .then(setInvite)
      .catch((cause) => {
        if ([401, 403, 410].includes(cause.status)) {
          setError(
            "This invitation link is invalid, expired, or has already been used. Ask an administrator to send a new invitation."
          );
        } else {
          setError(cause.message);
        }
      });
  }, [token]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest("auth/register", {
        method: "POST",
        body: JSON.stringify({ token, email: invite.email, password }),
      });
      setMessage(result.message);
      setPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account-shell">
      <div className="account-card">
        <p className="eyebrow">PRIVATE INVITATION</p>
        <h1>Create your account.</h1>
        <p className="account-intro">
          This private link is for one invited public representative. Your
          account remains pending until an administrator reviews it.
        </p>

        <PageStatus message={error} error />

        {message ? (
          <>
            <PageStatus message={message} />
            <Link className="button button-dark account-button" to="/login">
              Continue to sign in <ArrowRight size={16} />
            </Link>
          </>
        ) : invite ? (
          <form onSubmit={submit} className="account-form">
            <label>
              Email address
              <input value={invite.email} readOnly />
            </label>
            <label>
              Create password
              <input
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label>
              Confirm password
              <input
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </label>
            <p className="form-help">
              Use at least 12 characters. Your invitation expires 7 days after
              it was issued and works once.
            </p>
            <button
              className="button button-dark account-button"
              disabled={busy}
            >
              {busy ? "Creating account…" : "Create account"}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
        ) : !error ? (
          <p className="status-message">Checking private invitation…</p>
        ) : null}

        <p className="account-footnote">
          Have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
};