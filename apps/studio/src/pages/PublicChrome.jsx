import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getMostRecentSite } from '../siteStore.js';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'about', label: 'About', href: '/about' },
  { id: 'profile', label: 'Profile', href: '/profile' },
];

export function getInitials(name) {
  const parts = String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function studioHrefFor(collection) {
  const site = getMostRecentSite(collection);
  return `/studio?site=${encodeURIComponent(site.id)}`;
}

export function BrandMark({ className = '' }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

/** Anchor that uses client-side navigation for unmodified clicks and stays a real link otherwise. */
export function PublicLink({ href, onNavigate, className, children, ...rest }) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onNavigate?.(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function PublicNav({ active, collection, onNavigate }) {
  const profile = collection.profile;
  const studioHref = studioHrefFor(collection);

  return (
    <div className="public-nav-wrap">
      <header className="public-nav">
        <PublicLink href="/" onNavigate={onNavigate} className="public-brand" aria-label="Whiteboard home">
          <BrandMark />
          <span>Whiteboard</span>
        </PublicLink>

        <nav className="public-nav-links" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <PublicLink
              key={item.id}
              href={item.href}
              onNavigate={onNavigate}
              className={`public-nav-link${active === item.id ? ' is-active' : ''}`}
              aria-current={active === item.id ? 'page' : undefined}
            >
              {item.label}
            </PublicLink>
          ))}
        </nav>

        <div className="public-nav-actions">
          <PublicLink href="/profile" onNavigate={onNavigate} className="public-profile-chip" title="View your profile">
            <span className="public-avatar public-avatar-sm">{getInitials(profile.name)}</span>
            <span className="public-profile-chip-copy">
              <strong>{profile.name}</strong>
              <span>@{profile.handle}</span>
            </span>
          </PublicLink>
          <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-primary public-button-sm">
            Open studio
            <ArrowUpRight size={15} strokeWidth={2} aria-hidden="true" />
          </PublicLink>
        </div>
      </header>
    </div>
  );
}

export function PublicFooter({ collection, onNavigate }) {
  const studioHref = studioHrefFor(collection);
  return (
    <footer className="public-footer">
      <div className="public-container public-footer-inner">
        <div className="public-footer-brand">
          <PublicLink href="/" onNavigate={onNavigate} className="public-brand" aria-label="Whiteboard home">
            <BrandMark />
            <span>Whiteboard</span>
          </PublicLink>
          <p>A calmer way to build a website.</p>
          <span className="public-footer-note">Local prototype · drafts and profile stay in this browser.</span>
        </div>

        <div className="public-footer-columns">
          <div className="public-footer-column">
            <span className="public-footer-title">Explore</span>
            <PublicLink href="/" onNavigate={onNavigate} className="public-footer-link">
              Home
            </PublicLink>
            <PublicLink href="/about" onNavigate={onNavigate} className="public-footer-link">
              About
            </PublicLink>
            <PublicLink href="/profile" onNavigate={onNavigate} className="public-footer-link">
              Profile
            </PublicLink>
          </div>
          <div className="public-footer-column">
            <span className="public-footer-title">Build</span>
            <PublicLink href={studioHref} onNavigate={onNavigate} className="public-footer-link">
              Open studio
            </PublicLink>
            <PublicLink href="/profile" onNavigate={onNavigate} className="public-footer-link">
              Your websites
            </PublicLink>
            <PublicLink href="/profile" onNavigate={onNavigate} className="public-footer-link">
              Start from a template
            </PublicLink>
          </div>
        </div>
      </div>

      <div className="public-container public-footer-bottom">
        <span>© 2026 Whiteboard</span>
        <a href="https://github.com/mfazen2/Whiteboard" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </div>
    </footer>
  );
}
