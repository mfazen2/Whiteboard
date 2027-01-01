import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const STORAGE_KEY = 'whiteboard:sites:v1:cell';

function findSavedNode(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findSavedNode(child, id);
    if (found) return found;
  }
  return null;
}

function canvas(page) {
  return page.frameLocator('iframe.canvas-frame');
}

async function openStudio(page) {
  await page.goto('/studio');
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
}

async function waitSaved(page) {
  await page.waitForTimeout(500);
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const collection = JSON.parse(raw);
    const sorted = [...collection.sites].sort((a, b) => b.updatedAt - a.updatedAt);
    return sorted[0]?.project ?? null;
  }, STORAGE_KEY);
}

function homeRoot(saved) {
  const home = saved.pages.find((page) => page.path === '/');
  if (!home) throw new Error('Saved project has no home page');
  return home.root;
}

async function startPaletteDrag(page, itemText) {
  const item = page.locator('.palette-item', { hasText: itemText });
  await item.scrollIntoViewIfNeeded();
  const box = await item.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 18, box.y + box.height / 2 + 6, { steps: 3 });
}

test('selects, resizes, moves, and undoes free-positioned elements', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const card = frame.locator('[data-node-id="stk_card_clarity"]');

  await card.click({ position: { x: 60, y: 40 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Stack');
  await expect(frame.locator('.ov-label')).toHaveText('Stack');
  await expect(frame.locator('.ov-handle')).toHaveCount(8);

  const before = await card.boundingBox();
  const handle = await frame.locator('.ov-handle-se').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + 48, handle.y + 36, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);

  let saved = await waitSaved(page);
  let savedCard = homeRoot(saved).children[1].children[0].children[0];
  const after = await card.boundingBox();
  expect(after.width).toBeGreaterThan(before.width + 25);
  expect(after.height).toBeGreaterThan(before.height + 18);
  expect(savedCard.placement.w).toBeGreaterThan(420);
  expect(savedCard.placement.h).toBeGreaterThan(100);

  // Undo the resize, then redo it.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);
  saved = await waitSaved(page);
  savedCard = homeRoot(saved).children[1].children[0].children[0];
  expect(savedCard.placement).toMatchObject({ x: 64, y: 72, w: 420 });
  expect(savedCard.placement.h).toBeUndefined();
  await expect(page.locator('.topbar-icon-button[aria-label="Redo"]')).toBeEnabled();

  await page.locator('.topbar-icon-button[aria-label="Redo"]').click();
  await page.waitForTimeout(250);
  saved = await waitSaved(page);
  savedCard = homeRoot(saved).children[1].children[0].children[0];
  expect(savedCard.placement.w).toBeGreaterThan(420);

  // Drag the resized card by its own padding (not a text child) to a new position; width/height are preserved.
  const resizedBox = await card.boundingBox();
  const startX = resizedBox.x + 12;
  const startY = resizedBox.y + 12;
  const beforeMove = { ...savedCard.placement };
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 30, startY + 20, { steps: 4 });
  await page.mouse.move(startX + 82, startY + 56, { steps: 8 });
  await expect(frame.locator('.ov-ghost')).toBeVisible();
  await page.mouse.up();
  await page.waitForTimeout(300);

  saved = await waitSaved(page);
  const savedCanvas = homeRoot(saved).children[1].children[0];
  savedCard = findSavedNode(savedCanvas, 'stk_card_clarity');
  expect(savedCard.placement.x).toBeGreaterThan(beforeMove.x + 60);
  expect(savedCard.placement.y).toBeGreaterThan(beforeMove.y + 35);
  expect(savedCard.placement.w).toBe(beforeMove.w);
  expect(savedCard.placement.h).toBe(beforeMove.h);
  // Repositioning inside the same canvas does not silently change reading order.
  expect(savedCanvas.children.map((child) => child.id)).toEqual([
    'stk_card_clarity',
    'stk_card_palette',
    'img_art',
    'btn_canvas',
  ]);
  await expect(frame.locator('.ov-label')).toHaveText('Stack');

  // Keyboard shortcuts work while the canvas iframe has focus.
  await page.keyboard.press('Delete');
  await expect(card).toHaveCount(0);
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  await page.keyboard.press('Control+z');
  await expect(card).toBeVisible();
});

test('drags palette blocks into a free canvas and wraps root click-inserts in a section', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const canvasNode = frame.locator('[data-node-id="cvs_showcase"]');
  const canvasBox = await canvasNode.boundingBox();
  const dropX = canvasBox.x + canvasBox.width * 0.46;
  const dropY = canvasBox.y + canvasBox.height * 0.9;

  await startPaletteDrag(page, 'A short title that introduces a section.');
  await page.mouse.move(dropX - 90, dropY - 50, { steps: 10 });
  await page.mouse.move(dropX, dropY, { steps: 8 });

  await expect(frame.locator('.ov-ghost')).toBeVisible();
  await expect(frame.locator('.ov-chip')).toHaveText('Heading');
  await page.mouse.up();

  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');
  let saved = await waitSaved(page);
  let savedCanvas = homeRoot(saved).children[1].children[0];
  expect(savedCanvas.children).toHaveLength(5);
  const inserted = savedCanvas.children[savedCanvas.children.length - 1];
  expect(inserted.type).toBe('heading');
  expect(inserted.placement).toBeTruthy();
  expect(inserted.placement.w).toBeGreaterThan(100);
  await expect(frame.locator('[data-node-id="' + inserted.id + '"]')).toContainText('A clear headline');

  // Undo removes the inserted block.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(250);
  saved = await waitSaved(page);
  expect(homeRoot(saved).children[1].children[0].children).toHaveLength(4);
  await expect(frame.locator('[data-node-id="' + inserted.id + '"]')).toHaveCount(0);

  // Deselect, then click-add a Row. On the page root it becomes a new section with the row inside.
  await page.locator('.topbar-theme').click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  await page.locator('.palette-item', { hasText: 'Places items side by side and wraps them when space runs out.' }).click();

  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Row');
  await expect(page.locator('.inspector-tab.is-active')).toHaveText('Content');
  await expect(page.locator('.toggle-row')).toContainText('Wrap items');
  saved = await waitSaved(page);
  expect(homeRoot(saved).children).toHaveLength(4);
  const wrapper = homeRoot(saved).children[3];
  expect(wrapper.type).toBe('section');
  expect(wrapper.children).toHaveLength(1);
  expect(wrapper.children[0].type).toBe('row');
  await expect(frame.locator('[data-node-id="' + wrapper.children[0].id + '"]')).toBeVisible();
});

test('applies theme palettes and fonts while keeping custom element colors', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const heading = frame.locator('[data-node-id="hdg_hero"]');

  await heading.click({ position: { x: 80, y: 30 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');
  await page.locator('.inspector-tab', { hasText: 'Style' }).click();

  const hex = page.locator('.inspector-fieldset .color-hex-input');
  await hex.fill('#b91c1c');
  await hex.press('Enter');
  await expect(page.locator('.inspector-fieldset .color-current')).toHaveText('Custom color');
  await expect(heading).toHaveCSS('color', 'rgb(185, 28, 28)');

  // Switch the site palette to Forest from the theme panel.
  await page.locator('.topbar-theme').click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  await page
    .locator('.palette-card')
    .filter({ has: page.locator('.palette-name', { hasText: /^Forest$/ }) })
    .click();

  let saved = await waitSaved(page);
  expect(saved.theme.name).toBe('Forest');
  expect(saved.theme.colors.primary).toBe('#23613a');
  expect(saved.theme.colors.background).toBe('#fbfcf8');

  // The custom heading color is a literal and does not change with the palette...
  await expect(heading).toHaveCSS('color', 'rgb(185, 28, 28)');
  // ...while theme-linked colors update everywhere.
  await expect(frame.locator('[data-node-id="btn_hero"]')).toHaveCSS('background-color', 'rgb(35, 97, 58)');
  await expect(
    frame.locator('.site-root').evaluate((el) => getComputedStyle(el).getPropertyValue('--color-primary').trim()),
  ).resolves.toBe('#23613a');

  // Font pairing only changes fonts; palette colors stay intact.
  await page.locator('.font-pairing', { hasText: 'Editorial' }).click();
  saved = await waitSaved(page);
  expect(saved.theme.fonts).toEqual({ heading: 'serif', body: 'sans' });
  expect(saved.theme.colors.primary).toBe('#23613a');
  await expect(heading).toHaveCSS('font-family', /Georgia/i);

  // Selecting a theme swatch restores a linked color on the element.
  await heading.click({ position: { x: 80, y: 30 } });
  await page.locator('.inspector-tab', { hasText: 'Style' }).click();
  await page.locator('.color-swatch[aria-label^="Primary"]').click();
  await expect(page.locator('.inspector-fieldset .color-current')).toHaveText('Theme · Primary');
  await expect(heading).toHaveCSS('color', 'rgb(35, 97, 58)');
});

test('edits copy and reorders layers from the Layers panel with undo support', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const card = frame.locator('[data-node-id="stk_card_clarity"]');

  // Edit the heading text through the Content tab.
  await frame.locator('[data-node-id="hdg_hero"]').click({ position: { x: 80, y: 30 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');
  const textArea = page.locator('.inspector-fieldset textarea').first();
  await expect(textArea).toHaveValue('A calm place for your ideas.');
  await textArea.fill('A clearer place for bold ideas.');
  await expect(frame.locator('h1')).toHaveText('A clearer place for bold ideas.');
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await expect(frame.locator('h1')).toHaveText('A calm place for your ideas.');
  await page.locator('.topbar-icon-button[aria-label="Redo"]').click();
  await expect(frame.locator('h1')).toHaveText('A clearer place for bold ideas.');

  // Layer actions: reorder and outdent a child of a canvas group.
  await frame.locator('[data-node-id="txt_clarity"]').click({ position: { x: 50, y: 14 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Text');
  await page.locator('.sidebar-tab', { hasText: 'Layers' }).click();
  await expect(page.locator('.layer-row.is-selected')).toContainText('Text “Drag components');
  await expect(page.locator('.layer-row[data-layer-selected="true"]')).toContainText('Text “Drag components');

  await expect(page.locator('.layer-action[aria-label="Move layer up"]')).toBeEnabled();
  await page.locator('.layer-action[aria-label="Move layer up"]').click();
  await page.waitForTimeout(250);
  let saved = await waitSaved(page);
  const group = homeRoot(saved).children[1].children[0].children[0];
  expect(group.children.map((child) => child.id)).toEqual(['txt_clarity', 'hdg_clarity']);
  await expect(card.locator(':scope > div').first()).toHaveAttribute('data-node-id', 'txt_clarity');

  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await page.waitForTimeout(200);
  saved = await waitSaved(page);
  expect(homeRoot(saved).children[1].children[0].children[0].children.map((child) => child.id)).toEqual([
    'hdg_clarity',
    'txt_clarity',
  ]);

  // Outdent the text onto the canvas: it becomes a free-positioned direct canvas child.
  await page.locator('.layer-action[aria-label="Outdent layer"]').click();
  await page.waitForTimeout(300);
  saved = await waitSaved(page);
  const canvasNode = homeRoot(saved).children[1].children[0];
  const moved = canvasNode.children.find((child) => child.id === 'txt_clarity');
  expect(moved).toBeTruthy();
  expect(moved.placement).toBeTruthy();
  expect(canvasNode.children[0].children.map((child) => child.id)).toEqual(['hdg_clarity']);
  await expect(page.locator('.layer-row.is-selected .layer-tag')).toHaveText('free');
  await expect(frame.locator('.ov-handle')).toHaveCount(8);

  // Duplicate and delete through the toolbar.
  await page.locator('.layer-action[aria-label="Duplicate layer"]').click();
  await page.waitForTimeout(250);
  saved = await waitSaved(page);
  expect(homeRoot(saved).children[1].children[0].children).toHaveLength(6);
  await page.locator('.layer-action[aria-label="Delete layer"]').click();
  await page.waitForTimeout(250);
  saved = await waitSaved(page);
  expect(homeRoot(saved).children[1].children[0].children).toHaveLength(5);
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
});

test('previews motion, stacks the canvas on mobile, and exports a working static page', async ({ page }, testInfo) => {
  await openStudio(page);
  const frame = canvas(page);

  // Enter Preview mode: iframe gets a fixed viewport height and motion starts.
  await page.locator('.topbar-mode', { hasText: 'Preview' }).click();
  await expect
    .poll(async () => (await page.locator('.stage-frame').boundingBox()).height)
    .toBeLessThan(700);
  await expect(frame.locator('html')).toHaveClass(/motion-ready/);
  await expect(frame.locator('.ov-layer')).toHaveCount(0);
  const featureCard = frame.locator('[data-node-id="stk_feature_theme"]');
  await expect(featureCard).not.toHaveClass(/sb-visible/);

  // Scrolling inside the preview triggers scroll animations.
  await featureCard.scrollIntoViewIfNeeded();
  await expect(featureCard).toHaveClass(/sb-visible/, { timeout: 4000 });
  // Load animations finish at full opacity once their duration has elapsed.
  await expect
    .poll(() => frame.locator('[data-node-id="hdg_hero"]').evaluate((el) => getComputedStyle(el).opacity))
    .toBe('1');

  // Replay resets the iframe scroll and scroll-triggered visibility.
  await page.locator('.topbar-replay').click();
  await expect(featureCard).not.toHaveClass(/sb-visible/);
  await expect(frame.locator('html')).toHaveClass(/motion-ready/);

  // Exit preview.
  await page.locator('.topbar-mode', { hasText: 'Edit' }).click();
  await expect(frame.locator('html')).not.toHaveClass(/motion-ready/);
  await expect(frame.locator('.ov-layer')).toHaveCount(1);

  // Mobile width stacks the canvas and hides resize handles.
  await page.locator('.topbar-device[aria-label^="Mobile"]').click();
  const mobileWidth = await page.locator('.stage-frame').evaluate((el) => el.getBoundingClientRect().width);
  expect(Math.round(mobileWidth)).toBe(390);
  const stacked = await frame.locator('[data-node-id="stk_card_clarity"]').evaluate((el) => ({
    position: getComputedStyle(el).position,
    width: Math.round(el.getBoundingClientRect().width),
  }));
  expect(stacked.position).toBe('static');
  expect(stacked.width).toBeLessThan(390);
  // Click the card's own padding so the Stack container is selected, not the heading inside it.
  await frame.locator('[data-node-id="stk_card_clarity"]').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Stack');
  await expect(frame.locator('.ov-handle')).toHaveCount(0);

  // Back to desktop, then export the current draft.
  await page.locator('.topbar-device[aria-label^="Desktop"]').click();
  const downloadPromise = page.waitForEvent('download');
  await page.locator('.topbar-export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('neutral-starter.html');
  const exportPath = testInfo.outputPath('neutral-starter.html');
  await download.saveAs(exportPath);
  const html = fs.readFileSync(exportPath, 'utf8');
  expect(html.startsWith('<!doctype html>')).toBe(true);
  expect(html).toContain('<main class="site-root" data-mode="publish">');
  expect(html).toContain('class="sb-cvs_showcase"');
  expect(html).toContain('motion-ready');
  expect(html).not.toContain('topbar');
  expect(html).not.toContain('canvas-frame');
  expect(html).not.toContain('class="sb-empty-hint');
  await expect(page.locator('.toast')).toContainText('Exported neutral-starter.html');

  // Open the exported file on its own: static content renders and motion reveals on scroll.
  const exportPage = await page.context().newPage();
  const exportErrors = [];
  exportPage.on('pageerror', (error) => exportErrors.push(error.message));
  await exportPage.goto('file://' + exportPath, { waitUntil: 'load' });
  await expect(exportPage.locator('h1')).toHaveText('A calm place for your ideas.');
  await expect(exportPage.locator('.site-root')).toHaveAttribute('data-mode', 'publish');
  await exportPage.locator('[data-node-id="stk_feature_theme"]').scrollIntoViewIfNeeded();
  await expect(exportPage.locator('[data-node-id="stk_feature_theme"]')).toHaveClass(/sb-visible/);
  expect(exportErrors).toEqual([]);
  await exportPage.close();
});

test('starts from a blank site and restores the local draft after reload', async ({ page }) => {
  await openStudio(page);

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.topbar-icon-button[title="New blank site"]').click();

  const frame = canvas(page);
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  let saved = await waitSaved(page);
  expect(homeRoot(saved).children).toEqual([]);

  // Click-add a heading with no selection: it is wrapped in a new section.
  await page.locator('.palette-item', { hasText: 'A short title that introduces a section.' }).click();
  await expect(frame.locator('[data-node-id]')).toHaveCount(2);
  await expect(frame.locator('h2')).toHaveText('A clear headline');
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');

  saved = await waitSaved(page);
  expect(homeRoot(saved).children).toHaveLength(1);
  expect(homeRoot(saved).children[0].type).toBe('section');
  expect(homeRoot(saved).children[0].children[0].type).toBe('heading');

  // Reload: the draft comes back from local storage, not the starter.
  await page.reload();
  await expect(canvas(page).locator('h2')).toHaveText('A clear headline');
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toHaveCount(0);
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  saved = await waitSaved(page);
  expect(homeRoot(saved).children[0].children[0].props.text).toBe('A clear headline');
});
