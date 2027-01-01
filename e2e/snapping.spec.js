import { test, expect } from '@playwright/test';

const SITES_KEY = 'whiteboard:sites:v1:cell';
const SNAP_KEY = 'whiteboard:snap:v1';

function canvas(page) {
  return page.frameLocator('iframe.canvas-frame');
}

async function openStudio(page) {
  await page.goto('/studio');
  const frame = canvas(page);
  await expect(frame.locator('[data-node-id="cvs_showcase"]')).toBeVisible();
  await expect(page.locator('.topbar-device[aria-label^="Desktop"]')).toHaveAttribute('aria-pressed', 'true');
  return frame;
}

async function readPlacement(page, nodeId = 'stk_card_clarity') {
  await page.waitForTimeout(450);
  return page.evaluate(
    ({ key, id }) => {
      const collection = JSON.parse(window.localStorage.getItem(key) || 'null');
      const project = collection?.sites?.[0]?.project;
      const find = (node) => {
        if (!node) return null;
        if (node.id === id) return node;
        for (const child of node.children ?? []) {
          const found = find(child);
          if (found) return found;
        }
        return null;
      };
      return project ? find(project.pages[0].root)?.placement ?? null : null;
    },
    { key: SITES_KEY, id: nodeId },
  );
}

async function geometry(frame) {
  const canvasBox = await frame.locator('[data-node-id="cvs_showcase"]').boundingBox();
  const cardBox = await frame.locator('[data-node-id="stk_card_clarity"]').boundingBox();
  return { canvasBox, cardBox, screenPerDesign: canvasBox.width / 1120 };
}

async function dragCardTo(page, frame, targetX, targetY, { shift = false } = {}) {
  const { canvasBox, cardBox, screenPerDesign } = await geometry(frame);
  const startX = cardBox.x + 12;
  const startY = cardBox.y + 12;
  // The starter card begins at design x/y 64/72.
  const deltaX = (targetX - 64) * screenPerDesign;
  const deltaY = (targetY - 72) * screenPerDesign;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  if (shift) await page.keyboard.down('Shift');
  for (let step = 1; step <= 12; step += 1) {
    await page.mouse.move(startX + (deltaX * step) / 12, startY + (deltaY * step) / 12, { steps: 1 });
  }
  return {
    finish: async () => {
      await page.mouse.up();
      if (shift) await page.keyboard.up('Shift');
      return readPlacement(page);
    },
    canvasBox,
  };
}

async function dragWestHandleTo(page, frame, targetDesignX, { shift = false } = {}) {
  await frame.locator('[data-node-id="stk_card_clarity"]').click({ position: { x: 12, y: 12 } });
  await expect(frame.locator('.ov-handle-w')).toBeVisible();
  const canvasBox = await frame.locator('[data-node-id="cvs_showcase"]').boundingBox();
  const handleBox = await frame.locator('.ov-handle-w').boundingBox();
  const screenPerDesign = canvasBox.width / 1120;
  const startX = handleBox.x + handleBox.width / 2;
  const startY = handleBox.y + handleBox.height / 2;
  const deltaX = (targetDesignX - 64) * screenPerDesign;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  if (shift) await page.keyboard.down('Shift');
  for (let step = 1; step <= 12; step += 1) {
    await page.mouse.move(startX + (deltaX * step) / 12, startY, { steps: 1 });
  }
  return {
    finish: async () => {
      await page.mouse.up();
      if (shift) await page.keyboard.up('Shift');
      return readPlacement(page);
    },
  };
}

async function maxTransitionSeconds(locator) {
  const values = await locator.evaluate((el) =>
    getComputedStyle(el)
      .transitionDuration.split(',')
      .map((value) => {
        const trimmed = value.trim();
        return trimmed.endsWith('ms') ? parseFloat(trimmed) / 1000 : parseFloat(trimmed);
      })
      .filter((value) => Number.isFinite(value)),
  );
  return Math.max(0, ...values);
}

test('offers snap options, snaps with guides and quick animation, and frees movement with Shift', async ({ page }) => {
  const frame = await openStudio(page);
  const card = frame.locator('[data-node-id="stk_card_clarity"]');

  // Options default to canvas and element alignment, with grid off.
  const trigger = page.getByRole('button', { name: 'Snap options', exact: true });
  await trigger.click();
  let panel = page.getByRole('dialog', { name: 'Snap options' });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('switch', { name: 'Enable snapping' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByRole('switch', { name: 'Snap to canvas' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByRole('switch', { name: 'Snap to elements' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByRole('switch', { name: 'Snap to grid' })).toHaveAttribute('aria-checked', 'false');
  await expect(panel.getByRole('button', { name: '8px' })).toBeDisabled();

  await panel.getByRole('switch', { name: 'Snap to grid' }).click();
  await panel.getByRole('button', { name: '16px' }).click();
  await expect(panel.getByRole('button', { name: '16px' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect
    .poll(() => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) || 'null'), SNAP_KEY))
    .toMatchObject({ enabled: true, canvas: true, elements: true, grid: true, gridSize: 16 });

  // Options persist across a reload.
  await page.reload();
  await expect(canvas(page).locator('[data-node-id="cvs_showcase"]')).toBeVisible();
  await trigger.click();
  panel = page.getByRole('dialog', { name: 'Snap options' });
  await expect(panel.getByRole('switch', { name: 'Snap to grid' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByRole('button', { name: '16px' })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('switch', { name: 'Snap to grid' }).click();
  await page.keyboard.press('Escape');

  // Snap animation durations stay quick (well under half a second).
  const frame2 = canvas(page);
  const cardTransition = await maxTransitionSeconds(frame2.locator('[data-node-id="stk_card_clarity"]'));
  expect(cardTransition).toBeGreaterThan(0);
  expect(cardTransition).toBeLessThanOrEqual(0.5);

  // Move the 420-wide card so its left edge is slightly off the canvas center (350).
  const drag = await dragCardTo(page, frame2, 355, 80);
  await expect(frame2.locator('.ov-ghost')).toBeVisible();
  await expect(frame2.locator('.ov-guide-v')).toBeVisible();
  const ghostTransition = await maxTransitionSeconds(frame2.locator('.ov-ghost'));
  expect(ghostTransition).toBeGreaterThan(0);
  expect(ghostTransition).toBeLessThanOrEqual(0.5);
  let placement = await drag.finish();
  expect(placement).toMatchObject({ x: 350, w: 420 });

  // Undo restores the original position.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);
  placement = await readPlacement(page);
  expect(placement).toMatchObject({ x: 64, y: 72, w: 420 });

  // Holding Shift moves freely: same pointer target, no snap and no guides.
  await card.click({ position: { x: 12, y: 12 } });
  const freeDrag = await dragCardTo(page, frame2, 355, 80, { shift: true });
  await expect(frame2.locator('.ov-ghost')).toBeVisible();
  await expect(frame2.locator('.ov-guide')).toHaveCount(0);
  placement = await freeDrag.finish();
  expect(placement.x).toBeGreaterThan(354);
  expect(placement.x).toBeLessThan(356);

  // Undo, then disabling snapping in the popover also allows free placement.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);
  await trigger.click();
  panel = page.getByRole('dialog', { name: 'Snap options' });
  await panel.getByRole('switch', { name: 'Enable snapping' }).click();
  await expect(panel.getByRole('switch', { name: 'Enable snapping' })).toHaveAttribute('aria-checked', 'false');
  await expect(panel.getByRole('switch', { name: 'Snap to canvas' })).toBeDisabled();
  await page.keyboard.press('Escape');

  await frame2.locator('[data-node-id="stk_card_clarity"]').click({ position: { x: 12, y: 12 } });
  const disabledDrag = await dragCardTo(page, frame2, 355, 80);
  await expect(frame2.locator('.ov-ghost')).toBeVisible();
  await expect(frame2.locator('.ov-guide')).toHaveCount(0);
  placement = await disabledDrag.finish();
  expect(placement.x).toBeGreaterThan(354);
  expect(placement.x).toBeLessThan(356);
});

test('snaps elements to the grid, other elements, and canvas edges while resizing', async ({ page }) => {
  const frame = await openStudio(page);

  // Grid-only mode: alignments use the chosen 16px step.
  await page.getByRole('button', { name: 'Snap options', exact: true }).click();
  let panel = page.getByRole('dialog', { name: 'Snap options' });
  await panel.getByRole('switch', { name: 'Snap to canvas' }).click();
  await panel.getByRole('switch', { name: 'Snap to elements' }).click();
  await panel.getByRole('switch', { name: 'Snap to grid' }).click();
  await panel.getByRole('button', { name: '16px' }).click();
  await page.keyboard.press('Escape');

  let drag = await dragCardTo(page, frame, 355, 91);
  await expect(frame.locator('.ov-guide')).toHaveCount(0);
  let placement = await drag.finish();
  expect(placement.x % 16).toBe(0);
  expect(placement.y % 16).toBe(0);
  expect(placement.x).toBe(352);
  expect(placement.y).toBe(96);

  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);

  // Element alignment only: snap the top edge to the existing artwork at y=64.
  await page.getByRole('button', { name: 'Snap options', exact: true }).click();
  panel = page.getByRole('dialog', { name: 'Snap options' });
  await panel.getByRole('switch', { name: 'Snap to grid' }).click();
  await panel.getByRole('switch', { name: 'Snap to elements' }).click();
  await page.keyboard.press('Escape');

  drag = await dragCardTo(page, frame, 200, 67);
  await expect(frame.locator('.ov-guide-h')).toBeVisible();
  placement = await drag.finish();
  expect(placement.y).toBe(64);
  expect(Math.abs(placement.x - 200)).toBeLessThan(0.5);

  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);

  // Canvas alignment: resize the west handle to the canvas left edge (x=0).
  await page.getByRole('button', { name: 'Snap options', exact: true }).click();
  panel = page.getByRole('dialog', { name: 'Snap options' });
  await panel.getByRole('switch', { name: 'Snap to canvas' }).click();
  await page.keyboard.press('Escape');

  const resize = await dragWestHandleTo(page, frame, 5);
  await expect(frame.locator('.ov-guide-v')).toBeVisible();
  placement = await resize.finish();
  expect(placement).toMatchObject({ x: 0, w: 484 });
  expect(placement.h).toBeUndefined();

  // Shift during resize moves the edge freely without snapping.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);
  const freeResize = await dragWestHandleTo(page, frame, 5, { shift: true });
  await expect(frame.locator('.ov-guide')).toHaveCount(0);
  placement = await freeResize.finish();
  expect(placement.x).toBeGreaterThan(4);
  expect(placement.x).toBeLessThan(6);
  expect(placement.x + placement.w).toBeCloseTo(484, 0);
});
