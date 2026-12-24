import { Landmark, ShieldCheck } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Link to="/" className="brand footer-brand">
          <span className="brand-mark">
            <Landmark size={21} />
          </span>
          <span className="brand-copy">
            The Political Face<span>PUBLIC SERVICE, MADE VISIBLE</span>
          </span>
        </Link>
        <p>
          A public directory for India's representatives and the communities
          they serve.
        </p>
        <div className="footer-links">
          <Link to="/directory">Directory</Link>
          <Link to="/find">Find your public servant</Link>
          <a href="/#about">About the platform</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 The Political Face · An independent public directory</span>
        <span>
          <ShieldCheck size={14} /> Contributors are responsible for submitted
          information.
        </span>
      </div>
    </footer>
  );
};
