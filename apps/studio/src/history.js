import { useCallback, useState } from 'react';

export function useDocumentHistory(initialFactory) {
  const [state, setState] = useState(() => {
    const initial = initialFactory();
    return { past: [], present: initial, future: [], merge: null };
  });

  const commit = useCallback((updater, options = {}) => {
    setState((previous) => {
      const next = typeof updater === 'function' ? updater(previous.present) : updater;
      if (!next || next === previous.present) return previous;

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const mergeKey = options.mergeKey ?? null;
      const canMerge = Boolean(
        mergeKey &&
          previous.merge &&
          previous.merge.key === mergeKey &&
          (mergeKey.startsWith('gesture:') || now - previous.merge.at < 1200),
      );

      if (canMerge) {
        return {
          ...previous,
          present: next,
          future: [],
          merge: { key: mergeKey, at: now },
        };
      }

      return {
        past: [...previous.past, previous.present].slice(-120),
        present: next,
        future: [],
        merge: mergeKey ? { key: mergeKey, at: now } : null,
      };
    });
  }, []);

  const undo = useCallback(() => {
    setState((previous) => {
      if (previous.past.length === 0) return previous;
      const restored = previous.past[previous.past.length - 1];
      return {
        past: previous.past.slice(0, -1),
        present: restored,
        future: [previous.present, ...previous.future],
        merge: null,
      };
    });
  }, []);

  const redo = useCallback(() => {
    setState((previous) => {
      if (previous.future.length === 0) return previous;
      const restored = previous.future[0];
      return {
        past: [...previous.past, previous.present],
        present: restored,
        future: previous.future.slice(1),
        merge: null,
      };
    });
  }, []);

  const reset = useCallback((nextDocument) => {
    setState({ past: [], present: nextDocument, future: [], merge: null });
  }, []);

  return {
    doc: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    commit,
    undo,
    redo,
    reset,
  };
}
