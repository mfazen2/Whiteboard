import React, { useEffect, useRef } from 'react';
import { FileText, X } from 'lucide-react';
import { TEMPLATES } from '@whiteboard/document';
import TemplateWire from '../components/TemplateWire.jsx';

const NEW_SITE_OPTIONS = [
  {
    id: 'blank',
    name: 'Blank site',
    tagline: 'One empty Home page',
    description:
      'Start with a clean page and no template structure. Add sections, components, and pages as you go.',
    pageSummary: ['Empty Home'],
  },
  ...TEMPLATES.map((template) => ({
    id: template.id,
    name: template.name,
    tagline: template.tagline,
    description: template.description,
    pageSummary: template.pageSummary,
  })),
];

export default function NewSiteDialog({ onSelect, onClose }) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="template-dialog new-site-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-site-dialog-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <div className="template-dialog-head">
          <div className="template-dialog-copy">
            <span className="template-dialog-eyebrow">New website</span>
            <h2 id="new-site-dialog-title">Choose a starting point</h2>
            <p>
              The new website is added to your profile collection and opens in the studio. Every page, color, and
              word can be changed afterwards.
            </p>
          </div>
          <button
            type="button"
            className="topbar-icon-button template-close"
            title="Close new website dialog"
            aria-label="Close new website dialog"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </div>

        <div className="template-grid">
          {NEW_SITE_OPTIONS.map((option) => (
            <article className="template-card" key={option.id} data-template-id={option.id}>
              <TemplateWire id={option.id} />
              <div className="template-card-copy">
                <div className="template-card-heading">
                  <h3>{option.name}</h3>
                  <span className="template-theme-chip">{option.id === 'blank' ? 'Empty' : 'Mono'}</span>
                </div>
                <p className="template-tagline">{option.tagline}</p>
                <p className="template-description">{option.description}</p>
              </div>
              <div className="template-pages" aria-label={`${option.name} pages`}>
                {option.pageSummary.map((pageName, index) => (
                  <span className="template-page-chip" key={`${option.id}-${pageName}-${index}`}>
                    <FileText size={11} strokeWidth={1.9} aria-hidden="true" />
                    {pageName}
                  </span>
                ))}
              </div>
              <button
                type="button"
                className="button template-use-button"
                aria-label={`Create ${option.name}`}
                onClick={() => onSelect(option.id)}
              >
                Create {option.name}
              </button>
            </article>
          ))}
        </div>

        <p className="template-footnote">
          New websites are saved in this browser alongside your existing sites.
        </p>
      </div>
    </div>
  );
}
