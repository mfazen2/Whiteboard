import React from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { PublicFooter, PublicLink, PublicNav, studioHrefFor } from './PublicChrome.jsx';

export default function NotFoundPage({ collection, onNavigate }) {
  const studioHref = studioHrefFor(collection);
  return (
    <div className="public-page notfound-page">
      <PublicNav active="" collection={collection} onNavigate={onNavigate} />
      <main className="public-container notfound-main">
        <span className="public-eyebrow">404</span>
        <h1>This page wandered off.</h1>
        <p>The address does not match a page in Whiteboard. Head home, open your profile, or jump back into the studio.</p>
        <div className="notfound-actions">
          <PublicLink href="/" onNavigate={onNavigate} className="public-button public-button-primary public-button-lg">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Back to home
          </PublicLink>
          <PublicLink href="/profile" onNavigate={onNavigate} className="public-button public-button-secondary public-button-lg">
            Your websites
          </PublicLink>
          <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-secondary public-button-lg">
            Open studio
            <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
          </PublicLink>
        </div>
      </main>
      <PublicFooter collection={collection} onNavigate={onNavigate} />
    </div>
  );
}
