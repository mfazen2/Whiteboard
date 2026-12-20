import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  GripVertical,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { COMPONENT_DEFS, PALETTE_GROUPS, getNodeLabel } from '@whiteboard/document';
import { NodeIcon } from './icons.jsx';

function flattenLayers(nodes, depth, rows) {
  for (const node of nodes ?? []) {
    rows.push({ node, depth });
    if (node.children?.length) flattenLayers(node.children, depth + 1, rows);
  }
  return rows;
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
    <aside className="sidebar" aria-label="Blocks and layers">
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
      ) : (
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
      )}
    </aside>
  );
}
