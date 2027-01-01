import React from 'react';
import { ArrowRight, ArrowUpRight, Check, FileText } from 'lucide-react';
import { PALETTES, TEMPLATES } from '@whiteboard/document';
import { getMostRecentSite } from '../siteStore.js';
import TemplateWire from '../components/TemplateWire.jsx';
import { PublicFooter, PublicLink, PublicNav, studioHrefFor } from './PublicChrome.jsx';

const SHOWCASE_TEMPLATES = ['blog', 'shop', 'portfolio'];

export default function HomePage({ collection, onNavigate }) {
  const studioHref = studioHrefFor(collection);
  const latestSite = getMostRecentSite(collection);
  const showcaseTemplates = SHOWCASE_TEMPLATES.map((id) => TEMPLATES.find((template) => template.id === id)).filter(Boolean);

  return (
    <div className="public-page">
      <PublicNav active="home" collection={collection} onNavigate={onNavigate} />

      <main>
        <section className="home-hero">
          <div className="public-container home-hero-grid">
            <div className="home-hero-copy">
              <span className="home-eyebrow">
                <span className="home-eyebrow-dot" />
                Visual website builder
              </span>
              <h1>A calmer way to build a website.</h1>
              <p className="home-hero-lede">
                Whiteboard pairs simple flow layouts with a free canvas, a neutral starting point, and colors that
                actually follow your choices. Start from a quiet template, make it yours, and export clean HTML when
                you are ready.
              </p>
              <div className="home-hero-actions">
                <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-primary public-button-lg">
                  Open studio
                  <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
                </PublicLink>
                <PublicLink href="/profile" onNavigate={onNavigate} className="public-button public-button-secondary public-button-lg">
                  See your websites
                </PublicLink>
                <PublicLink href="/about" onNavigate={onNavigate} className="home-text-link">
                  About Whiteboard
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </PublicLink>
              </div>
              <ul className="home-trust-list">
                <li>
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                  Multi-page sites
                </li>
                <li>
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                  Free canvas sections
                </li>
                <li>
                  <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                  Clean static export
                </li>
              </ul>
              <p className="home-hero-note">
                Latest in your profile: <strong>{latestSite.name}</strong>
              </p>
            </div>

            <div className="home-hero-visual">
              <div className="hero-mockup" aria-hidden="true">
                <div className="mock-window">
                  <div className="mock-topbar">
                    <span className="mock-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="mock-address">whiteboard / studio</span>
                    <span className="mock-publish">Publish</span>
                  </div>
                  <div className="mock-body">
                    <aside className="mock-side">
                      <span className="mock-side-label">Add</span>
                      <span className="mock-palette-item">
                        <i />
                        Section
                      </span>
                      <span className="mock-palette-item">
                        <i />
                        Free canvas
                      </span>
                      <span className="mock-palette-item">
                        <i />
                        Stack
                      </span>
                      <span className="mock-palette-item">
                        <i />
                        Grid
                      </span>
                      <span className="mock-side-label mock-side-label-gap">Content</span>
                      <span className="mock-palette-item">
                        <i />
                        Heading
                      </span>
                      <span className="mock-palette-item">
                        <i />
                        Text
                      </span>
                      <span className="mock-palette-item">
                        <i />
                        Image
                      </span>
                    </aside>

                    <div className="mock-stage">
                      <div className="mock-page">
                        <div className="mock-page-nav">
                          <span className="mock-brand-line" />
                          <span className="mock-nav-links">
                            <i />
                            <i />
                            <i />
                          </span>
                        </div>
                        <div className="mock-hero">
                          <div className="mock-hero-copy">
                            <span className="mock-kicker" />
                            <span className="mock-heading-line w-90" />
                            <span className="mock-heading-line w-65" />
                            <span className="mock-text-line w-100" />
                            <span className="mock-text-line w-80" />
                            <span className="mock-cta" />
                          </div>
                          <div className="mock-hero-photo" />
                        </div>
                        <div className="mock-canvas">
                          <div className="mock-canvas-card mock-card-a">
                            <span className="mock-mini-title" />
                            <span className="mock-mini-line w-80" />
                            <span className="mock-mini-line w-60" />
                          </div>
                          <div className="mock-canvas-card mock-card-b">
                            <span className="mock-mini-line w-70 light" />
                            <span className="mock-mini-line w-50 light" />
                          </div>
                          <div className="mock-canvas-photo" />
                        </div>
                      </div>
                    </div>

                    <aside className="mock-inspector">
                      <span className="mock-side-label">Theme</span>
                      <div className="mock-swatches">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                      <span className="mock-inspector-row" />
                      <span className="mock-inspector-row short" />
                      <span className="mock-inspector-row" />
                      <span className="mock-inspector-row short" />
                      <div className="mock-field-pair">
                        <span />
                        <span />
                      </div>
                      <div className="mock-field-pair">
                        <span />
                        <span />
                      </div>
                      <span className="mock-side-label mock-side-label-gap">Motion</span>
                      <span className="mock-inspector-row" />
                      <span className="mock-inspector-row short" />
                    </aside>
                  </div>
                </div>
                <div className="hero-mockup-badge">
                  <span className="hero-badge-dot" />
                  Live preview · Desktop, tablet, mobile
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="home-section home-bento-section">
          <div className="public-container">
            <div className="public-section-heading">
              <span className="public-eyebrow">Built with restraint</span>
              <h2>Everything a small site needs. Nothing it does not.</h2>
              <p>
                Whiteboard stays out of the way while you compose. The structure is simple, the controls are plain, and
                the result is still entirely yours.
              </p>
            </div>

            <div className="home-bento">
              <article className="home-bento-card home-bento-main">
                <div className="home-card-copy">
                  <span className="home-card-kicker">Hybrid layout</span>
                  <h3>Flow first. Canvas when you need it.</h3>
                  <p>
                    Stacks, rows, and grids keep everyday pages easy to edit and naturally responsive. Drop in a free
                    canvas when composition matters; it scales with its container and stacks cleanly on mobile.
                  </p>
                </div>
                <div className="bento-canvas-demo" aria-hidden="true">
                  <div className="bento-demo-column">
                    <span className="bento-demo-label">Flow</span>
                    <div className="bento-flow-sheet">
                      <span className="bento-line w-70 dark" />
                      <span className="bento-line w-90" />
                      <span className="bento-line w-55" />
                      <div className="bento-flow-row">
                        <span />
                        <span />
                        <span />
                      </div>
                    </div>
                  </div>
                  <div className="bento-demo-column bento-demo-column-canvas">
                    <span className="bento-demo-label">Free canvas</span>
                    <div className="bento-free-stage">
                      <div className="bento-free-card bento-free-a">
                        <span className="bento-line w-70 dark" />
                        <span className="bento-line w-90" />
                        <span className="bento-line w-60" />
                      </div>
                      <div className="bento-free-card bento-free-b">
                        <span className="bento-line w-80 light" />
                        <span className="bento-line w-55 light" />
                      </div>
                      <div className="bento-free-photo" />
                    </div>
                  </div>
                </div>
              </article>

              <div className="home-bento-side">
                <article className="home-bento-card">
                  <span className="home-card-kicker">Themes</span>
                  <h3>A palette that follows your lead.</h3>
                  <p>
                    Change the theme once and linked colors update everywhere. Custom element colors stay exactly where
                    you put them, and contrast warnings keep choices readable.
                  </p>
                  <div className="bento-palette-grid" aria-hidden="true">
                    {PALETTES.map((palette) => (
                      <span
                        key={palette.id}
                        className="bento-palette-chip"
                        style={{
                          background: `linear-gradient(90deg, ${palette.colors.background} 0 32%, ${palette.colors.primary} 32% 64%, ${palette.colors.accent} 64% 100%)`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="bento-caption">
                    {PALETTES.length} curated palettes · from crisp Mono to dark Midnight
                  </span>
                </article>

                <article className="home-bento-card">
                  <span className="home-card-kicker">Templates</span>
                  <h3>Templates that keep quiet.</h3>
                  <p>
                    Start with a neutral structure for a journal, a small storefront, or an art portfolio. No loud
                    visual identity is applied for you.
                  </p>
                  <ul className="bento-template-list">
                    {showcaseTemplates.map((template) => (
                      <li key={template.id}>
                        <span className="bento-template-name">
                          <FileText size={14} strokeWidth={1.8} aria-hidden="true" />
                          {template.name}
                        </span>
                        <span className="bento-template-count">
                          {template.pageSummary.length === 1 ? '1 page' : `${template.pageSummary.length} pages`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section className="home-section home-templates-section">
          <div className="public-container">
            <div className="public-section-heading public-section-heading-row">
              <div>
                <span className="public-eyebrow">Start from a structure</span>
                <h2>Three quiet templates, ready to make yours.</h2>
              </div>
              <PublicLink href="/profile" onNavigate={onNavigate} className="public-button public-button-secondary">
                Use a template in your profile
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </PublicLink>
            </div>

            <div className="home-template-grid">
              {showcaseTemplates.map((template) => (
                <article className="home-template-card" key={template.id}>
                  <div className="home-template-preview">
                    <TemplateWire id={template.id} />
                  </div>
                  <h3>{template.name}</h3>
                  <p>{template.tagline}.</p>
                  <div className="home-template-pages">
                    {template.pageSummary.map((pageName, index) => (
                      <span key={`${template.id}-${pageName}-${index}`}>{pageName}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-section home-steps-section">
          <div className="public-container">
            <div className="public-section-heading">
              <span className="public-eyebrow">How it works</span>
              <h2>Three small steps. No setup ceremony.</h2>
            </div>
            <ol className="home-steps">
              <li>
                <span className="home-step-number">01</span>
                <h3>Pick a starting point</h3>
                <p>Blank page, neutral starter, or a quiet template for a blog, storefront, or art portfolio.</p>
              </li>
              <li>
                <span className="home-step-number">02</span>
                <h3>Make it yours</h3>
                <p>Swap the copy, move things around, tune the theme, and add a little motion where it helps.</p>
              </li>
              <li>
                <span className="home-step-number">03</span>
                <h3>Preview and export</h3>
                <p>Check desktop, tablet, and mobile, then export clean HTML with no framework runtime attached.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="home-cta-section">
          <div className="public-container">
            <div className="home-cta-panel">
              <div>
                <span className="home-cta-eyebrow">Your corner of the web</span>
                <h2>Your next website can start small.</h2>
                <p>Open the studio for your latest site, or browse your collection and begin another.</p>
              </div>
              <div className="home-cta-actions">
                <PublicLink href={studioHref} onNavigate={onNavigate} className="public-button public-button-light public-button-lg">
                  Open studio
                  <ArrowUpRight size={17} strokeWidth={2} aria-hidden="true" />
                </PublicLink>
                <PublicLink href="/profile" onNavigate={onNavigate} className="public-button public-button-ghost-light public-button-lg">
                  View profile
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
