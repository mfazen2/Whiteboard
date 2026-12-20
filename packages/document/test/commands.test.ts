import { describe, expect, it } from 'vitest';
import {
  PAGE_ROOT_ID,
  applyCommand,
  createDocument,
  createNode,
  createStarterDocument,
  findNode,
  findParent,
  getPath,
  isDescendant,
} from '../src/index';
import type { WhiteboardNode, SiteDocument } from '../src/index';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const nested of Object.values(value as Record<string, unknown>)) deepFreeze(nested);
  }
  return value;
}

function node(type: WhiteboardNode['type'], id: string, overrides: Partial<WhiteboardNode> = {}): WhiteboardNode {
  return { ...createNode(type as any, { id }), ...overrides };
}

function sampleTree(): SiteDocument {
  const doc = createDocument('Test site', { id: 'site_test' });
  const a = node('heading', 'h_a', { props: { text: 'A', level: 2 } });
  const b = node('text', 't_b', { props: { text: 'B' } });
  const inner = node('stack', 'stk_inner', { children: [] });
  const outer = node('stack', 'stk_outer', { children: [inner] });
  const sectionA = node('section', 'sec_a', { children: [a, b, outer] });
  const canvas = node('canvas', 'cvs_b', { children: [] });
  const sectionB = node('section', 'sec_b', { children: [canvas] });
  doc.root.children = [sectionA, sectionB];
  return doc;
}

describe('starter document and node factory', () => {
  it('creates a neutral three-part starter with explicit free placements', () => {
    const doc = createStarterDocument();
    expect(doc.schemaVersion).toBe(1);
    expect(doc.name).toBe('Neutral starter');
    expect(doc.theme.name).toBe('Mono');
    expect(doc.root.children?.map((child) => child.id)).toEqual(['sec_hero', 'sec_showcase', 'sec_features']);

    const canvas = findNode(doc.root, 'cvs_showcase')!;
    expect(canvas.type).toBe('canvas');
    expect(canvas.children?.map((child) => child.id)).toEqual([
      'stk_card_clarity',
      'stk_card_palette',
      'img_art',
      'btn_canvas',
    ]);
    expect(canvas.children?.every((child) => Boolean(child.placement))).toBe(true);
  });

  it('deep-clones component defaults and gives only containers child arrays', () => {
    const first = createNode('heading', { id: 'h1' });
    const second = createNode('heading', { id: 'h2' });
    first.props.text = 'Changed';
    expect(second.props.text).toBe('A clear headline');
    expect(first.children).toBeUndefined();
    expect(createNode('stack', { id: 's1' }).children).toEqual([]);
    expect(createNode('canvas', { id: 'c1' }).placement).toBeUndefined();
  });

  it('finds nodes, parents, paths, and descendants', () => {
    const doc = sampleTree();
    expect(findNode(doc.root, 'stk_inner')?.id).toBe('stk_inner');
    expect(findParent(doc.root, 'stk_inner')?.id).toBe('stk_outer');
    expect(findParent(doc.root, 'sec_a')).toBe(doc.root);
    expect(findParent(doc.root, 'root')).toBeNull();
    expect(getPath(doc.root, 'h_a').map((entry) => entry.id)).toEqual(['root', 'sec_a', 'h_a']);
    expect(isDescendant(doc.root, 'stk_outer', 'stk_inner')).toBe(true);
    expect(isDescendant(doc.root, 'stk_inner', 'stk_outer')).toBe(false);
    expect(isDescendant(doc.root, 'stk_outer', 'stk_outer')).toBe(false);
  });
});

describe('insert command', () => {
  it('wraps a non-root block in a new section when it is inserted on the page root', () => {
    const doc = createDocument('Blank', { id: 'site_blank' });
    const heading = createNode('heading', { id: 'h_new' });
    heading.placement = { x: 12, y: 12, w: 100 };
    const result = applyCommand(doc, {
      type: 'insert',
      parentId: PAGE_ROOT_ID,
      index: 0,
      node: heading,
      wrapSectionId: 'sec_wrap',
    });
    expect(result.root.children).toHaveLength(1);
    expect(result.root.children?.[0]!.id).toBe('sec_wrap');
    expect(result.root.children?.[0]!.type).toBe('section');
    expect(result.root.children?.[0]!.children?.[0]!.id).toBe('h_new');
    expect(result.root.children?.[0]!.children?.[0]!.placement).toBeUndefined();
    expect(doc.root.children).toHaveLength(0);
  });

  it('refuses unwrapped non-root nodes at the page root and duplicate ids', () => {
    const doc = createDocument('Blank', { id: 'site_blank' });
    const heading = createNode('heading', { id: 'h_new' });
    expect(applyCommand(doc, { type: 'insert', parentId: PAGE_ROOT_ID, index: 0, node: heading })).toBe(doc);

    const section = createNode('section', { id: 'sec_one' });
    const once = applyCommand(doc, { type: 'insert', parentId: PAGE_ROOT_ID, index: 0, node: section });
    const twice = applyCommand(once, { type: 'insert', parentId: PAGE_ROOT_ID, index: 0, node: section });
    expect(twice).toBe(once);
  });

  it('inserts sections at the page root without wrapping', () => {
    const doc = createDocument('Blank', { id: 'site_blank' });
    const section = createNode('section', { id: 'sec_new' });
    const result = applyCommand(doc, {
      type: 'insert',
      parentId: PAGE_ROOT_ID,
      index: 0,
      node: section,
      wrapSectionId: 'sec_unused',
    });
    expect(result.root.children?.map((child) => child.id)).toEqual(['sec_new']);
  });

  it('clamps indexes and keeps placement only for canvas children', () => {
    const doc = sampleTree();
    const heading = createNode('heading', { id: 'h_canvas' });
    heading.placement = { x: 10, y: 20, w: 120 };
    const result = applyCommand(doc, { type: 'insert', parentId: 'cvs_b', index: 99, node: heading });
    const canvas = findNode(result.root, 'cvs_b')!;
    expect(canvas.children?.map((child) => child.id)).toEqual(['h_canvas']);
    expect(canvas.children?.[0]!.placement).toEqual({ x: 10, y: 20, w: 120 });

    const flowHeading = createNode('heading', { id: 'h_flow' });
    flowHeading.placement = { x: 1, y: 2, w: 3 };
    const flowResult = applyCommand(doc, { type: 'insert', parentId: 'sec_a', index: -5, node: flowHeading });
    const section = findNode(flowResult.root, 'sec_a')!;
    expect(section.children?.[0]!.id).toBe('h_flow');
    expect(section.children?.[0]!.placement).toBeUndefined();
  });

  it('rejects containers nested in illegal positions', () => {
    const doc = createDocument('Blank', { id: 'site_blank' });
    const section = createNode('section', { id: 'sec_one' });
    const innerSection = createNode('section', { id: 'sec_two' });
    const withSection = applyCommand(doc, { type: 'insert', parentId: PAGE_ROOT_ID, index: 0, node: section });
    expect(
      applyCommand(withSection, { type: 'insert', parentId: 'sec_one', index: 0, node: innerSection }),
    ).toBe(withSection);

    const canvas = createNode('canvas', { id: 'cvs_one' });
    const withCanvas = applyCommand(withSection, { type: 'insert', parentId: 'sec_one', index: 0, node: canvas });
    const secondCanvas = createNode('canvas', { id: 'cvs_two' });
    expect(
      applyCommand(withCanvas, { type: 'insert', parentId: 'cvs_one', index: 0, node: secondCanvas }),
    ).toBe(withCanvas);
  });
});

describe('move command', () => {
  it('reorders siblings using indexes computed after removal', () => {
    const doc = sampleTree();
    const moved = applyCommand(doc, { type: 'move', nodeId: 'h_a', parentId: 'sec_a', index: 2 });
    expect(findNode(moved.root, 'sec_a')?.children?.map((child) => child.id)).toEqual([
      't_b',
      'stk_outer',
      'h_a',
    ]);
  });

  it('prevents moving a node into itself or one of its descendants', () => {
    const doc = sampleTree();
    expect(applyCommand(doc, { type: 'move', nodeId: 'stk_outer', parentId: 'stk_outer', index: 0 })).toBe(doc);
    expect(applyCommand(doc, { type: 'move', nodeId: 'stk_outer', parentId: 'stk_inner', index: 0 })).toBe(doc);
  });

  it('keeps sections at the page root and canvases out of other canvases', () => {
    const doc = sampleTree();
    expect(applyCommand(doc, { type: 'move', nodeId: 'sec_a', parentId: 'sec_b', index: 0 })).toBe(doc);
    expect(applyCommand(doc, { type: 'move', nodeId: 'sec_a', parentId: 'cvs_b', index: 0 })).toBe(doc);

    const nested = createDocument('Nested canvases', { id: 'site_nested' });
    const targetCanvas = node('canvas', 'cvs_target', { children: [] });
    const targetStack = node('stack', 'stk_target', { children: [] });
    targetCanvas.children = [targetStack];
    const movingCanvas = node('canvas', 'cvs_moving', { children: [] });
    nested.root.children = [targetCanvas, movingCanvas];
    expect(
      applyCommand(nested, { type: 'move', nodeId: 'cvs_moving', parentId: 'stk_target', index: 0 }),
    ).toBe(nested);
  });

  it('sets placement when entering a canvas and clears it when leaving', () => {
    const doc = sampleTree();
    const intoCanvas = applyCommand(doc, {
      type: 'move',
      nodeId: 'h_a',
      parentId: 'cvs_b',
      index: 0,
      placement: { x: 40, y: 60, w: 300 },
    });
    const placed = findNode(intoCanvas.root, 'h_a')!;
    expect(placed.placement).toEqual({ x: 40, y: 60, w: 300 });
    expect(findParent(intoCanvas.root, 'h_a')?.id).toBe('cvs_b');

    const backToFlow = applyCommand(intoCanvas, { type: 'move', nodeId: 'h_a', parentId: 'sec_a', index: 0 });
    const unplaced = findNode(backToFlow.root, 'h_a')!;
    expect(unplaced.placement).toBeUndefined();
    expect(findParent(backToFlow.root, 'h_a')?.id).toBe('sec_a');
  });

  it('assigns a default placement when a node enters a canvas without coordinates', () => {
    const doc = sampleTree();
    const result = applyCommand(doc, { type: 'move', nodeId: 'h_a', parentId: 'cvs_b', index: 0 });
    const placed = findNode(result.root, 'h_a')!;
    expect(placed.placement).toBeDefined();
    expect(placed.placement?.w).toBeGreaterThan(0);
    expect(placed.placement?.x).toBeGreaterThanOrEqual(0);
  });

  it('preserves placement for reorder or move between canvases when coordinates are omitted', () => {
    const doc = sampleTree();
    const first = applyCommand(doc, {
      type: 'move',
      nodeId: 'h_a',
      parentId: 'cvs_b',
      index: 0,
      placement: { x: 24, y: 36, w: 280 },
    });
    const movedWithin = applyCommand(first, { type: 'move', nodeId: 'h_a', parentId: 'cvs_b', index: 0 });
    expect(findNode(movedWithin.root, 'h_a')?.placement).toEqual({ x: 24, y: 36, w: 280 });
  });

  it('wraps a flow node in a new section when it is moved to the page root', () => {
    const doc = sampleTree();
    const result = applyCommand(doc, {
      type: 'move',
      nodeId: 'h_a',
      parentId: PAGE_ROOT_ID,
      index: 1,
      wrapSectionId: 'sec_wrapped',
    });
    expect(result.root.children?.map((child) => child.id)).toEqual(['sec_a', 'sec_wrapped', 'sec_b']);
    expect(result.root.children?.[1]!.children?.map((child) => child.id)).toEqual(['h_a']);
    expect(findNode(result.root, 'h_a')?.placement).toBeUndefined();
  });

  it('preserves z-order/placement when moving within the same canvas', () => {
    const doc = sampleTree();
    const withChildren = applyCommand(doc, {
      type: 'move',
      nodeId: 'h_a',
      parentId: 'cvs_b',
      index: 0,
      placement: { x: 10, y: 20, w: 120 },
    });
    const withSecond = applyCommand(withChildren, {
      type: 'move',
      nodeId: 't_b',
      parentId: 'cvs_b',
      index: 1,
      placement: { x: 30, y: 40, w: 220 },
    });
    expect(findNode(withSecond.root, 'cvs_b')?.children?.map((child) => child.id)).toEqual(['h_a', 't_b']);
    const reordered = applyCommand(withSecond, { type: 'move', nodeId: 't_b', parentId: 'cvs_b', index: 0 });
    const canvas = findNode(reordered.root, 'cvs_b')!;
    expect(canvas.children?.map((child) => child.id)).toEqual(['t_b', 'h_a']);
    expect(canvas.children?.[0]!.placement).toEqual({ x: 30, y: 40, w: 220 });
  });
});

describe('property, removal, and document commands', () => {
  it('removes nodes but never the page root', () => {
    const doc = sampleTree();
    const removed = applyCommand(doc, { type: 'remove', nodeId: 'stk_outer' });
    expect(findNode(removed.root, 'stk_outer')).toBeNull();
    expect(findNode(removed.root, 'stk_inner')).toBeNull();
    expect(applyCommand(doc, { type: 'remove', nodeId: PAGE_ROOT_ID })).toBe(doc);
    expect(applyCommand(doc, { type: 'remove', nodeId: 'missing' })).toBe(doc);
  });

  it('merges props, replaces styles, and updates or clears motion and placement', () => {
    const doc = sampleTree();
    const withProps = applyCommand(doc, { type: 'setProps', nodeId: 'h_a', props: { text: 'Updated', level: 3 } });
    expect(findNode(withProps.root, 'h_a')?.props).toMatchObject({ text: 'Updated', level: 3 });
    expect(findNode(doc.root, 'h_a')?.props.text).toBe('A');

    const style = { color: { token: 'primary' as const }, fontSize: 22 };
    const withStyle = applyCommand(withProps, { type: 'setStyle', nodeId: 'h_a', style });
    expect(findNode(withStyle.root, 'h_a')?.style).toEqual(style);

    const motion = {
      entrance: { preset: 'fade' as const, trigger: 'load' as const, duration: 400, delay: 0, easing: 'ease-out' as const },
      hover: 'lift' as const,
    };
    const withMotion = applyCommand(withStyle, { type: 'setMotion', nodeId: 'h_a', motion });
    expect(findNode(withMotion.root, 'h_a')?.motion).toEqual(motion);
    const withoutMotion = applyCommand(withMotion, { type: 'setMotion', nodeId: 'h_a', motion: null });
    expect(findNode(withoutMotion.root, 'h_a')?.motion).toBeUndefined();

    const withPlacement = applyCommand(withoutMotion, {
      type: 'setPlacement',
      nodeId: 'h_a',
      placement: { x: 1, y: 2, w: 3, h: 4 },
    });
    expect(findNode(withPlacement.root, 'h_a')?.placement).toEqual({ x: 1, y: 2, w: 3, h: 4 });
    const cleared = applyCommand(withPlacement, { type: 'setPlacement', nodeId: 'h_a', placement: null });
    expect(findNode(cleared.root, 'h_a')?.placement).toBeUndefined();
  });

  it('replaces themes, renames the document, and leaves inputs untouched', () => {
    const doc = deepFreeze(sampleTree());
    const snapshot = JSON.stringify(doc);
    const theme = {
      name: 'Test',
      colors: { ...doc.theme.colors, primary: '#123456' },
      fonts: { heading: 'serif' as const, body: 'sans' as const },
    };
    const withTheme = applyCommand(doc, { type: 'setTheme', theme });
    expect(withTheme.theme.colors.primary).toBe('#123456');
    expect(withTheme.theme.fonts.heading).toBe('serif');
    expect(doc.theme.colors.primary).not.toBe('#123456');

    const renamed = applyCommand(doc, { type: 'rename', name: 'A new name' });
    expect(renamed.name).toBe('A new name');

    const frozenResult = applyCommand(doc, {
      type: 'move',
      nodeId: 'h_a',
      parentId: 'cvs_b',
      index: 0,
      placement: { x: 4, y: 8, w: 120 },
    });
    expect(findNode(frozenResult.root, 'h_a')?.placement).toEqual({ x: 4, y: 8, w: 120 });
    expect(JSON.stringify(doc)).toBe(snapshot);
  });
});
