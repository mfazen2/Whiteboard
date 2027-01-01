import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Magnet } from 'lucide-react';
import {
  HOME_PAGE_ID,
  PAGE_ROOT_ID,
  TEMPLATES,
  addPage as addProjectPage,
  applyCommand,
  canMoveUnder,
  cloneSubtreeWithNewIds,
  createBlankProject,
  createProjectFromTemplate,
  deletePage as deleteProjectPage,
  duplicatePage as duplicateProjectPage,
  findNode,
  findParent,
  getHomePage,
  getNodeTypeLabel,
  getPage,
  getPageDisplayName,
  getTemplate,
  renamePage as renameProjectPage,
  renamePagePath,
  siblingIndex,
  toPageDocument,
} from '@whiteboard/document';
import TopBar from './components/TopBar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Inspector from './components/Inspector.jsx';
import TemplatesDialog from './components/TemplatesDialog.jsx';
import { NodeIcon } from './components/icons.jsx';
import { DEVICES } from './devices.js';
import {
  buildInsertCommand,
  buildMoveCommand,
  chooseClickInsertTarget,
  getSiblingMoveIndex,
} from './editing.js';
import { useDocumentHistory } from './history.js';
import { buildExportHtml, downloadHtml, slugifyFilename } from './exportHtml.js';
import { loadSiteProject, saveSiteProject } from './siteStore.js';
import {
  SNAP_GRID_SIZES,
  loadSnapSettings,
  normalizeSnapSettings,
  saveSnapSettings,
} from './snapSettings.js';

const SANDBOX_URL = import.meta.env.VITE_SANDBOX_URL || 'http://127.0.0.1:5174';

function sandboxOrigin() {
  try {
    return new URL(SANDBOX_URL, window.location.href).origin;
  } catch {
    return 'http://127.0.0.1:5174';
  }
}

const SANDBOX_ORIGIN = sandboxOrigin();

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeNonce() {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function themesEqual(a, b) {
  if (!a || !b) return false;
  if (a.name !== b.name || a.fonts?.heading !== b.fonts?.heading || a.fonts?.body !== b.fonts?.body) return false;
  const keys = new Set([...Object.keys(a.colors ?? {}), ...Object.keys(b.colors ?? {})]);
  for (const key of keys) {
    if ((a.colors?.[key] ?? '').toLowerCase() !== (b.colors?.[key] ?? '').toLowerCase()) return false;
  }
  return true;
}

export default function Studio({ siteId, onNavigate }) {
  const { doc, canUndo, canRedo, commit, undo, redo, reset } = useDocumentHistory(() => loadSiteProject(siteId));
  const siteIdRef = useRef(siteId);
  siteIdRef.current = siteId;

  const [activePageId, setActivePageId] = useState(() => getHomePage(doc).id);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('edit');
  const [device, setDevice] = useState('desktop');
  const [sideTab, setSideTab] = useState('add');
  const [frameHeight, setFrameHeight] = useState(640);
  const [workspaceWidth, setWorkspaceWidth] = useState(920);
  const [paletteDrag, setPaletteDrag] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [snapSettings, setSnapSettings] = useState(() => loadSnapSettings());
  const [snapOpen, setSnapOpen] = useState(false);
  const snapControlRef = useRef(null);

  const docRef = useRef(doc);
  docRef.current = doc;
  const snapSettingsRef = useRef(snapSettings);
  snapSettingsRef.current = snapSettings;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // The active page falls back to home if a history step removed the page that was open.
  const activePage = getPage(doc, activePageId);
  const activePageIdRef = useRef(activePage.id);
  activePageIdRef.current = activePage.id;
  const pageView = useMemo(() => toPageDocument(doc, activePageId), [doc, activePageId]);
  const pageViewRef = useRef(pageView);
  pageViewRef.current = pageView;

  const iframeRef = useRef(null);
  const workspaceRef = useRef(null);
  const stageScaleRef = useRef(1);
  const sandboxReadyRef = useRef(false);
  const nonceRef = useRef('');
  const messageHandlerRef = useRef(null);
  const readyHandlerRef = useRef(null);
  const paletteGestureRef = useRef(null);
  const lastSelectedIdRef = useRef(null);
  const toastTimerRef = useRef(null);

  const isPreview = mode === 'preview';
  const deviceConfig = DEVICES[device] ?? DEVICES.desktop;
  const usableWidth = Math.max(240, workspaceWidth - 64);
  const scale = Math.min(1, usableWidth / deviceConfig.width);
  stageScaleRef.current = scale;
  const frameViewportHeight = isPreview ? deviceConfig.previewHeight : Math.max(240, frameHeight);
  const wrapperWidth = deviceConfig.width * scale;
  const wrapperHeight = frameViewportHeight * scale;
  const selectedNode = selectedId ? findNode(pageView.root, selectedId) : null;
  const canRestoreLastSelected = Boolean(
    selectedId === null && lastSelectedIdRef.current && findNode(pageView.root, lastSelectedIdRef.current),
  );

  // ---------------------------------------------------------------------------
  // Sandbox bridge (always scoped to the active page's single-page view)
  // ---------------------------------------------------------------------------

  function postToSandbox(type, payload = {}) {
    const frame = iframeRef.current;
    const nonce = nonceRef.current;
    if (!frame?.contentWindow || !nonce || !sandboxReadyRef.current) return;
    try {
      frame.contentWindow.postMessage({ source: 'whiteboard-studio', type, nonce, ...payload }, SANDBOX_ORIGIN);
    } catch {
      // The frame may be navigating; the next sandbox:ready handshake will reinitialize it.
    }
  }

  readyHandlerRef.current = () => {
    if (!pageViewRef.current) return;
    nonceRef.current = makeNonce();
    sandboxReadyRef.current = true;
    postToSandbox('init', {
      doc: pageViewRef.current,
      mode: modeRef.current,
      selectedId: selectedIdRef.current,
      snapSettings: snapSettingsRef.current,
    });
  };

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== SANDBOX_ORIGIN) return;
      const frame = iframeRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== 'whiteboard-sandbox') return;
      if (data.type === 'sandbox:ready') {
        readyHandlerRef.current?.();
        return;
      }
      if (!nonceRef.current || data.nonce !== nonceRef.current) return;
      messageHandlerRef.current?.(data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    postToSandbox('doc:update', { doc: pageView });
  }, [pageView]);

  useEffect(() => {
    const next = normalizeSnapSettings(snapSettings);
    saveSnapSettings(next);
    postToSandbox('snap:settings', { settings: next });
  }, [snapSettings]);

  useEffect(() => {
    if (!snapOpen) return undefined;
    const onPointerDown = (event) => {
      if (!snapControlRef.current?.contains(event.target)) setSnapOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSnapOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [snapOpen]);

  function updateSnapSettings(patch) {
    setSnapSettings((previous) => normalizeSnapSettings({ ...previous, ...patch }));
  }

  useEffect(() => {
    postToSandbox('mode:set', { mode });
  }, [mode]);

  useEffect(() => {
    postToSandbox('selection:set', { nodeId: selectedId });
  }, [selectedId]);

  useEffect(() => {
    if (selectedId && !findNode(pageView.root, selectedId)) setSelectedId(null);
  }, [pageView, selectedId]);

  // Remember the last real element selection so the Theme button can toggle back to it.
  useEffect(() => {
    if (selectedId && findNode(pageView.root, selectedId)) lastSelectedIdRef.current = selectedId;
  }, [selectedId, pageView]);

  // An element from a different page should never be restored after switching pages.
  useEffect(() => {
    lastSelectedIdRef.current = null;
  }, [activePageId]);

  // If undo/redo (or deleting a page) leaves the active page missing, fall back to home.
  useEffect(() => {
    if (!doc.pages.some((page) => page.id === activePageId)) {
      setActivePageId(getHomePage(doc).id);
      setSelectedId(null);
    }
  }, [doc, activePageId]);

  // Start each page at the top of the workspace.
  useEffect(() => {
    workspaceRef.current?.scrollTo({ top: 0, left: 0 });
  }, [activePageId]);

  // ---------------------------------------------------------------------------
  // Local persistence, document title, workspace measurement
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      saveSiteProject(siteIdRef.current, doc);
    }, 350);
    return () => clearTimeout(timer);
  }, [doc]);

  // Flush the latest draft when leaving the studio so the profile preview reflects it immediately.
  useEffect(
    () => () => {
      saveSiteProject(siteIdRef.current, docRef.current);
    },
    [],
  );

  useEffect(() => {
    document.title = `${doc.name?.trim() || 'Untitled site'} · Whiteboard`;
  }, [doc.name]);

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return undefined;
    const update = () => setWorkspaceWidth(el.clientWidth);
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

  function showToast(message, tone = 'info') {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2800);
  }

  function cancelPaletteGesture() {
    if (paletteGestureRef.current) paletteGestureRef.current.cancel?.();
  }

  // ---------------------------------------------------------------------------
  // Page-scoped command helpers
  // ---------------------------------------------------------------------------

  /** Apply a single-page command to the active page while keeping the project as history state. */
  function commitPage(updater, options = {}) {
    const pageId = options.pageId ?? activePageIdRef.current;
    commit(
      (previous) => {
        if (!previous.pages.some((page) => page.id === pageId)) return previous;
        const view = toPageDocument(previous, pageId);
        const nextView = updater(view);
        if (!nextView || nextView === view) return previous;
        return {
          ...previous,
          pages: previous.pages.map((page) => (page.id === pageId ? { ...page, root: nextView.root } : page)),
        };
      },
      { mergeKey: options.mergeKey },
    );
  }

  function updateProps(nodeId, patch, fieldKey) {
    commitPage((view) => applyCommand(view, { type: 'setProps', nodeId, props: patch }), {
      mergeKey: `input:props:${nodeId}:${fieldKey}`,
    });
  }

  function updateStyle(nodeId, patch, fieldKey) {
    commitPage(
      (view) => {
        const node = findNode(view.root, nodeId);
        if (!node) return view;
        const nextStyle = { ...node.style, ...patch };
        for (const [key, value] of Object.entries(patch)) {
          if (value === undefined) delete nextStyle[key];
        }
        return applyCommand(view, { type: 'setStyle', nodeId, style: nextStyle });
      },
      { mergeKey: `input:style:${nodeId}:${fieldKey}` },
    );
  }

  function updateTheme(nextTheme, fieldKey) {
    commit(
      (previous) => {
        if (themesEqual(previous.theme, nextTheme)) return previous;
        return {
          ...previous,
          theme: {
            name: nextTheme.name,
            colors: { ...nextTheme.colors },
            fonts: { ...nextTheme.fonts },
          },
        };
      },
      { mergeKey: `input:theme:${fieldKey}` },
    );
  }

  function updateMotion(nodeId, nextMotion, fieldKey) {
    let clean = null;
    if (nextMotion) {
      const entrance = nextMotion.entrance ? { ...nextMotion.entrance } : undefined;
      const hover = nextMotion.hover && nextMotion.hover !== 'none' ? nextMotion.hover : undefined;
      if (entrance || hover) {
        clean = {};
        if (entrance) clean.entrance = entrance;
        if (hover) clean.hover = hover;
      }
    }
    commitPage((view) => applyCommand(view, { type: 'setMotion', nodeId, motion: clean }), {
      mergeKey: `input:motion:${nodeId}:${fieldKey}`,
    });
  }

  function handleRename(value) {
    commit((previous) => ({ ...previous, name: String(value ?? '').slice(0, 80) }), {
      mergeKey: 'doc:name',
    });
  }

  function handlePaletteClick(nodeType) {
    if (modeRef.current !== 'edit' || !pageViewRef.current) return;
    const currentView = pageViewRef.current;
    const target = chooseClickInsertTarget(currentView, selectedIdRef.current, nodeType);
    const built = buildInsertCommand(currentView, nodeType, target);
    if (!built) return;
    commitPage((view) => applyCommand(view, built.command));
    setSelectedId(built.node.id);
  }

  function handleDropInsert(nodeType, target) {
    if (modeRef.current !== 'edit' || !pageViewRef.current || !target) return;
    const built = buildInsertCommand(pageViewRef.current, nodeType, target);
    if (!built) return;
    commitPage((view) => applyCommand(view, built.command));
    setSelectedId(built.node.id);
  }

  function handleNodeDrop(nodeId, target) {
    if (modeRef.current !== 'edit' || !pageViewRef.current || !target) return;
    const command = buildMoveCommand(pageViewRef.current, nodeId, target);
    if (!command) return;
    commitPage((view) => applyCommand(view, command));
    setSelectedId(nodeId);
  }

  function handlePlacementUpdate({ nodeId, placement, gestureId }) {
    if (modeRef.current !== 'edit' || !nodeId || !placement) return;
    if (!['x', 'y', 'w'].every((key) => typeof placement[key] === 'number' && Number.isFinite(placement[key]))) return;
    if (placement.h !== undefined && !Number.isFinite(placement.h)) return;
    commitPage((view) => applyCommand(view, { type: 'setPlacement', nodeId, placement }), {
      mergeKey: typeof gestureId === 'string' && gestureId ? gestureId : undefined,
    });
  }

  function handleThemeToggle() {
    if (selectedIdRef.current !== null) {
      setSelectedId(null);
      return;
    }
    const candidate = lastSelectedIdRef.current;
    if (candidate && findNode(pageViewRef.current.root, candidate)) {
      setSelectedId(candidate);
    }
  }

  function handleOpenProfile() {
    saveSiteProject(siteIdRef.current, docRef.current);
    onNavigate?.('/profile');
  }

  function handleModeChange(nextMode) {
    if (nextMode !== 'edit' && nextMode !== 'preview') return;
    if (nextMode === modeRef.current) return;
    cancelPaletteGesture();
    setMode(nextMode);
  }

  function handlePreviewMotion() {
    if (modeRef.current === 'preview') {
      postToSandbox('motion:replay', {});
    } else {
      cancelPaletteGesture();
      setMode('preview');
    }
  }

  // ---------------------------------------------------------------------------
  // Layer actions
  // ---------------------------------------------------------------------------

  function handleLayerAction(action) {
    if (modeRef.current !== 'edit') return;
    const currentView = pageViewRef.current;
    const nodeId = selectedIdRef.current;
    if (!nodeId) return;
    const node = findNode(currentView.root, nodeId);
    if (!node || node.id === PAGE_ROOT_ID) return;
    const parent = findParent(currentView.root, nodeId);
    if (!parent) return;
    const index = siblingIndex(parent, nodeId);

    if (action === 'delete') {
      commitPage((view) => applyCommand(view, { type: 'remove', nodeId }));
      setSelectedId(null);
      return;
    }

    if (action === 'duplicate') {
      const clone = cloneSubtreeWithNewIds(node);
      if (parent.type === 'canvas' && clone.placement) {
        const designWidth = Number(parent.props.designWidth) || 1120;
        const designHeight = Number(parent.props.designHeight) || 560;
        clone.placement = {
          ...clone.placement,
          x: clamp(clone.placement.x + 24, 0, Math.max(0, designWidth - clone.placement.w)),
          y: clamp(clone.placement.y + 24, 0, Math.max(0, designHeight - (clone.placement.h ?? 80))),
        };
      }
      commitPage((view) => applyCommand(view, { type: 'insert', parentId: parent.id, index: index + 1, node: clone }));
      setSelectedId(clone.id);
      return;
    }

    if (action === 'up' || action === 'down') {
      const targetIndex = getSiblingMoveIndex(parent, index, action === 'up' ? -1 : 1);
      if (targetIndex === index) return;
      const command = buildMoveCommand(currentView, nodeId, { parentId: parent.id, index: targetIndex });
      if (!command) return;
      commitPage((view) => applyCommand(view, command));
      return;
    }

    if (action === 'outdent') {
      if (parent.id === PAGE_ROOT_ID) return;
      const grandparent = findParent(currentView.root, parent.id);
      if (!grandparent || !canMoveUnder(currentView, nodeId, grandparent.id)) return;
      const targetIndex = siblingIndex(grandparent, parent.id) + 1;
      const command = buildMoveCommand(currentView, nodeId, { parentId: grandparent.id, index: targetIndex });
      if (!command) return;
      commitPage((view) => applyCommand(view, command));
      return;
    }

    if (action === 'indent') {
      if (index === 0) return;
      const previousSibling = parent.children[index - 1];
      if (!previousSibling || !canMoveUnder(currentView, nodeId, previousSibling.id)) return;
      const command = buildMoveCommand(currentView, nodeId, {
        parentId: previousSibling.id,
        index: (previousSibling.children ?? []).length,
      });
      if (!command) return;
      commitPage((view) => applyCommand(view, command));
    }
  }

  const layerActions = {
    canMoveUp: false,
    canMoveDown: false,
    canIndent: false,
    canOutdent: false,
    canDuplicate: false,
    canDelete: false,
  };
  if (selectedNode && selectedNode.id !== PAGE_ROOT_ID) {
    const parent = findParent(pageView.root, selectedNode.id);
    layerActions.canDuplicate = true;
    layerActions.canDelete = true;
    if (parent) {
      const index = siblingIndex(parent, selectedNode.id);
      layerActions.canMoveUp = index > 0;
      layerActions.canMoveDown = index < (parent.children ?? []).length - 1;
      if (parent.id !== PAGE_ROOT_ID) {
        const grandparent = findParent(pageView.root, parent.id);
        layerActions.canOutdent = Boolean(grandparent && canMoveUnder(pageView, selectedNode.id, grandparent.id));
      }
      if (index > 0) {
        const previousSibling = parent.children[index - 1];
        layerActions.canIndent = Boolean(previousSibling && canMoveUnder(pageView, selectedNode.id, previousSibling.id));
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Keyboard shortcuts
  // ---------------------------------------------------------------------------

  function duplicateSelected() {
    if (modeRef.current !== 'edit') return;
    handleLayerAction('duplicate');
  }

  function deleteSelected() {
    if (modeRef.current !== 'edit') return;
    handleLayerAction('delete');
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      if (templatesOpen) return;
      const target = event.target;
      const editing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (editing) return;
      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key.toLowerCase() === 'z') {
        if (modeRef.current !== 'edit') return;
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        if (modeRef.current !== 'edit') return;
        event.preventDefault();
        redo();
        return;
      }
      if (modeRef.current !== 'edit') return;
      if (mod && event.key.toLowerCase() === 'd') {
        if (selectedIdRef.current) {
          event.preventDefault();
          duplicateSelected();
        }
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedIdRef.current) {
          event.preventDefault();
          deleteSelected();
        }
        return;
      }
      if (event.key === 'Escape' && selectedIdRef.current) {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // ---------------------------------------------------------------------------
  // Palette drag gestures
  // ---------------------------------------------------------------------------

  function clientToSandboxPoint(clientX, clientY) {
    const frame = iframeRef.current;
    if (!frame) return null;
    const rect = frame.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    const currentScale = stageScaleRef.current || 1;
    return { x: (clientX - rect.left) / currentScale, y: (clientY - rect.top) / currentScale };
  }

  function endPaletteGesture(gesture) {
    try {
      if (gesture.captureEl?.hasPointerCapture?.(gesture.pointerId)) {
        gesture.captureEl.releasePointerCapture(gesture.pointerId);
      }
    } catch {
      // Pointer capture may already have been released after pointerup.
    }
    document.body.classList.remove('is-dragging-block');
    setPaletteDrag(null);
    if (paletteGestureRef.current === gesture) paletteGestureRef.current = null;
  }

  function cleanupPaletteGesture(gesture) {
    if (!gesture) return;
    gesture.removeListeners?.();
    endPaletteGesture(gesture);
  }

  function onPalettePointerDown(event, nodeType) {
    if (modeRef.current !== 'edit' || !pageViewRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (paletteGestureRef.current) cleanupPaletteGesture(paletteGestureRef.current);

    const captureEl = event.currentTarget;
    const gesture = {
      nodeType,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      captureEl,
      removeListeners: null,
      cancel: null,
    };

    try {
      captureEl.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture is best-effort; window listeners still cover the common case.
    }

    const removeListeners = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKeyDown);
    };
    gesture.removeListeners = removeListeners;

    const onMove = (moveEvent) => {
      if (paletteGestureRef.current !== gesture || moveEvent.pointerId !== gesture.pointerId) return;
      const distance = Math.hypot(moveEvent.clientX - gesture.startX, moveEvent.clientY - gesture.startY);
      if (!gesture.active) {
        if (distance < 6) return;
        gesture.active = true;
        document.body.classList.add('is-dragging-block');
      }
      if (moveEvent.cancelable) moveEvent.preventDefault();
      setPaletteDrag({
        nodeType,
        label: getNodeTypeLabel(nodeType),
        x: moveEvent.clientX,
        y: moveEvent.clientY,
      });
      const point = clientToSandboxPoint(moveEvent.clientX, moveEvent.clientY);
      postToSandbox('palette:drag', { active: Boolean(point), point, nodeType, shiftKey: moveEvent.shiftKey });
    };

    const onUp = (upEvent) => {
      if (paletteGestureRef.current !== gesture || upEvent.pointerId !== gesture.pointerId) return;
      removeListeners();
      const wasActive = gesture.active;
      endPaletteGesture(gesture);
      if (!wasActive) {
        handlePaletteClick(nodeType);
        return;
      }
      const point = clientToSandboxPoint(upEvent.clientX, upEvent.clientY);
      if (point) {
        postToSandbox('palette:drag', { active: true, point, nodeType, shiftKey: upEvent.shiftKey });
        postToSandbox('palette:drop', {});
      } else {
        postToSandbox('palette:cancel', {});
      }
    };

    const onCancel = (cancelEvent) => {
      if (cancelEvent.pointerId !== undefined && cancelEvent.pointerId !== gesture.pointerId) return;
      removeListeners();
      const wasActive = gesture.active;
      endPaletteGesture(gesture);
      if (wasActive) postToSandbox('palette:cancel', {});
    };

    const onKeyDown = (keyEvent) => {
      if (keyEvent.key !== 'Escape') return;
      keyEvent.preventDefault();
      removeListeners();
      const wasActive = gesture.active;
      endPaletteGesture(gesture);
      if (wasActive) postToSandbox('palette:cancel', {});
    };

    gesture.cancel = () => {
      removeListeners();
      const wasActive = gesture.active;
      endPaletteGesture(gesture);
      if (wasActive) postToSandbox('palette:cancel', {});
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKeyDown);
    paletteGestureRef.current = gesture;
  }

  useEffect(
    () => () => {
      const gesture = paletteGestureRef.current;
      if (gesture) cleanupPaletteGesture(gesture);
      document.body.classList.remove('is-dragging-block');
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Sandbox events
  // ---------------------------------------------------------------------------

  messageHandlerRef.current = (data) => {
    switch (data.type) {
      case 'select': {
        const next = typeof data.nodeId === 'string' ? data.nodeId : null;
        if (next !== selectedIdRef.current) setSelectedId(next);
        break;
      }
      case 'resize': {
        const height = Number(data.height);
        if (Number.isFinite(height) && height > 0) {
          const next = clamp(Math.ceil(height), 200, 30000);
          setFrameHeight((previous) => (previous === next ? previous : next));
        }
        break;
      }
      case 'drop:insert': {
        handleDropInsert(data.nodeType, data.target);
        break;
      }
      case 'node:drop': {
        handleNodeDrop(data.nodeId, data.target);
        break;
      }
      case 'placement:update': {
        handlePlacementUpdate(data);
        break;
      }
      case 'shortcut': {
        if (modeRef.current === 'preview') {
          if (data.action === 'exit-preview') setMode('edit');
          break;
        }
        switch (data.action) {
          case 'undo':
            if (modeRef.current === 'edit') undo();
            break;
          case 'redo':
            if (modeRef.current === 'edit') redo();
            break;
          case 'delete':
            deleteSelected();
            break;
          case 'duplicate':
            duplicateSelected();
            break;
          case 'deselect':
            setSelectedId(null);
            break;
          default:
            break;
        }
        break;
      }
      default:
        break;
    }
  };

  // ---------------------------------------------------------------------------
  // Page management
  // ---------------------------------------------------------------------------

  function selectPage(pageId) {
    if (modeRef.current !== 'edit') return;
    if (!docRef.current.pages.some((page) => page.id === pageId)) return;
    if (pageId === activePageIdRef.current) return;
    cancelPaletteGesture();
    setSelectedId(null);
    setActivePageId(pageId);
  }

  function handleAddPage() {
    if (modeRef.current !== 'edit') return;
    cancelPaletteGesture();
    const result = addProjectPage(docRef.current);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    commit(() => result.project);
    setSelectedId(null);
    setActivePageId(result.pageId);
    showToast(`Added page “${getPageDisplayName(result.page)}”`);
  }

  function handleRenamePage(pageId, name) {
    commit(
      (previous) => {
        const result = renameProjectPage(previous, pageId, name);
        return result.ok ? result.project : previous;
      },
      { mergeKey: `page:name:${pageId}` },
    );
  }

  function handleChangePagePath(pageId, rawPath) {
    const result = renamePagePath(docRef.current, pageId, rawPath);
    if (!result.ok) {
      showToast(result.error, 'error');
      return false;
    }
    commit(() => result.project, { mergeKey: `page:path:${pageId}` });
    return true;
  }

  function handleDuplicatePage(pageId) {
    if (modeRef.current !== 'edit') return;
    cancelPaletteGesture();
    const source = docRef.current.pages.find((page) => page.id === pageId);
    const result = duplicateProjectPage(docRef.current, pageId);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    commit(() => result.project);
    setSelectedId(null);
    setActivePageId(result.pageId);
    showToast(`Duplicated “${getPageDisplayName(source)}” as “${getPageDisplayName(result.page)}”`);
  }

  function handleDeletePage(pageId) {
    if (modeRef.current !== 'edit') return;
    const page = docRef.current.pages.find((candidate) => candidate.id === pageId);
    if (!page) return;
    const label = getPageDisplayName(page);
    const confirmed = window.confirm(`Delete the “${label}” page? You can undo this with Ctrl+Z.`);
    if (!confirmed) return;
    cancelPaletteGesture();
    const result = deleteProjectPage(docRef.current, pageId);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    const wasActive = activePageIdRef.current === pageId;
    commit(() => result.project);
    if (wasActive) {
      setSelectedId(null);
      setActivePageId(getHomePage(result.project).id);
    }
    showToast(`Deleted page “${label}”`);
  }

  // ---------------------------------------------------------------------------
  // Templates and document-level commands
  // ---------------------------------------------------------------------------

  function handleOpenTemplates() {
    if (modeRef.current !== 'edit') return;
    cancelPaletteGesture();
    setTemplatesOpen(true);
  }

  function handleApplyTemplate(templateId) {
    cancelPaletteGesture();
    const definition = getTemplate(templateId) ?? TEMPLATES[0];
    const nextProject = createProjectFromTemplate(definition.id);
    lastSelectedIdRef.current = null;
    commit(() => nextProject);
    setSelectedId(null);
    setMode('edit');
    setTemplatesOpen(false);
    setActivePageId(getHomePage(nextProject).id);
    showToast(`Applied the ${definition.name} template — undo is available`);
  }

  function handleNewBlank() {
    cancelPaletteGesture();
    const confirmed = window.confirm('Start a new blank site? This clears the current draft from this browser.');
    if (!confirmed) return;
    const blank = createBlankProject('Untitled site');
    lastSelectedIdRef.current = null;
    reset(blank);
    setSelectedId(null);
    setMode('edit');
    setTemplatesOpen(false);
    setActivePageId(HOME_PAGE_ID);
    setFrameHeight(640);
    showToast('Started a blank site');
  }

  async function handleExport() {
    if (exporting) return;
    setExporting(true);
    try {
      const currentDoc = docRef.current;
      const page = getPage(currentDoc, activePageIdRef.current);
      const html = await buildExportHtml(pageViewRef.current);
      const pageSuffix = page.path === '/' ? '' : `-${slugifyFilename(getPageDisplayName(page))}`;
      const filename = `${slugifyFilename(currentDoc.name)}${pageSuffix}.html`;
      downloadHtml(filename, html);
      showToast(`Exported ${filename}`);
    } catch (error) {
      console.error('Export failed', error);
      showToast('Could not export HTML. Please try again.', 'error');
    } finally {
      setExporting(false);
    }
  }

  const dragChipLeft = paletteDrag ? clamp(paletteDrag.x + 14, 8, Math.max(8, window.innerWidth - 170)) : 0;
  const dragChipTop = paletteDrag ? clamp(paletteDrag.y + 16, 8, Math.max(8, window.innerHeight - 40)) : 0;

  return (
    <div className="app-shell">
      <TopBar
        siteName={doc.name ?? ''}
        onRename={handleRename}
        pages={doc.pages}
        activePageId={activePage.id}
        onSelectPage={selectPage}
        mode={mode}
        isPreview={isPreview}
        onModeChange={handleModeChange}
        device={device}
        onDeviceChange={setDevice}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        themeActive={selectedId === null}
        themeCanRestore={canRestoreLastSelected}
        onTheme={handleThemeToggle}
        onProfile={handleOpenProfile}
        onExport={handleExport}
        exporting={exporting}
        onReplay={() => postToSandbox('motion:replay', {})}
        onNewBlank={handleNewBlank}
        onOpenTemplates={handleOpenTemplates}
      />

      <div className="app-body">
        <Sidebar
          tab={sideTab}
          onTabChange={setSideTab}
          doc={pageView}
          disabled={isPreview}
          selectedId={selectedId}
          onSelectNode={setSelectedId}
          onPalettePointerDown={onPalettePointerDown}
          onPaletteClick={handlePaletteClick}
          layerActions={layerActions}
          onLayerAction={handleLayerAction}
          pages={doc.pages}
          activePageId={activePage.id}
          onSelectPage={selectPage}
          onAddPage={handleAddPage}
          onRenamePage={handleRenamePage}
          onChangePagePath={handleChangePagePath}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleDeletePage}
          onOpenTemplates={handleOpenTemplates}
        />

        <main className="workspace" ref={workspaceRef} aria-label="Canvas workspace">
          <div className="workspace-inner">
            <div className="stage-meta" style={{ width: wrapperWidth }}>
              <span className="stage-meta-label">
                {getPageDisplayName(activePage)} · {deviceConfig.label} · {deviceConfig.width}px
              </span>
              <div className="stage-meta-tools">
                {!isPreview ? (
                  <div className="snap-control" ref={snapControlRef}>
                    <button
                      type="button"
                      className={`snap-trigger${snapSettings.enabled ? ' is-active' : ''}`}
                      aria-expanded={snapOpen}
                      aria-haspopup="dialog"
                      aria-label="Snap options"
                      title="Snap options · Hold Shift while dragging or resizing to move freely"
                      onClick={() => setSnapOpen((open) => !open)}
                    >
                      <Magnet size={13} strokeWidth={1.9} aria-hidden="true" />
                      Snap
                    </button>
                    {snapOpen ? (
                      <SnapPanel settings={snapSettings} onChange={updateSnapSettings} />
                    ) : null}
                  </div>
                ) : null}
                <span className="stage-meta-zoom">
                  {isPreview ? 'Preview · ' : ''}
                  {Math.round(scale * 100)}%
                </span>
              </div>
            </div>
            <div className="stage-frame" style={{ width: wrapperWidth, height: wrapperHeight }}>
              <iframe
                ref={iframeRef}
                className="canvas-frame"
                title="Website canvas"
                src={SANDBOX_URL}
                sandbox="allow-scripts allow-same-origin"
                style={{
                  width: deviceConfig.width,
                  height: frameViewportHeight,
                  transform: `scale(${scale})`,
                }}
              />
            </div>
          </div>
        </main>

        <aside className="inspector-panel" aria-label="Inspector">
          <Inspector
            doc={pageView}
            pages={doc.pages}
            node={selectedNode}
            theme={doc.theme}
            isPreview={isPreview}
            onChangeProps={updateProps}
            onChangeStyle={updateStyle}
            onChangeTheme={updateTheme}
            onChangeMotion={updateMotion}
            onPreviewMotion={handlePreviewMotion}
          />
        </aside>
      </div>

      {templatesOpen ? (
        <TemplatesDialog
          templates={TEMPLATES}
          onApply={handleApplyTemplate}
          onClose={() => setTemplatesOpen(false)}
        />
      ) : null}

      {paletteDrag ? (
        <div className="drag-chip" style={{ left: dragChipLeft, top: dragChipTop }} aria-hidden="true">
          <NodeIcon type={paletteDrag.nodeType} size={14} />
          <span>{paletteDrag.label}</span>
        </div>
      ) : null}

      {toast ? (
        <div className={`toast${toast.tone === 'error' ? ' is-error' : ''}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}

function SnapPanel({ settings, onChange }) {
  const optionsDisabled = !settings.enabled;
  const gridDisabled = optionsDisabled || !settings.grid;

  return (
    <div className="snap-popover" role="dialog" aria-label="Snap options">
      <div className="snap-popover-head">
        <div>
          <strong>Snap options</strong>
          <span>Align elements while dragging or resizing.</span>
        </div>
      </div>

      <SnapSwitch
        label="Enable snapping"
        hint="Turn off to always move freely."
        checked={settings.enabled}
        onChange={(checked) => onChange({ enabled: checked })}
      />
      <SnapSwitch
        label="Snap to canvas"
        hint="Canvas edges and center lines."
        checked={settings.canvas}
        disabled={optionsDisabled}
        onChange={(checked) => onChange({ canvas: checked })}
      />
      <SnapSwitch
        label="Snap to elements"
        hint="Edges and centers of other elements on the canvas."
        checked={settings.elements}
        disabled={optionsDisabled}
        onChange={(checked) => onChange({ elements: checked })}
      />
      <SnapSwitch
        label="Snap to grid"
        hint="Fallback grid when no alignment line is nearby."
        checked={settings.grid}
        disabled={optionsDisabled}
        onChange={(checked) => onChange({ grid: checked })}
      />

      <div className={`snap-grid-row${gridDisabled ? ' is-disabled' : ''}`}>
        <span className="snap-option-label">Grid size</span>
        <div className="snap-grid-sizes" role="group" aria-label="Grid size">
          {SNAP_GRID_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className={`snap-grid-size${settings.gridSize === size ? ' is-active' : ''}`}
              aria-pressed={settings.gridSize === size}
              disabled={gridDisabled}
              onClick={() => onChange({ gridSize: size })}
            >
              {size}px
            </button>
          ))}
        </div>
      </div>

      <p className="snap-popover-tip">
        Hold <kbd>Shift</kbd> while dragging or resizing to move freely without snapping.
      </p>
    </div>
  );
}

function SnapSwitch({ label, hint, checked, disabled = false, onChange }) {
  return (
    <div className={`snap-option${disabled ? ' is-disabled' : ''}`}>
      <div className="snap-option-copy">
        <span className="snap-option-label">{label}</span>
        <span className="snap-option-hint">{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`switch${checked ? ' is-on' : ''}`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" />
      </button>
    </div>
  );
}
