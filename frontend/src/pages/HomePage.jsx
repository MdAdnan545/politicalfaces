import React from 'react'

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpenText, Check, ChevronDown,
  CircleHelp, Compass, Heart, Landmark, MapPin, Menu, MessageCircle, Search, Share2, ShieldCheck,
  Sparkles, Users, X,
} from 'lucide-react';

export const HomePage = () => {
  return (
    




function HomePage() {
  const representatives = usePublicData('representatives');
  const posts = usePublicData('posts');
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const featured = representatives.items.slice(0, 3);
  const goToSearch = (event) => { event.preventDefault(); navigate(`/directory${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`); };
  return <main>
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-line" /> A clearer view of public service</div>
          <h1>Meet the peoples<br />behind <span>public service.</span></h1>
          <p>Discover your representatives, follow the work happening in your community, and find the public servants who serve you.</p>
          <form className="hero-search" onSubmit={goToSearch}>
            <Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a name, place or public office" aria-label="Search a name, place or public office" />
            <button type="submit" aria-label="Search"><ArrowRight size={19} /></button>
          </form>
          <div className="hero-links"><Link to="/directory">Explore the directory <ArrowUpRight size={15} /></Link><span>Open to everyone · No account needed</span></div>
        </div>
        <div className="hero-visual">
          <div className="hero-visual-top"><span><span className="live-dot" /> INDIA, IN FOCUS</span><span>01 — 36</span></div>
          <div className="india-art" aria-label="Illustration of India's map">
            <svg viewBox="0 0 310 350" role="img" aria-labelledby="india-map-title">
              <title id="india-map-title">Illustration of India with public service locations</title>
              <defs><linearGradient id="landGradient" x1="0" x2="1" y1="0" y2="1"><stop offset="0%" stopColor="#dfe9dc" /><stop offset="100%" stopColor="#c5d6c6" /></linearGradient></defs>
              <path className="india-silhouette" d="M75 26 113 37 135 28 158 45 183 39 202 58 230 56 246 77 236 96 256 115 241 140 252 158 230 179 221 202 204 222 196 248 180 266 168 292 153 319 140 295 130 271 112 248 105 225 83 208 75 185 54 170 63 148 45 129 60 111 53 89 66 74 59 51Z" fill="url(#landGradient)" />
              <path className="india-border" d="M75 26 113 37 135 28 158 45 183 39 202 58 230 56 246 77 236 96 256 115 241 140 252 158 230 179 221 202 204 222 196 248 180 266 168 292 153 319 140 295 130 271 112 248 105 225 83 208 75 185 54 170 63 148 45 129 60 111 53 89 66 74 59 51Z" />
              <path className="coastline" d="M93 60 119 74 140 64 160 80 188 73 210 88M76 104 102 118 130 108 153 126 183 116 214 129M68 148 101 160 126 148 155 167 192 155 229 166M83 190 111 181 140 199 167 185 208 198M111 228 136 216 160 237 188 224M130 265 153 250 177 267" />
              <circle className="map-pulse" cx="156" cy="155" r="13" /><circle className="map-point" cx="156" cy="155" r="4" />
              <circle className="map-point point-secondary" cx="112" cy="210" r="4" /><circle className="map-point point-secondary" cx="198" cy="112" r="4" /><circle className="map-point point-secondary" cx="177" cy="244" r="4" />
            </svg>
            <span className="map-label label-west">MAHARASHTRA</span><span className="map-label label-north">DELHI</span><span className="map-label label-south">KERALA</span>
            <div className="map-caption"><span className="caption-dot" /> Your community, in view</div>
          </div>
          <div className="hero-visual-bottom"><span>36 STATES & UNION TERRITORIES</span><span>EXPLORE THE MAP <ArrowDown size={13} /></span></div>
        </div>
        <div className="hero-index">THE PEOPLE'S DIRECTORY <span>EST. 2025</span></div>
      </div>
    </section>

    <section className="stats-strip">
      <div><strong>36</strong><span>States & union territories</span></div><i />
      <div><strong>Every level</strong><span>From Parliament to your ward</span></div><i />
      <div><strong>Public first</strong><span>Open access, no sign-in</span></div><i />
      <div className="stats-note"><ShieldCheck size={19} /><span>Illustrative records only.<br />No official information is verified.</span></div>
    </section>

    <section className="content-section featured-section">
      <SectionTitle eyebrow="A place to start" title="People serving communities" action="View all representatives" />
      {representatives.loading || representatives.error ? <StatusMessage loading={representatives.loading} error={representatives.error} /> :
        <div className="people-grid">{featured.map((person) => <RepresentativeCard key={person.id} person={person} />)}</div>}
    </section>

    <section className="find-band">
      <div className="find-band-graphic"><Compass size={48} strokeWidth={1.2} /><span className="compass-orbit orbit-one" /><span className="compass-orbit orbit-two" /></div>
      <div><p className="eyebrow">YOUR AREA, YOUR REPRESENTATIVES</p><h2>Start with where you live.</h2><p>Move from state to district and local area to discover the people serving your community.</p></div>
      <Link to="/find" className="button button-light">Find your public servant <ArrowRight size={17} /></Link>
    </section>

    <section className="content-section updates-section">
      <SectionTitle eyebrow="From the ground up" title="Public service, in action" action="More community updates" to="/directory#updates" />
      {posts.loading || posts.error ? <StatusMessage loading={posts.loading} error={posts.error} /> :
        posts.items.length ? <div className="posts-grid">{posts.items.slice(0, 3).map((post, index) => <PostCard key={post.id} post={post} index={index} />)}</div> : <p className="status-message">No approved community updates yet.</p>}
    </section>

    <section className="join-strip" id="about">
      <div className="join-icon"><Users size={25} /></div><div><p className="eyebrow">FOR PUBLIC REPRESENTATIVES</p><h2>Make your public work easier to find.</h2><p>Accounts are invitation-only. Contact the platform team to request an invitation.</p></div>
      <div className="invitation-note"><ShieldCheck size={18} /><span>Already invited?<br /><strong>Use the private link in your invitation.</strong></span></div>
    </section>
    <section className="disclaimer-band"><CircleHelp size={17} /><p>Profiles and updates are provided by their respective contributors. Information is shown as submitted and remains the responsibility of the individual.</p></section>
  </main>;
}


  )
}
