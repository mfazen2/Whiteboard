import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  FileText,
  Globe,
  Info,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { buildSitePreviewHtml } from '../previewHtml.js';
import {
  PROFILE_LIMITS,
  createSiteFromTemplate,
  deleteSite,
  duplicateSite,
  updateProfile,
  validateProfileDraft,
} from '../siteStore.js';
import NewSiteDialog from './NewSiteDialog.jsx';
import { PublicFooter, PublicNav, getInitials } from './PublicChrome.jsx';

function formatUpdated(timestamp) {
  const elapsed = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function SitePreview({ site }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0.26);
  const html = useMemo(() => buildSitePreviewHtml(site.project), [site.project]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(width / 1280);
    };
    update();
    let observer = null;
    if ('ResizeObserver' in window) {
      observer = new ResizeObserver(update);
      observer.observe(el);
    }
    window.addEventListener('resize', update);
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div className="site-card-preview" ref={containerRef}>
      <iframe
        title={`${site.name} preview`}
        srcDoc={html}
        sandbox=""
        tabIndex={-1}
        aria-hidden="true"
        loading="lazy"
        style={{ width: 1280, height: 800, transform: `scale(${scale})` }}
      />
    </div>
  );
}

function SiteCard({ site, canDelete, onOpen, onDuplicate, onDelete }) {
  const pages = site.project.pages;
  const shownPages = pages.slice(0, 4);
  const remaining = pages.length - shownPages.length;

  return (
    <article className="site-card" data-site-id={site.id}>
      <SitePreview site={site} />
      <div className="site-card-body">
        <div className="site-card-heading">
          <div>
            <h3>{site.name}</h3>
            <p className="site-card-meta">
              {pages.length === 1 ? '1 page' : `${pages.length} pages`} · Updated {formatUpdated(site.updatedAt)}
            </p>
          </div>
        </div>

        <div className="site-card-pages" aria-label={`${site.name} pages`}>
          {shownPages.map((page) => (
            <span className="site-page-chip" key={page.id}>
              {page.name}
            </span>
          ))}
          {remaining > 0 ? <span className="site-page-chip site-page-chip-more">+{remaining}</span> : null}
        </div>

        <div className="site-card-actions">
          <button
            type="button"
            className="public-button public-button-primary public-button-sm site-card-open"
            aria-label={`Open ${site.name}`}
            onClick={onOpen}
          >
            Open site
            <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="site-icon-button"
            title={`Duplicate ${site.name}`}
            aria-label={`Duplicate ${site.name}`}
            onClick={onDuplicate}
          >
            <Copy size={15} strokeWidth={1.9} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="site-icon-button site-icon-danger"
            title={canDelete ? `Delete ${site.name}` : 'Keep at least one website in your profile'}
            aria-label={`Delete ${site.name}`}
            disabled={!canDelete}
            onClick={onDelete}
          >
            <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ProfilePage({ collection, onCollectionChange, onNavigate }) {
  const profile = collection.profile;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: profile.name, handle: profile.handle, bio: profile.bio, location: profile.location });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [newSiteOpen, setNewSiteOpen] = useState(false);

  const sortedSites = [...collection.sites].sort((a, b) => b.updatedAt - a.updatedAt);
  const totalPages = collection.sites.reduce((sum, site) => sum + site.project.pages.length, 0);
  const canDelete = collection.sites.length > 1;

  function startEditing() {
    setDraft({ name: profile.name, handle: profile.handle, bio: profile.bio, location: profile.location });
    setErrors({});
    setNotice(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setErrors({});
  }

  function handleSaveProfile(event) {
    event.preventDefault();
    const result = validateProfileDraft(draft);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    const updated = updateProfile(result.value);
    onCollectionChange(updated.collection);
    setEditing(false);
    setErrors({});
    setNotice({ tone: 'success', text: 'Profile saved.' });
  }

  function handleCreateSite(templateId) {
    const result = createSiteFromTemplate(templateId);
    onCollectionChange(result.collection);
    setNewSiteOpen(false);
    onNavigate(`/studio?site=${encodeURIComponent(result.siteId)}`);
  }

  function handleDuplicate(site) {
    const result = duplicateSite(site.id);
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error });
      return;
    }
    onCollectionChange(result.collection);
    setNotice({ tone: 'success', text: `Duplicated “${site.name}” as “${result.site.name}”.` });
  }

  function handleDelete(site) {
    if (!canDelete) {
      setNotice({ tone: 'error', text: 'Keep at least one website in your profile.' });
      return;
    }
    const confirmed = window.confirm(`Delete “${site.name}”? Its pages will be removed from this browser.`);
    if (!confirmed) return;
    const result = deleteSite(site.id);
    if (!result.ok) {
      setNotice({ tone: 'error', text: result.error });
      return;
    }
    onCollectionChange(result.collection);
    setNotice({ tone: 'success', text: `Deleted “${site.name}”.` });
  }

  return (
    <div className="public-page profile-page">
      <PublicNav active="profile" collection={collection} onNavigate={onNavigate} />

      <main className="public-container profile-main">
        <section className="profile-header-card" aria-labelledby="profile-name">
          <div className="profile-avatar" aria-hidden="true">
            {getInitials(profile.name)}
          </div>

          <div className="profile-identity">
            {editing ? (
              <form className="profile-form" onSubmit={handleSaveProfile} noValidate>
                <div className="profile-form-heading">
                  <span className="public-eyebrow">Edit profile</span>
                  <h1 id="profile-name">Your details</h1>
                  <p>This is what visitors see at the top of your profile page.</p>
                </div>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span className="profile-field-label">Display name</span>
                    <input
                      className={`profile-input${errors.name ? ' has-error' : ''}`}
                      type="text"
                      value={draft.name}
                      maxLength={PROFILE_LIMITS.name}
                      autoComplete="name"
                      aria-label="Display name"
                      aria-invalid={Boolean(errors.name)}
                      onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                    />
                    {errors.name ? (
                      <span className="profile-error" role="alert">
                        {errors.name}
                      </span>
                    ) : null}
                  </label>

                  <label className="profile-field">
                    <span className="profile-field-label">Handle</span>
                    <span className="profile-handle-input">
                      <span aria-hidden="true">@</span>
                      <input
                        className={`profile-input${errors.handle ? ' has-error' : ''}`}
                        type="text"
                        value={draft.handle}
                        maxLength={PROFILE_LIMITS.handle}
                        autoComplete="username"
                        spellCheck={false}
                        aria-label="Handle"
                        aria-invalid={Boolean(errors.handle)}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, handle: event.target.value.replace(/^@+/, '') }))
                        }
                      />
                    </span>
                    {errors.handle ? (
                      <span className="profile-error" role="alert">
                        {errors.handle}
                      </span>
                    ) : (
                      <span className="profile-field-hint">Lowercase letters, numbers, dots, dashes, or underscores.</span>
                    )}
                  </label>

                  <label className="profile-field profile-field-wide">
                    <span className="profile-field-label">
                      Bio <em>{draft.bio.length}/{PROFILE_LIMITS.bio}</em>
                    </span>
                    <textarea
                      className={`profile-input profile-textarea${errors.bio ? ' has-error' : ''}`}
                      rows={3}
                      value={draft.bio}
                      maxLength={PROFILE_LIMITS.bio}
                      aria-label="Bio"
                      aria-invalid={Boolean(errors.bio)}
                      onChange={(event) => setDraft((current) => ({ ...current, bio: event.target.value }))}
                    />
                    {errors.bio ? (
                      <span className="profile-error" role="alert">
                        {errors.bio}
                      </span>
                    ) : null}
                  </label>

                  <label className="profile-field profile-field-wide">
                    <span className="profile-field-label">Location</span>
                    <input
                      className={`profile-input${errors.location ? ' has-error' : ''}`}
                      type="text"
                      value={draft.location}
                      maxLength={PROFILE_LIMITS.location}
                      placeholder="City, coast, or studio name"
                      autoComplete="address-level2"
                      aria-label="Location"
                      aria-invalid={Boolean(errors.location)}
                      onChange={(event) => setDraft((current) => ({ ...current, location: event.target.value }))}
                    />
                    {errors.location ? (
                      <span className="profile-error" role="alert">
                        {errors.location}
                      </span>
                    ) : null}
                  </label>
                </div>

                <div className="profile-form-actions">
                  <button type="submit" className="public-button public-button-primary">
                    Save profile
                  </button>
                  <button type="button" className="public-button public-button-secondary" onClick={cancelEditing}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="profile-heading-row">
                  <div>
                    <span className="public-eyebrow">Profile</span>
                    <h1 id="profile-name">{profile.name}</h1>
                    <p className="profile-handle">@{profile.handle}</p>
                  </div>
                  <button type="button" className="public-button public-button-secondary" onClick={startEditing}>
                    <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
                    Edit profile
                  </button>
                </div>
                <p className="profile-bio">{profile.bio || 'No bio written yet.'}</p>
                <div className="profile-meta">
                  {profile.location ? (
                    <span>
                      <MapPin size={14} strokeWidth={1.9} aria-hidden="true" />
                      {profile.location}
                    </span>
                  ) : null}
                  <span>
                    <Globe size={14} strokeWidth={1.9} aria-hidden="true" />
                    {sortedSites.length} {sortedSites.length === 1 ? 'website' : 'websites'}
                  </span>
                  <span>
                    <FileText size={14} strokeWidth={1.9} aria-hidden="true" />
                    {totalPages} {totalPages === 1 ? 'page' : 'pages'} in total
                  </span>
                </div>
              </>
            )}
          </div>
        </section>

        {notice ? (
          <div className={`profile-notice${notice.tone === 'error' ? ' is-error' : ''}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
            {notice.text}
          </div>
        ) : null}

        <section className="profile-sites-section" aria-labelledby="profile-sites-title">
          <div className="profile-sites-head">
            <div className="profile-sites-copy">
              <span className="public-eyebrow">Collection</span>
              <h2 id="profile-sites-title">Your websites</h2>
              <p>Open a website to keep editing it, or start another from a quiet template.</p>
            </div>
            <button
              type="button"
              className="public-button public-button-primary public-button-lg"
              onClick={() => {
                setNotice(null);
                setNewSiteOpen(true);
              }}
            >
              <Plus size={16} strokeWidth={2} aria-hidden="true" />
              New website
            </button>
          </div>

          {sortedSites.length === 0 ? (
            <div className="profile-empty">
              <h3>No websites yet</h3>
              <p>Start with a blank page or one of the quiet templates.</p>
            </div>
          ) : (
            <div className="profile-site-grid">
              {sortedSites.map((site) => (
                <SiteCard
                  key={site.id}
                  site={site}
                  canDelete={canDelete}
                  onOpen={() => {
                    setNotice(null);
                    onNavigate(`/studio?site=${encodeURIComponent(site.id)}`);
                  }}
                  onDuplicate={() => handleDuplicate(site)}
                  onDelete={() => handleDelete(site)}
                />
              ))}
            </div>
          )}
        </section>

        <p className="profile-local-note">
          <Info size={15} strokeWidth={1.9} aria-hidden="true" />
          This is a local prototype: your profile and websites are stored only in this browser. Accounts and public
          profiles arrive with the backend.
        </p>
      </main>

      <PublicFooter collection={collection} onNavigate={onNavigate} />

      {newSiteOpen ? <NewSiteDialog onSelect={handleCreateSite} onClose={() => setNewSiteOpen(false)} /> : null}
    </div>
  );
}
