import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  Gauge,
  MousePointerClick,
  Palette,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { PublicFooter, PublicLink, PublicNav, studioHrefFor } from './PublicChrome.jsx';

const PRINCIPLES = [
  {
    icon: Gauge,
    title: 'Speed in the ordinary case',
    body: 'Selecting, dragging, typing, and previewing should feel immediate. The editor runs locally, and exported pages carry no framework runtime.',
  },
  {
    icon: MousePointerClick,
    title: 'Plain-spoken editing',
    body: 'Controls say what they do. Layouts start simple, and free positioning is an opt-in canvas inside a page rather than a maze of settings.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by construction',
    body: 'No arbitrary CSS or scripts. Content and styles are validated, previews run inside a locked-down sandbox, and exported pages stay clean.',
  },
  {
    icon: Palette,
    title: 'Neutral at the start',
    body: 'No visual identity is pushed onto a site. Templates are quiet structures, and color or style suggestions only appear when you ask for them.',
  },
  {
    icon: Download,
    title: 'Yours to take with you',
    body: 'Every page can be exported as clean static HTML whenever you like. Your work is not trapped inside the editor.',
  },
  {
    icon: Wallet,
    title: 'Pay only for what grows',
    body: 'Building and exporting are free. The planned model charges only when Whiteboard hosts a site or when a site makes money.',
  },
];

const AVAILABLE_TODAY = [
  'Multi-page editor with flow layouts and free-canvas sections',
  '12 curated palettes, linked theme colors, and per-element overrides',
  'Entrance and hover motion with reduced-motion support',
  'Neutral Starter, Blog, E-commerce, and Art Portfolio templates',
  'A local profile and collection for all of your websites',
  'Single-page static HTML export from the editor or the CLI',
];

const COMING_NEXT = [
  'Accounts, cloud sync, and shareable profiles',
  'Multi-page export bundles and hosted publishing on custom domains',
  'Working contact forms and a connected blog workflow',
  'Commerce through Stripe Checkout, with per-site monetization passes',
  'Team roles, billing, and version history',
];

export default function AboutPage({ collection, onNavigate }) {
  const studioHref = studioHrefFor(collection);

  return (
    <div className="public-page about-page">
      <PublicNav active="about" collection={collection} onNavigate={onNavigate} />

      <main>
        <section className="about-hero">
          <div className="public-container">
            <span className="public-eyebrow">About Whiteboard</span>
            <h1>A small, careful tool for the web.</h1>
            <p className="about-lede">
              Whiteboard is a visual website builder for the sites most people actually need to make: a personal
              corner, a journal, a portfolio, or a small store. It borrows the calm of a whiteboard and leaves out the
              ceremony.
            </p>
            <div className="about-hero-actions">
              <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-primary public-button-lg">
                Open studio
                <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
              </PublicLink>
              <PublicLink href="/profile" onNavigate={onNavigate} className="public-button public-button-secondary public-button-lg">
                View your profile
              </PublicLink>
            </div>
          </div>
        </section>

        <section className="about-section about-story">
          <div className="public-container about-story-grid">
            <div className="about-story-lead">
              <span className="public-eyebrow">The idea</span>
              <h2>Most small sites do not need a design system. They need room to think.</h2>
            </div>
            <div className="about-story-copy">
              <p>
                Website tools tend to fall into two camps. Some hand you a rigid template and a maze of settings.
                Others hand you a blank artboard and expect you to think like a front-end developer. Neither feels
                right for a writer, an artist, or someone opening a small shop.
              </p>
              <p>
                Whiteboard sits between them. Sections, stacks, rows, and grids handle the structure that makes a page
                readable. When you want to place something exactly, a free canvas lets you compose inside a section
                and still collapses into a sensible column on smaller screens.
              </p>
              <p>
                The rest follows the same restraint: a small set of palettes with linked tokens, a few motion presets
                that respect attention, and templates that stay out of the way until you choose one.
              </p>
            </div>
          </div>
        </section>

        <section className="about-section about-principles">
          <div className="public-container">
            <div className="public-section-heading">
              <span className="public-eyebrow">Principles</span>
              <h2>What we optimize for.</h2>
              <p>Six commitments shape every feature that makes it into Whiteboard — and quite a few that do not.</p>
            </div>
            <div className="about-principle-grid">
              {PRINCIPLES.map((principle) => {
                const Icon = principle.icon;
                return (
                  <article className="about-principle-card" key={principle.title}>
                    <span className="about-principle-icon">
                      <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <h3>{principle.title}</h3>
                    <p>{principle.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="about-section about-status">
          <div className="public-container">
            <div className="public-section-heading">
              <span className="public-eyebrow">Where things stand</span>
              <h2>An honest snapshot.</h2>
              <p>
                Whiteboard is an early local prototype. Here is what you can use right now and what is still on the
                workbench.
              </p>
            </div>
            <div className="about-status-grid">
              <article className="about-status-card">
                <span className="about-status-badge">Available today</span>
                <h3>In the prototype</h3>
                <ul>
                  {AVAILABLE_TODAY.map((item) => (
                    <li key={item}>
                      <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
              <article className="about-status-card about-status-card-next">
                <span className="about-status-badge">On the workbench</span>
                <h3>Coming next</h3>
                <ul>
                  {COMING_NEXT.map((item) => (
                    <li key={item}>
                      <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>
            <p className="about-status-note">
              Drafts, websites, and your profile currently live in this browser only. Nothing is uploaded to a server
              yet.
            </p>
          </div>
        </section>

        <section className="home-cta-section about-cta-section">
          <div className="public-container">
            <div className="home-cta-panel">
              <div>
                <span className="home-cta-eyebrow">Come build something small</span>
                <h2>Start with a blank page or a quiet structure.</h2>
                <p>Open the studio for your latest site, or find your collection on your profile.</p>
              </div>
              <div className="home-cta-actions">
                <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-light public-button-lg">
                  Open studio
                  <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
                </PublicLink>
                <PublicLink href="/" onNavigate={onNavigate} className="public-button public-button-ghost-light public-button-lg">
                  Back to home
                </PublicLink>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter collection={collection} onNavigate={onNavigate} />
    </div>
  );
}
