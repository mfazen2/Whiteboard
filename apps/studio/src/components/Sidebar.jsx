import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  FileText,
  GripVertical,
  Layers,
  LayoutTemplate,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  COMPONENT_DEFS,
  PALETTE_GROUPS,
  getNodeLabel,
  getPageDisplayName,
  isHomePage,
  normalizePagePath,
} from '@whiteboard/document';
import { NodeIcon } from './icons.jsx';

function flattenLayers(nodes, depth, rows) {
  for (const node of nodes ?? []) {
    rows.push({ node, depth });
    if (node.children?.length) flattenLayers(node.children, depth + 1, rows);
  }
  return rows;
}

function PageSettings({
  page,
  pages,
  disabled,
  onRenamePage,
  onChangePagePath,
  onDuplicatePage,
  onDeletePage,
}) {
  const isHome = isHomePage(page);
  const [pathDraft, setPathDraft] = useState(page.path);
  const [pathError, setPathError] = useState('');

  useEffect(() => {
    setPathDraft(page.path);
    setPathError('');
  }, [page.id, page.path]);

  function applyPath() {
    if (isHome) return;
    const normalized = normalizePagePath(pathDraft);
    if (!normalized) {
      setPathError('Use lowercase letters, numbers, hyphens, and slashes.');
      return;
    }
    if (normalized === '/') {
      setPathError('The / path belongs to the home page.');
      return;
    }
    if (pages.some((candidate) => candidate.id !== page.id && candidate.path === normalized)) {
      setPathError(`Another page already uses ${normalized}.`);
      return;
    }
    if (normalized === page.path) {
      setPathDraft(normalized);
      setPathError('');
      return;
    }
    const applied = onChangePagePath(page.id, normalized);
    if (applied) {
      setPathDraft(normalized);
      setPathError('');
    }
  }

  return (
    <div className="page-settings">
      <label className="field">
        <span className="field-label">Page name</span>
        <input
          className="input"
          type="text"
          value={page.name}
          maxLength={60}
          spellCheck={false}
          aria-label="Page name"
          disabled={disabled}
          onChange={(event) => onRenamePage(page.id, event.target.value)}
          onBlur={() => onRenamePage(page.id, getPageDisplayName(page))}
        />
      </label>

      {isHome ? (
        <div className="field">
          <div className="field-label-row">
            <span className="field-label">Path</span>
            <span className="field-hint">Home page</span>
          </div>
          <div className="page-path-fixed">
            <code>/</code>
            <span>Links to / always open this page.</span>
          </div>
        </div>
      ) : (
        <div className="field">
          <label className="field-label" htmlFor={`page-path-${page.id}`}>
            Path
          </label>
          <div className="page-path-row">
            <input
              id={`page-path-${page.id}`}
              className="input page-path-input"
              type="text"
              value={pathDraft}
              spellCheck={false}
              autoComplete="off"
              aria-label="Page path"
              disabled={disabled}
              onChange={(event) => {
                setPathDraft(event.target.value);
                if (pathError) setPathError('');
              }}
              onBlur={applyPath}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  event.currentTarget.blur();
                } else if (event.key === 'Escape') {
                  setPathDraft(page.path);
                  setPathError('');
                  event.currentTarget.blur();
                }
              }}
            />
            <button
              type="button"
              className="button button-secondary page-path-apply"
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={applyPath}
            >
              Apply
            </button>
          </div>
          {pathError ? (
            <p className="field-error" role="alert">
              {pathError}
            </p>
          ) : (
            <p className="helper-text">Buttons linked to the old path update automatically.</p>
          )}
        </div>
      )}

      <div className="page-settings-actions">
        <button
          type="button"
          className="page-action-button"
          disabled={disabled}
          title="Duplicate this page"
          onClick={() => onDuplicatePage(page.id)}
        >
          <Copy size={13} strokeWidth={1.9} aria-hidden="true" />
          Duplicate
        </button>
        <button
          type="button"
          className="page-action-button page-action-danger"
          disabled={disabled || isHome}
          title={isHome ? 'The home page cannot be deleted' : 'Delete this page'}
          onClick={() => onDeletePage(page.id)}
        >
          <Trash2 size={14} strokeWidth={1.9} aria-hidden="true" />
          Delete
        </button>
      </div>
    </div>
  );
}

export default function Sidebar({
  tab,
  onTabChange,
  doc,
  disabled,
  selectedId,
  onSelectNode,
  onPalettePointerDown,
  onPaletteClick,
  layerActions,
  onLayerAction,
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onRenamePage,
  onChangePagePath,
  onDuplicatePage,
  onDeletePage,
  onOpenTemplates,
}) {
  const listRef = useRef(null);

  useEffect(() => {
    if (tab !== 'layers' || !selectedId) return;
    const container = listRef.current;
    const row = container?.querySelector('[data-layer-selected="true"]');
    if (row && typeof row.scrollIntoView === 'function') {
      row.scrollIntoView({ block: 'nearest' });
    }
  }, [tab, selectedId]);

  const rows = flattenLayers(doc.root.children, 0, []);

  return (
    <aside className="sidebar" aria-label="Blocks, layers, and pages">
      <div className="sidebar-tabs" role="tablist" aria-label="Sidebar panels">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'add'}
          className={`sidebar-tab${tab === 'add' ? ' is-active' : ''}`}
          onClick={() => onTabChange('add')}
        >
          <Plus size={15} strokeWidth={2} aria-hidden="true" />
          Add
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'layers'}
          className={`sidebar-tab${tab === 'layers' ? ' is-active' : ''}`}
          onClick={() => onTabChange('layers')}
        >
          <Layers size={15} strokeWidth={1.9} aria-hidden="true" />
          Layers
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'pages'}
          className={`sidebar-tab${tab === 'pages' ? ' is-active' : ''}`}
          onClick={() => onTabChange('pages')}
        >
          <FileText size={15} strokeWidth={1.9} aria-hidden="true" />
          Pages
        </button>
      </div>

      {tab === 'add' ? (
        <div className="panel-scroll" role="tabpanel" aria-label="Add blocks">
          <p className="panel-intro">Drag a block onto the canvas, or click one to add it to the current selection.</p>
          {PALETTE_GROUPS.map((group) => (
            <section className="palette-group" key={group.id}>
              <h3 className="panel-heading">{group.label}</h3>
              <div className="palette-list">
                {group.types.map((type) => {
                  const def = COMPONENT_DEFS[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      className="palette-item"
                      disabled={disabled}
                      title={`Drag or click to add ${def.label}`}
                      onPointerDown={(event) => onPalettePointerDown(event, type)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onPaletteClick(type);
                        }
                      }}
                    >
                      <span className="palette-icon">
                        <NodeIcon type={type} size={16} />
                      </span>
                      <span className="palette-copy">
                        <span className="palette-label">{def.label}</span>
                        <span className="palette-description">{def.description}</span>
                      </span>
                      <GripVertical className="palette-grip" size={14} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {tab === 'layers' ? (
        <div className="layers-panel" role="tabpanel" aria-label="Layers">
          <div className="layer-toolbar" role="toolbar" aria-label="Selected layer actions">
            <button
              type="button"
              className="layer-action"
              title="Move layer up"
              aria-label="Move layer up"
              disabled={disabled || !layerActions.canMoveUp}
              onClick={() => onLayerAction('up')}
            >
              <ArrowUp size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="layer-action"
              title="Move layer down"
              aria-label="Move layer down"
              disabled={disabled || !layerActions.canMoveDown}
              onClick={() => onLayerAction('down')}
            >
              <ArrowDown size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <span className="layer-action-divider" aria-hidden="true" />
            <button
              type="button"
              className="layer-action"
              title="Outdent layer"
              aria-label="Outdent layer"
              disabled={disabled || !layerActions.canOutdent}
              onClick={() => onLayerAction('outdent')}
            >
              <ArrowLeft size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="layer-action"
              title="Indent into previous layer"
              aria-label="Indent into previous layer"
              disabled={disabled || !layerActions.canIndent}
              onClick={() => onLayerAction('indent')}
            >
              <ArrowRight size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <span className="layer-action-divider" aria-hidden="true" />
            <button
              type="button"
              className="layer-action"
              title="Duplicate layer (Ctrl/⌘ D)"
              aria-label="Duplicate layer"
              disabled={disabled || !layerActions.canDuplicate}
              onClick={() => onLayerAction('duplicate')}
            >
              <Copy size={14} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="layer-action layer-action-danger"
              title="Delete layer (Delete)"
              aria-label="Delete layer"
              disabled={disabled || !layerActions.canDelete}
              onClick={() => onLayerAction('delete')}
            >
              <Trash2 size={15} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>

          <div className="layer-list" ref={listRef}>
            {rows.length === 0 ? (
              <div className="layers-empty">
                <span className="layers-empty-title">No layers yet</span>
                <span>Add a section or free canvas from the Add tab to begin.</span>
              </div>
            ) : (
              rows.map(({ node, depth }) => {
                const selected = node.id === selectedId;
                const label = getNodeLabel(node);
                return (
                  <button
                    key={node.id}
                    type="button"
                    data-layer-selected={selected ? 'true' : 'false'}
                    className={`layer-row${selected ? ' is-selected' : ''}`}
                    style={{ paddingLeft: 10 + Math.min(depth, 8) * 14 }}
                    aria-pressed={selected}
                    title={label}
                    onClick={() => onSelectNode(node.id)}
                  >
                    <NodeIcon type={node.type} size={14} className="layer-icon" />
                    <span className="layer-label">{label}</span>
                    {node.placement ? (
                      <span className="layer-tag" title="Positioned freely on a canvas">
                        free
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
          <p className="layers-footnote">Layer order is reading order, including how a free canvas stacks on smaller screens.</p>
        </div>
      ) : null}

      {tab === 'pages' ? (
        <div className="pages-panel" role="tabpanel" aria-label="Pages">
          <div className="pages-toolbar">
            <button
              type="button"
              className="button button-secondary pages-toolbar-button"
              disabled={disabled}
              title="Add a new empty page"
              onClick={onAddPage}
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              Add page
            </button>
            <button
              type="button"
              className="button button-secondary pages-toolbar-button"
              disabled={disabled}
              title="Browse templates"
              onClick={onOpenTemplates}
            >
              <LayoutTemplate size={14} strokeWidth={1.8} aria-hidden="true" />
              Templates
            </button>
          </div>

          <div className="pages-list">
            {pages.map((page) => {
              const active = page.id === activePageId;
              const home = isHomePage(page);
              const displayName = getPageDisplayName(page);
              return (
                <div key={page.id} className={`page-card${active ? ' is-selected' : ''}`}>
                  <button
                    type="button"
                    className="page-card-main"
                    aria-pressed={active}
                    disabled={disabled}
                    title={active ? `Editing ${displayName}` : `Open ${displayName}`}
                    onClick={() => onSelectPage(page.id)}
                  >
                    <span className="page-card-icon">
                      <FileText size={15} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="page-card-copy">
                      <span className="page-card-name">{displayName}</span>
                      <span className="page-card-path">{page.path}</span>
                    </span>
                    {home ? <span className="page-home-badge">Home</span> : null}
                  </button>
                  {active ? (
                    <PageSettings
                      page={page}
                      pages={pages}
                      disabled={disabled}
                      onRenamePage={onRenamePage}
                      onChangePagePath={onChangePagePath}
                      onDuplicatePage={onDuplicatePage}
                      onDeletePage={onDeletePage}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          <p className="pages-footnote">The page at / is home. New pages start empty; use Templates to replace this site with a full skeleton.</p>
        </div>
      ) : null}
    </aside>
  );
}
