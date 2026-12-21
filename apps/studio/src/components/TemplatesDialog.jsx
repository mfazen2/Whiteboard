import React, { useEffect, useRef } from 'react';
import { FileText, X } from 'lucide-react';

function TemplateWire({ id }) {
  if (id === 'blog') {
    return (
      <div className="wire wire-blog" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-col wire-hero-copy">
          <span className="wire-kicker" />
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-line wire-line-short" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-hero-photo" />
        <span className="wire-card wire-card-a" />
        <span className="wire-card wire-card-b" />
        <span className="wire-card wire-card-c" />
      </div>
    );
  }
  if (id === 'shop') {
    return (
      <div className="wire wire-shop" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-col wire-hero-copy">
          <span className="wire-kicker" />
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-hero-photo" />
        <span className="wire-product wire-product-a" />
        <span className="wire-product wire-product-b" />
        <span className="wire-product wire-product-c" />
      </div>
    );
  }
  if (id === 'portfolio') {
    return (
      <div className="wire wire-portfolio" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-canvas-plate" />
        <span className="wire-col wire-canvas-copy">
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-portrait-a" />
        <span className="wire-photo wire-square-b" />
        <span className="wire-photo wire-landscape-c" />
        <span className="wire-thumb wire-thumb-a" />
        <span className="wire-thumb wire-thumb-b" />
        <span className="wire-thumb wire-thumb-c" />
      </div>
    );
  }
  return (
    <div className="wire wire-neutral" aria-hidden="true">
      <span className="wire-bar" />
      <span className="wire-title wire-title-wide" />
      <span className="wire-line" />
      <span className="wire-line wire-line-short" />
      <span className="wire-button" />
      <span className="wire-canvas-plate wire-neutral-plate" />
      <span className="wire-chip wire-neutral-chip-a" />
      <span className="wire-chip wire-neutral-chip-b" />
      <span className="wire-chip wire-neutral-chip-c" />
      <span className="wire-feature wire-feature-a" />
      <span className="wire-feature wire-feature-b" />
      <span className="wire-feature wire-feature-c" />
    </div>
  );
}

export default function TemplatesDialog({ templates, onApply, onClose }) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="template-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="templates-dialog-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div className="template-dialog-head">
          <div className="template-dialog-copy">
            <span className="template-dialog-eyebrow">Templates</span>
            <h2 id="templates-dialog-title">Start from a structure</h2>
            <p>
              Layout skeletons in the neutral Mono theme. Applying a template replaces this site; your previous
              draft stays available with Undo.
            </p>
          </div>
          <button
            type="button"
            className="topbar-icon-button template-close"
            title="Close templates"
            aria-label="Close templates"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="template-grid">
          {templates.map((template) => (
            <article className="template-card" key={template.id} data-template-id={template.id}>
              <TemplateWire id={template.id} />
              <div className="template-card-copy">
                <div className="template-card-heading">
                  <h3>{template.name}</h3>
                  <span className="template-theme-chip">Mono</span>
                </div>
                <p className="template-tagline">{template.tagline}</p>
                <p className="template-description">{template.description}</p>
              </div>
              <div className="template-pages" aria-label={`${template.name} pages`}>
                {template.pageSummary.map((pageName, index) => (
                  <span className="template-page-chip" key={`${template.id}-${pageName}-${index}`}>
                    <FileText size={11} strokeWidth={1.9} aria-hidden="true" />
                    {pageName}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="button template-use-button"
                onClick={() => onApply(template.id)}
              >
                Use {template.name} template
              </button>
            </article>
          ))}
        </div>

        <p className="template-footnote">
          Palette, fonts, content, and layout are all editable afterwards. Nothing is locked to a template.
        </p>
      </div>
    </div>
  );
}
