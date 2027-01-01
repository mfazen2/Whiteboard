import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SiteRenderer } from '@whiteboard/renderer';
import { compileDocumentCss } from '@whiteboard/compiler';
import { findNode, findParent, getNodeLabel } from '@whiteboard/document';
import { canvasDims, clamp, collectSubtreeIds, isStackedCanvas, round1 } from './geometry';
import { hitNodeIdAt, resolveDrop } from './dropTargets';
import { normalizeSnapSettings, snapResize } from './snapping';
import './sandbox.css';

const ALLOWED_STUDIO_ORIGINS = (import.meta.env.VITE_STUDIO_ORIGIN || 'http://127.0.0.1:5173,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
const MIN_RESIZE_W = 32;
const MIN_RESIZE_H = 20;

function nodeElement(id) {
  return document.querySelector(`[data-node-id="${id}"]`);
}

function rectsEqual(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h && a.label === b.label && a.canResize === b.canResize;
}

function overlayStateEqual(a, b) {
  return rectsEqual(a.selected, b.selected) && rectsEqual(a.hover, b.hover);
}

function computeGrab(doc, nodeId, clientX, clientY) {
  const node = findNode(doc.root, nodeId);
  const parent = findParent(doc.root, nodeId);
  if (!node || !parent || parent.type !== 'canvas') return null;
  const el = nodeElement(parent.id);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const dims = canvasDims(parent);
  const placement = node.placement;
  if (!placement) return null;
  const scaleX = dims.width / rect.width;
  const scaleY = dims.height / rect.height;
  return {
    x: (clientX - rect.left) * scaleX - placement.x,
    y: (clientY - rect.top) * scaleY - placement.y,
  };
}

function computeResize(start, event, doc, snapSettings) {
  const dx = (event.clientX - start.startClientX) * start.scaleX;
  const dy = (event.clientY - start.startClientY) * start.scaleY;
  const { x, y, w, h } = start.placement;
  let nx = x;
  let ny = y;
  let nw = w;
  let nh = h;
  let verticalChanged = false;

  if (start.handle.includes('e')) {
    const maxW = Math.max(MIN_RESIZE_W, start.designWidth - x);
    nw = clamp(w + dx, MIN_RESIZE_W, maxW);
  }
  if (start.handle.includes('w')) {
    const right = x + w;
    const maxX = Math.max(0, right - MIN_RESIZE_W);
    nx = clamp(x + dx, 0, maxX);
    nw = right - nx;
  }
  if (start.handle.includes('s')) {
    verticalChanged = true;
    const maxH = Math.max(MIN_RESIZE_H, start.designHeight - y);
    nh = clamp(h + dy, MIN_RESIZE_H, maxH);
  }
  if (start.handle.includes('n')) {
    verticalChanged = true;
    const bottom = y + h;
    ny = clamp(y + dy, 0, Math.max(0, bottom - MIN_RESIZE_H));
    nh = bottom - ny;
  }

  const basePlacement = { x: round1(nx), y: round1(ny), w: round1(nw), h: round1(nh) };
  const canvasNode = doc ? findNode(doc.root, start.canvasId) : null;
  const snapped = canvasNode
    ? snapResize({
        canvasNode,
        excludeIds: start.excludeIds,
        settings: snapSettings,
        placement: basePlacement,
        handle: start.handle,
        shiftKey: event.shiftKey,
        minW: MIN_RESIZE_W,
        minH: MIN_RESIZE_H,
        thresholdX: 8 * start.scaleX,
        thresholdY: 8 * start.scaleY,
      })
    : { ...basePlacement, guides: [] };

  const placement = { x: round1(snapped.x), y: round1(snapped.y), w: round1(snapped.w) };
  if (verticalChanged || start.hadH) placement.h = round1(snapped.h);
  return { placement, guides: snapped.guides ?? [] };
}

function App() {
  const [doc, setDocState] = useState(null);
  const [mode, setModeState] = useState('edit');
  const [selectionId, setSelectionIdState] = useState(null);
  const [hoverId, setHoverIdState] = useState(null);
  const [overlayRects, setOverlayRects] = useState({ selected: null, hover: null });
  const [indicator, setIndicatorState] = useState(null);
  const [snapGuides, setSnapGuides] = useState([]);

  const docRef = useRef(null);
  const modeRef = useRef('edit');
  const selectionRef = useRef(null);
  const hoverRef = useRef(null);
  const overlayRectsRef = useRef({ selected: null, hover: null });
  const indicatorRef = useRef(null);
  const studioOriginRef = useRef(null);
  const nonceRef = useRef(null);
  const initializedRef = useRef(false);
  const wrapperRef = useRef(null);
  const dragRef = useRef(null);
  const resizeRef = useRef(null);
  const paletteDragRef = useRef(null);
  const gestureCounterRef = useRef(0);
  const snapSettingsRef = useRef(normalizeSnapSettings(null));
  const ioRef = useRef(null);
  const messageHandlerRef = useRef(null);
  const initHandlerRef = useRef(null);

  const css = useMemo(() => (doc ? compileDocumentCss(doc) : ''), [doc]);

  function post(type, payload = {}) {
    const origin = studioOriginRef.current;
    const nonce = nonceRef.current;
    if (!origin || !nonce) return;
    window.parent.postMessage({ source: 'whiteboard-sandbox', type, nonce, ...payload }, origin);
  }

  function setDoc(next) {
    docRef.current = next;
    setDocState(next);
  }

  function setMode(next) {
    modeRef.current = next;
    setModeState(next);
  }

  function setSelection(next, notify = false) {
    selectionRef.current = next;
    setSelectionIdState(next);
    if (notify) post('select', { nodeId: next });
  }

  function setHover(next) {
    if (hoverRef.current === next) return;
    hoverRef.current = next;
    setHoverIdState(next);
  }

  function setIndicator(next) {
    indicatorRef.current = next;
    setIndicatorState(next);
  }

  function clearTransient() {
    setIndicator(null);
    setSnapGuides([]);
    dragRef.current = null;
    resizeRef.current = null;
    paletteDragRef.current = null;
    setHover(null);
  }

  function releasePointer(pointerId) {
    try {
      const wrapper = wrapperRef.current;
      if (wrapper && wrapper.hasPointerCapture?.(pointerId)) wrapper.releasePointerCapture(pointerId);
    } catch {
      // Ignore capture release errors during teardown.
    }
  }

  // ---------------------------------------------------------------------------
  // Motion playback
  // ---------------------------------------------------------------------------

  function stopMotion() {
    if (ioRef.current) {
      ioRef.current.disconnect();
      ioRef.current = null;
    }
    const root = document.documentElement;
    root.classList.remove('motion-ready');
    for (const el of document.querySelectorAll('.sb-visible')) el.classList.remove('sb-visible');
  }

  function playMotion() {
    if (modeRef.current !== 'preview') return;
    stopMotion();
    window.scrollTo(0, 0);
    const root = document.documentElement;
    // Force a style flush so replaying restarts CSS animations.
    void root.offsetWidth;
    root.classList.add('motion-ready');

    const nodes = Array.from(document.querySelectorAll('[data-motion-trigger="scroll"]'));
    if (nodes.length === 0) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      for (const node of nodes) node.classList.add('sb-visible');
      return;
    }

    try {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('sb-visible');
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
      );
      ioRef.current = observer;
      for (const node of nodes) observer.observe(node);
    } catch {
      for (const node of nodes) node.classList.add('sb-visible');
    }
  }

  // ---------------------------------------------------------------------------
  // Overlay geometry
  // ---------------------------------------------------------------------------

  function selectedRectInfo(id) {
    if (!id || modeRef.current !== 'edit' || !docRef.current) return null;
    const node = findNode(docRef.current.root, id);
    const el = nodeElement(id);
    if (!node || !el) return null;
    const parent = findParent(docRef.current.root, id);
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left,
      y: rect.top,
      w: rect.width,
      h: rect.height,
      label: getNodeLabel(node),
      canResize: parent?.type === 'canvas' && !isStackedCanvas(parent, window.innerWidth),
    };
  }

  function refreshRects() {
    const selected = selectedRectInfo(selectionRef.current);
    let hover = null;
    if (modeRef.current === 'edit' && hoverRef.current && hoverRef.current !== selectionRef.current) {
      const el = nodeElement(hoverRef.current);
      if (el) {
        const rect = el.getBoundingClientRect();
        hover = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
      }
    }
    const next = { selected, hover };
    if (!overlayStateEqual(overlayRectsRef.current, next)) {
      overlayRectsRef.current = next;
      setOverlayRects(next);
    }
  }

  // ---------------------------------------------------------------------------
  // Messages from Whiteboard
  // ---------------------------------------------------------------------------

  initHandlerRef.current = (data, origin) => {
    if (!data?.doc?.root) return;
    studioOriginRef.current = origin;
    nonceRef.current = typeof data.nonce === 'string' && data.nonce ? data.nonce : null;
    if (!nonceRef.current) return;
    initializedRef.current = true;
    clearTransient();
    snapSettingsRef.current = normalizeSnapSettings(data.snapSettings);
    docRef.current = data.doc;
    setDocState(data.doc);
    const nextMode = data.mode === 'preview' ? 'preview' : 'edit';
    modeRef.current = nextMode;
    setModeState(nextMode);
    const selected = typeof data.selectedId === 'string' ? data.selectedId : null;
    selectionRef.current = selected;
    setSelectionIdState(selected);
    overlayRectsRef.current = { selected: null, hover: null };
    setOverlayRects({ selected: null, hover: null });
  };

  messageHandlerRef.current = (data) => {
    switch (data.type) {
      case 'doc:update': {
        if (!data.doc?.root) return;
        docRef.current = data.doc;
        setDocState(data.doc);
        if (selectionRef.current && !findNode(data.doc.root, selectionRef.current)) {
          selectionRef.current = null;
          setSelectionIdState(null);
          post('select', { nodeId: null });
        }
        if (hoverRef.current && !findNode(data.doc.root, hoverRef.current)) setHover(null);
        break;
      }
      case 'mode:set': {
        const nextMode = data.mode === 'preview' ? 'preview' : 'edit';
        if (nextMode !== modeRef.current) {
          clearTransient();
          setMode(nextMode);
        }
        break;
      }
      case 'selection:set': {
        const next = typeof data.nodeId === 'string' ? data.nodeId : null;
        if (next !== selectionRef.current) {
          selectionRef.current = next;
          setSelectionIdState(next);
        }
        break;
      }
      case 'motion:replay': {
        playMotion();
        break;
      }
      case 'snap:settings': {
        snapSettingsRef.current = normalizeSnapSettings(data.settings);
        break;
      }
      case 'palette:drag': {
        if (modeRef.current !== 'edit' || !data.active || !data.nodeType || !data.point) {
          paletteDragRef.current = null;
          setIndicator(null);
          setSnapGuides([]);
          return;
        }
        if (!docRef.current) return;
        const result = resolveDrop(docRef.current, data.point, {
          insertType: data.nodeType,
          shiftKey: Boolean(data.shiftKey),
          snapSettings: snapSettingsRef.current,
        });
        paletteDragRef.current = {
          nodeType: data.nodeType,
          point: data.point,
          shiftKey: Boolean(data.shiftKey),
        };
        setIndicator(result?.indicator ?? null);
        setSnapGuides(result?.guides ?? []);
        break;
      }
      case 'palette:drop': {
        const active = paletteDragRef.current;
        if (!active || modeRef.current !== 'edit' || !docRef.current) {
          paletteDragRef.current = null;
          setIndicator(null);
          setSnapGuides([]);
          post('drop:cancelled');
          return;
        }
        const result = resolveDrop(docRef.current, active.point, {
          insertType: active.nodeType,
          shiftKey: active.shiftKey,
          snapSettings: snapSettingsRef.current,
        });
        paletteDragRef.current = null;
        setIndicator(null);
        setSnapGuides([]);
        if (result) post('drop:insert', { nodeType: active.nodeType, target: result.target });
        else post('drop:cancelled');
        break;
      }
      case 'palette:cancel': {
        paletteDragRef.current = null;
        setIndicator(null);
        setSnapGuides([]);
        break;
      }
      default:
        break;
    }
  };

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const ready = { source: 'whiteboard-sandbox', type: 'sandbox:ready', protocol: 1 };
    // Prefer the exact (referring) Whiteboard origin so development does not post to an
    // unrelated loopback alias. Fall back to all allowed origins when no referrer is exposed.
    let candidates = ALLOWED_STUDIO_ORIGINS;
    try {
      const referrerOrigin = new URL(document.referrer).origin;
      if (ALLOWED_STUDIO_ORIGINS.includes(referrerOrigin)) candidates = [referrerOrigin];
    } catch {
      // document.referrer can be empty under strict privacy settings.
    }
    for (const origin of candidates) {
      try {
        window.parent.postMessage(ready, origin);
      } catch {
        // Ignore origins that are not valid for postMessage.
      }
    }

    const onMessage = (event) => {
      if (event.source !== window.parent) return;
      if (!ALLOWED_STUDIO_ORIGINS.includes(event.origin)) return;
      const data = event.data;
      if (!data || data.source !== 'whiteboard-studio') return;
      if (data.type === 'init') {
        initHandlerRef.current?.(data, event.origin);
        return;
      }
      if (!nonceRef.current || data.nonce !== nonceRef.current) return;
      messageHandlerRef.current?.(data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Recompute overlay rects after document, selection, mode, or hover changes.
  useLayoutEffect(() => {
    refreshRects();
  });

  // Start or stop motion whenever the mode changes.
  useEffect(() => {
    if (mode === 'preview') playMotion();
    else stopMotion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Forward editing shortcuts pressed while the canvas iframe has focus.
  useEffect(() => {
    const postShortcut = (action) => post('shortcut', { action });
    const onKeyDown = (event) => {
      const target = event.target;
      const editing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (editing || event.isComposing) return;

      if (modeRef.current === 'preview') {
        if (event.key === 'Escape') {
          event.preventDefault();
          postShortcut('exit-preview');
        }
        return;
      }

      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      let action = null;
      if (mod && key === 'z') action = event.shiftKey ? 'redo' : 'undo';
      else if (mod && key === 'y') action = 'redo';
      else if (mod && key === 'd') action = 'duplicate';
      else if (!mod && (event.key === 'Delete' || event.key === 'Backspace')) action = 'delete';
      else if (!mod && event.key === 'Escape') action = 'deselect';

      if (!action) return;
      event.preventDefault();
      postShortcut(action);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep overlay geometry in sync with resize and scroll.
  useEffect(() => {
    const onViewportChange = () => refreshRects();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, { passive: true });
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange);
    };
  });

  // Report content height to Whiteboard and keep observing layout changes.
  useEffect(() => {
    if (!doc) return undefined;

    const reportSize = () => {
      const height = Math.ceil(document.documentElement.scrollHeight);
      post('resize', { height });
    };
    const rootEl = document.querySelector('.site-root');
    let observer = null;
    if (rootEl && 'ResizeObserver' in window) {
      observer = new ResizeObserver(reportSize);
      observer.observe(rootEl);
    }
    window.addEventListener('resize', reportSize);
    reportSize();

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', reportSize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, mode]);

  // ---------------------------------------------------------------------------
  // Pointer interactions (node drags, resize handles, hover)
  // ---------------------------------------------------------------------------

  function beginResize(event, handle) {
    if (modeRef.current !== 'edit' || event.button !== 0 || !docRef.current) return;
    const id = selectionRef.current;
    if (!id) return;
    const node = findNode(docRef.current.root, id);
    const parent = findParent(docRef.current.root, id);
    if (!node || !parent || parent.type !== 'canvas' || isStackedCanvas(parent, window.innerWidth)) return;
    const selected = overlayRectsRef.current.selected;
    const canvasEl = nodeElement(parent.id);
    if (!selected || !canvasEl) return;

    event.preventDefault();
    event.stopPropagation();

    const rect = canvasEl.getBoundingClientRect();
    const dims = canvasDims(parent);
    const scaleX = dims.width / rect.width;
    const scaleY = dims.height / rect.height;
    const placement = node.placement;
    const w = placement?.w ?? round1(selected.w * scaleX);
    const h = placement?.h ?? round1(selected.h * scaleY);

    resizeRef.current = {
      nodeId: id,
      canvasId: parent.id,
      excludeIds: new Set(collectSubtreeIds(node)),
      handle,
      pointerId: event.pointerId,
      placement: { x: placement?.x ?? 0, y: placement?.y ?? 0, w, h },
      hadH: placement?.h !== undefined,
      designWidth: dims.width,
      designHeight: dims.height,
      startClientX: event.clientX,
      startClientY: event.clientY,
      scaleX,
      scaleY,
      gestureId: `gesture:resize:${id}:${++gestureCounterRef.current}`,
    };
    try {
      wrapperRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort.
    }
    dragRef.current = null;
    setHover(null);
    setIndicator(null);
    setSnapGuides([]);
  }

  function onPointerDown(event) {
    if (modeRef.current !== 'edit' || !docRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (resizeRef.current) return;

    const nodeEl = event.target.closest?.('[data-node-id]');
    if (!nodeEl || !wrapperRef.current?.contains(nodeEl)) {
      setSelection(null, true);
      setSnapGuides([]);
      return;
    }
    const id = nodeEl.getAttribute('data-node-id');
    if (!id || !findNode(docRef.current.root, id)) return;

    event.preventDefault();
    setSelection(id, true);
    setIndicator(null);
    setSnapGuides([]);
    dragRef.current = {
      nodeId: id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      grab: null,
    };
    try {
      wrapperRef.current.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort.
    }
  }

  function onPointerMove(event) {
    if (resizeRef.current) {
      const start = resizeRef.current;
      const { placement, guides } = computeResize(start, event, docRef.current, snapSettingsRef.current);
      setSnapGuides(guides);
      post('placement:update', { nodeId: start.nodeId, placement, gestureId: start.gestureId });
      return;
    }

    if (dragRef.current) {
      const drag = dragRef.current;
      if (!drag.active) {
        if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
        drag.active = true;
        drag.grab = computeGrab(docRef.current, drag.nodeId, drag.startX, drag.startY);
        setHover(null);
      }
      const result = resolveDrop(
        docRef.current,
        { x: event.clientX, y: event.clientY },
        {
          sourceId: drag.nodeId,
          grab: drag.grab,
          shiftKey: event.shiftKey,
          snapSettings: snapSettingsRef.current,
        },
      );
      drag.result = result;
      setIndicator(result?.indicator ?? null);
      setSnapGuides(result?.guides ?? []);
      return;
    }

    if (modeRef.current === 'edit') {
      const id = hitNodeIdAt({ x: event.clientX, y: event.clientY });
      setHover(id);
    }
  }

  function finishPointer(event, cancelled) {
    if (resizeRef.current) {
      const start = resizeRef.current;
      resizeRef.current = null;
      releasePointer(start.pointerId);
      setHover(null);
      setSnapGuides([]);
      return;
    }

    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    releasePointer(drag.pointerId);
    setIndicator(null);
    setSnapGuides([]);

    if (!cancelled && drag.active) {
      const result = resolveDrop(
        docRef.current,
        { x: event.clientX, y: event.clientY },
        {
          sourceId: drag.nodeId,
          grab: drag.grab,
          shiftKey: event.shiftKey,
          snapSettings: snapSettingsRef.current,
        },
      );
      setHover(null);
      if (result) post('node:drop', { nodeId: drag.nodeId, target: result.target });
    }
  }

  function onPointerUp(event) {
    finishPointer(event, false);
  }

  function onPointerCancel(event) {
    finishPointer(event, true);
  }

  function onLostPointerCapture() {
    // Losing capture without a pointerup (for example, alt-tab) ends the gesture safely.
    if (resizeRef.current) {
      resizeRef.current = null;
      setHover(null);
      setSnapGuides([]);
    }
    if (dragRef.current) {
      dragRef.current = null;
      setIndicator(null);
      setSnapGuides([]);
      setHover(null);
    }
  }

  function onPointerLeave() {
    if (!dragRef.current && !resizeRef.current) setHover(null);
  }

  function onClickCapture(event) {
    const anchor = event.target.closest?.('a');
    if (anchor && wrapperRef.current?.contains(anchor)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (!doc) {
    return <div className="sandbox-boot">Preparing canvas…</div>;
  }

  const selected = overlayRects.selected;
  const hover = overlayRects.hover;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  return (
    <div
      className={`sandbox-frame${mode === 'edit' ? ' is-editing' : ''}`}
      ref={wrapperRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      onPointerLeave={onPointerLeave}
      onClickCapture={onClickCapture}
    >
      <style>{css}</style>
      <SiteRenderer doc={doc} mode={mode} />

      {mode === 'edit' ? (
        <div className="ov-layer" aria-hidden="true">
          {selected ? (
            <div
              className="ov-selection"
              style={{ left: selected.x, top: selected.y, width: selected.w, height: selected.h }}
            >
              <span
                className={`ov-label${selected.y < 30 ? ' is-inside' : ''}${selected.x > viewportWidth - 200 ? ' is-right' : ''}`}
              >
                {selected.label}
              </span>
              {selected.canResize
                ? HANDLES.map((handle) => (
                    <span
                      key={handle}
                      className={`ov-handle ov-handle-${handle}`}
                      data-handle={handle}
                      onPointerDown={(event) => beginResize(event, handle)}
                    />
                  ))
                : null}
            </div>
          ) : null}

          {hover && !indicator ? (
            <div className="ov-hover" style={{ left: hover.x, top: hover.y, width: hover.w, height: hover.h }} />
          ) : null}

          {snapGuides.map((guide, index) =>
            guide.orientation === 'v' ? (
              <div
                key={`v-${index}`}
                className="ov-guide ov-guide-v"
                style={{ left: guide.position, top: guide.start, height: Math.max(0, guide.end - guide.start) }}
              />
            ) : (
              <div
                key={`h-${index}`}
                className="ov-guide ov-guide-h"
                style={{ top: guide.position, left: guide.start, width: Math.max(0, guide.end - guide.start) }}
              />
            ),
          )}

          {indicator ? <Indicator indicator={indicator} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function Indicator({ indicator }) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  if (indicator.kind === 'line') {
    const { orientation, x1, y1, x2, y2, label } = indicator;
    if (orientation === 'horizontal') {
      const chipTop = y1 >= 32 ? y1 - 27 : y1 + 8;
      return (
        <>
          <div
            className="ov-drop-line"
            style={{ left: x1, top: y1 - 1, width: Math.max(2, x2 - x1), height: 2 }}
          />
          <span
            className="ov-chip"
            style={{ left: clamp(x1, 8, Math.max(8, viewportWidth - 180)), top: clamp(chipTop, 6, viewportHeight - 28) }}
          >
            {label}
          </span>
        </>
      );
    }
    const chipLeft = clamp(x1 + 10, 8, Math.max(8, viewportWidth - 180));
    return (
      <>
        <div
          className="ov-drop-line"
          style={{ left: x1 - 1, top: y1, width: 2, height: Math.max(2, y2 - y1) }}
        />
        <span className="ov-chip" style={{ left: chipLeft, top: clamp(y1 - 10, 6, viewportHeight - 28) }}>
          {label}
        </span>
      </>
    );
  }

  const { x, y, w, h, label } = indicator;
  if (indicator.kind === 'ghost') {
    return (
      <>
        <div
          className="ov-ghost"
          style={{ left: x, top: y, width: Math.max(4, w), height: Math.max(4, h) }}
        />
        <span
          className="ov-chip"
          style={{
            left: clamp(x, 8, Math.max(8, viewportWidth - 180)),
            top: y >= 32 ? y - 27 : clamp(y + 6, 6, viewportHeight - 28),
          }}
        >
          {label}
        </span>
      </>
    );
  }

  return (
    <>
      <div
        className="ov-drop-box"
        style={{ left: x, top: y, width: Math.max(8, w), height: Math.max(8, h) }}
      />
      <span
        className="ov-chip"
        style={{ left: clamp(x + 8, 8, Math.max(8, viewportWidth - 180)), top: clamp(y + 8, 6, viewportHeight - 28) }}
      >
        {label}
      </span>
    </>
  );
}

export default App;
