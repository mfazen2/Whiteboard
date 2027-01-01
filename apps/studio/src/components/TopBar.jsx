import React from 'react';
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  FilePlus,
  FileText,
  LayoutTemplate,
  Monitor,
  Palette,
  Pencil,
  Redo2,
  RotateCcw,
  Smartphone,
  Tablet,
  Undo2,
} from 'lucide-react';
import { getPageDisplayName } from '@whiteboard/document';
import { DEVICE_ORDER, DEVICES } from '../devices.js';

const DEVICE_ICONS = {
  desktop: Monitor,
  tablet: Tablet,
  mobile: Smartphone,
};

export default function TopBar({
  siteName,
  onRename,
  pages,
  activePageId,
  onSelectPage,
  mode,
  isPreview,
  onModeChange,
  device,
  onDeviceChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  themeActive,
  themeCanRestore,
  onTheme,
  onHome,
  onExport,
  exporting,
  onReplay,
  onNewBlank,
  onOpenTemplates,
}) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <a
          className="brand-button"
          href="/"
          title="Whiteboard home"
          aria-label="Whiteboard home"
          onClick={(event) => {
            if (event.defaultPrevented) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            onHome?.();
          }}
        >
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </span>
        </a>
        <input
          className="site-name-input"
          type="text"
          value={siteName}
          maxLength={60}
          spellCheck={false}
          aria-label="Site name"
          title="Site name"
          onChange={(event) => onRename(event.target.value)}
        />
        <button
          type="button"
          className="topbar-icon-button"
          title="New blank site"
          aria-label="New blank site"
          onClick={onNewBlank}
        >
          <FilePlus size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <span className="topbar-divider" aria-hidden="true" />
        <div
          className={`page-switcher${isPreview ? ' is-disabled' : ''}`}
          title={isPreview ? 'Exit preview to switch pages' : 'Switch page'}
        >
          <FileText size={15} strokeWidth={1.8} aria-hidden="true" />
          <select
            className="page-switcher-select"
            value={activePageId}
            disabled={isPreview}
            aria-label="Current page"
            title={isPreview ? 'Exit preview to switch pages' : 'Switch page'}
            onChange={(event) => onSelectPage(event.target.value)}
          >
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {getPageDisplayName(page)}
              </option>
            ))}
          </select>
          <ChevronDown size={14} strokeWidth={2} className="page-switcher-chevron" aria-hidden="true" />
        </div>
        <button
          type="button"
          className="topbar-icon-button"
          title={isPreview ? 'Exit preview to browse templates' : 'Browse templates'}
          aria-label="Browse templates"
          disabled={isPreview}
          onClick={onOpenTemplates}
        >
          <LayoutTemplate size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <span className="save-state" title="This draft is saved in this browser">
          <Check size={12} strokeWidth={2} aria-hidden="true" />
          Saved locally
        </span>
      </div>

      <div className="topbar-center">
        <div className="topbar-segmented" role="group" aria-label="Preview width">
          {DEVICE_ORDER.map((id) => {
            const config = DEVICES[id];
            const Icon = DEVICE_ICONS[id];
            return (
              <button
                key={id}
                type="button"
                className={`topbar-segment topbar-device${device === id ? ' is-active' : ''}`}
                aria-pressed={device === id}
                aria-label={`${config.label} · ${config.width} pixels`}
                title={`${config.label} · ${config.width} px`}
                onClick={() => onDeviceChange(id)}
              >
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-group" role="group" aria-label="History">
          <button
            type="button"
            className="topbar-icon-button"
            title="Undo (Ctrl/⌘ Z)"
            aria-label="Undo"
            disabled={isPreview || !canUndo}
            onClick={onUndo}
          >
            <Undo2 size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="topbar-icon-button"
            title="Redo (Ctrl/⌘ Shift Z)"
            aria-label="Redo"
            disabled={isPreview || !canRedo}
            onClick={onRedo}
          >
            <Redo2 size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <span className="topbar-divider" aria-hidden="true" />

        <button
          type="button"
          className={`topbar-button topbar-theme${themeActive ? ' is-active' : ''}`}
          aria-pressed={themeActive}
          title={themeActive ? (themeCanRestore ? 'Back to the last selected element' : 'Edit site theme') : 'Edit site theme'}
          onClick={onTheme}
        >
          <Palette size={15} strokeWidth={1.8} aria-hidden="true" />
          Theme
        </button>

        <div className="topbar-segmented" role="group" aria-label="Canvas mode">
          <button
            type="button"
            className={`topbar-segment topbar-mode${mode === 'edit' ? ' is-active' : ''}`}
            aria-pressed={mode === 'edit'}
            title="Edit the page"
            onClick={() => onModeChange('edit')}
          >
            <Pencil size={14} strokeWidth={1.8} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            className={`topbar-segment topbar-mode${mode === 'preview' ? ' is-active' : ''}`}
            aria-pressed={mode === 'preview'}
            title="Preview the page without editing"
            onClick={() => onModeChange('preview')}
          >
            <Eye size={14} strokeWidth={1.8} aria-hidden="true" />
            Preview
          </button>
        </div>

        {isPreview ? (
          <button
            type="button"
            className="topbar-icon-button topbar-replay"
            title="Replay animations"
            aria-label="Replay animations"
            onClick={onReplay}
          >
            <RotateCcw size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          className="topbar-button topbar-export"
          title="Download this page as a standalone HTML file"
          onClick={onExport}
          disabled={exporting}
        >
          <Download size={15} strokeWidth={1.9} aria-hidden="true" />
          {exporting ? 'Exporting…' : 'Export HTML'}
        </button>
      </div>
    </header>
  );
}
