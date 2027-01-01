import { test, expect } from '@playwright/test';

const STORAGE_KEY = 'whiteboard:sites:v1:cell';
const LEGACY_STORAGE_KEY = 'whiteboard:draft:v1:cell';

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

function pageByPath(saved, path) {
  const found = saved.pages.find((candidate) => candidate.path === path);
  if (!found) throw new Error(`No saved page at ${path}`);
  return found;
}

function collectNodes(root) {
  const nodes = [];
  const visit = (node) => {
    nodes.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(root);
  return nodes;
}

function buttonHrefs(saved, pagePath, label) {
  return collectNodes(pageByPath(saved, pagePath).root)
    .filter((node) => node.type === 'button' && node.props.label === label)
    .map((node) => node.props.href);
}

async function openTemplatesFromTopBar(page) {
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Start from a structure' });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('adds, renames, validates, duplicates, deletes, and switches pages', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const switcher = page.locator('.page-switcher-select');

  await page.locator('.sidebar-tab', { hasText: 'Pages' }).click();
  await expect(page.locator('.page-card')).toHaveCount(1);
  await expect(page.locator('.page-card.is-selected .page-home-badge')).toHaveText('Home');
  await expect(page.locator('.page-settings .page-action-button', { hasText: 'Delete' })).toBeDisabled();

  // Add a page: it becomes active and starts empty.
  await page.locator('.pages-toolbar-button', { hasText: 'Add page' }).click();
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  await expect(switcher.locator('option:checked')).toHaveText('Page 2');
  await expect(page.locator('.page-card')).toHaveCount(2);
  await expect(page.locator('.page-card.is-selected .page-card-name')).toHaveText('Page 2');
  await expect(page.locator('.page-card.is-selected .page-card-path')).toHaveText('/page-2');

  let saved = await waitSaved(page);
  expect(saved.schemaVersion).toBe(2);
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/page-2']);
  expect(saved.pages[1].root.children).toEqual([]);
  expect(saved.pages[0].root.children.length).toBe(3);

  // Add a third page, then switch back home from the top-bar page switcher.
  await page.locator('.pages-toolbar-button', { hasText: 'Add page' }).click();
  await expect(switcher.locator('option:checked')).toHaveText('Page 3');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Page 2', 'Page 3']);
  await switcher.selectOption({ label: 'Home' });
  await expect(frame.locator('[data-node-id="sec_hero"]')).toBeVisible();
  await expect(switcher.locator('option:checked')).toHaveText('Home');
  await expect(page.locator('.page-card')).toHaveCount(3);
  await expect(page.locator('.page-card.is-selected .page-card-name')).toHaveText('Home');

  // Open Page 2 from the Pages list, rename it, and give it a path.
  await page.locator('.page-card-main', { hasText: 'Page 2' }).click();
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  await expect(switcher.locator('option:checked')).toHaveText('Page 2');

  const nameInput = page.locator('.page-settings input[aria-label="Page name"]');
  await nameInput.fill('About');
  await expect(switcher.locator('option:checked')).toHaveText('About');
  await expect(page.locator('.page-card.is-selected .page-card-name')).toHaveText('About');

  const pathInput = page.locator('.page-settings .page-path-input');
  await pathInput.fill('About Us');
  await pathInput.press('Enter');
  await expect(page.locator('.page-card.is-selected .page-card-path')).toHaveText('/about-us');
  saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/about-us', '/page-3']);
  expect(saved.pages.map((item) => item.name)).toEqual(['Home', 'About', 'Page 3']);

  // Invalid paths keep the old path and show a helpful inline error.
  await pathInput.fill('/');
  await pathInput.press('Enter');
  await expect(page.locator('.page-settings .field-error')).toContainText('belongs to the home page');
  await expect(page.locator('.page-card.is-selected .page-card-path')).toHaveText('/about-us');
  await pathInput.fill('###');
  await pathInput.press('Enter');
  await expect(page.locator('.page-settings .field-error')).toContainText('lowercase letters');
  await pathInput.fill('/ABOUT-US');
  await pathInput.press('Enter');
  await expect(page.locator('.page-settings .field-error')).toHaveCount(0);

  // Duplicate the active page: a fresh copy is created and selected.
  await page.locator('.page-action-button', { hasText: 'Duplicate' }).click();
  await expect(page.locator('.page-card')).toHaveCount(4);
  await expect(switcher.locator('option:checked')).toHaveText('About copy');
  await expect(page.locator('.page-card.is-selected .page-card-path')).toHaveText('/about-us-copy');
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.name)).toEqual(['Home', 'About', 'About copy', 'Page 3']);
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/about-us', '/about-us-copy', '/page-3']);

  // Delete the active duplicate (confirm accepted): we land back on home and can undo.
  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.page-action-button', { hasText: 'Delete' }).click();
  await expect(page.locator('.page-card')).toHaveCount(3);
  await expect(switcher.locator('option:checked')).toHaveText('Home');
  await expect(frame.locator('[data-node-id="sec_hero"]')).toBeVisible();
  await expect(page.locator('.toast')).toContainText('Deleted page “About copy”');

  saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.name)).toEqual(['Home', 'About', 'Page 3']);

  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await expect(page.locator('.page-card')).toHaveCount(4);
  saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.name)).toEqual(['Home', 'About', 'About copy', 'Page 3']);

  // Cancelling the delete confirmation leaves the project untouched.
  await page.locator('.page-card-main', { hasText: 'Page 3' }).click();
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.locator('.page-action-button', { hasText: 'Delete' }).click();
  await expect(page.locator('.page-card')).toHaveCount(4);
  await expect(switcher.locator('option:checked')).toHaveText('Page 3');
});

test('updates internal links when a page path changes and links buttons to pages in the inspector', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);

  const dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Blog template' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(frame.locator('h1')).toHaveText('Slow ideas, clearly told.');

  const switcher = page.locator('.page-switcher-select');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Blog', 'Sample post', 'About', 'Contact']);
  await switcher.selectOption({ label: 'Blog' });
  await expect(frame.locator('h1')).toHaveText('The journal');

  let saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/blog', '/blog/sample-post', '/about', '/contact']);
  expect(buttonHrefs(saved, '/', 'Read the latest')).toEqual(['/blog']);
  expect(buttonHrefs(saved, '/blog/sample-post', '← All posts')).toEqual(['/blog']);

  // Rename /blog to /journal. Every internal button that pointed at /blog follows the page,
  // while links to the nested sample post stay untouched.
  await page.locator('.sidebar-tab', { hasText: 'Pages' }).click();
  const pathInput = page.locator('.page-settings .page-path-input');
  await expect(pathInput).toHaveValue('/blog');
  await pathInput.fill('/journal');
  await pathInput.press('Enter');
  await expect(page.locator('.page-card.is-selected .page-card-path')).toHaveText('/journal');
  await expect(page.locator('.page-card-main', { hasText: 'Sample post' }).locator('.page-card-path')).toHaveText(
    '/blog/sample-post',
  );

  saved = await waitSaved(page);
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/journal', '/blog/sample-post', '/about', '/contact']);
  expect(buttonHrefs(saved, '/', 'Read the latest')).toEqual(['/journal']);
  // Header and footer both contain a "Blog" link; both follow the page.
  expect(buttonHrefs(saved, '/', 'Blog')).toEqual(['/journal', '/journal']);
  expect(buttonHrefs(saved, '/blog/sample-post', '← All posts')).toEqual(['/journal']);
  expect(buttonHrefs(saved, '/', 'Read the essay →')).toEqual(['/blog/sample-post']);
  // All three article cards on the journal page point at the sample post.
  expect(buttonHrefs(saved, '/journal', 'Read the essay →')).toEqual([
    '/blog/sample-post',
    '/blog/sample-post',
    '/blog/sample-post',
  ]);
  expect(buttonHrefs(saved, '/blog/sample-post', 'Get in touch')).toEqual(['/contact']);

  // Switch home and edit a button's link target through the Inspector's page picker.
  await switcher.selectOption({ label: 'Home' });
  await expect(frame.locator('h1')).toHaveText('Slow ideas, clearly told.');
  await frame.locator('[data-node-id="blg_home_hero_primary"]').click({ position: { x: 30, y: 14 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Button');

  const linkSelect = page.locator('.inspector-fieldset select[aria-label="Link to a page"]');
  await expect(linkSelect).toHaveValue('/journal');
  await linkSelect.selectOption('/about');
  await expect(page.locator('.inspector-fieldset input[aria-label="Or enter a custom link"]')).toHaveValue('/about');
  saved = await waitSaved(page);
  expect(buttonHrefs(saved, '/', 'Read the latest')).toEqual(['/about']);
});

test('template gallery applies the blog, e-commerce, and art portfolio templates', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const switcher = page.locator('.page-switcher-select');

  // Dialog opens, closes with Escape, and lists all seven templates.
  let dialog = await openTemplatesFromTopBar(page);
  await expect(dialog.locator('.template-card')).toHaveCount(7);
  await expect(dialog.locator('.template-card h3')).toHaveText([
    'Neutral starter',
    'Blog',
    'E-commerce',
    'Art portfolio',
    'Creative studio',
    'Café',
    'Personal',
  ]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Blog template
  dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Blog template' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.toast')).toContainText('Applied the Blog template');
  await expect(frame.locator('h1')).toHaveText('Slow ideas, clearly told.');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Blog', 'Sample post', 'About', 'Contact']);
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');

  let saved = await waitSaved(page);
  expect(saved.name).toBe('Field Notes');
  expect(saved.theme.name).toBe('Mono');
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/blog', '/blog/sample-post', '/about', '/contact']);

  await switcher.selectOption({ label: 'Sample post' });
  await expect(frame.locator('h1')).toHaveText('The quiet power of a small archive');
  await switcher.selectOption({ label: 'Contact' });
  await expect(frame.locator('h1')).toHaveText('Say hello');

  // Undo restores the previous starter, redo brings the blog back.
  await page.locator('.topbar-icon-button[aria-label="Undo"]').click();
  await expect(switcher.locator('option')).toHaveText(['Home']);
  await expect(frame.locator('[data-node-id="sec_hero"]')).toBeVisible();
  saved = await waitSaved(page);
  expect(saved.name).toBe('Neutral starter');
  expect(saved.pages.map((item) => item.path)).toEqual(['/']);
  await page.locator('.topbar-icon-button[aria-label="Redo"]').click();
  await expect(switcher.locator('option')).toHaveText(['Home', 'Blog', 'Sample post', 'About', 'Contact']);

  // E-commerce template
  dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use E-commerce template' }).click();
  await expect(page.locator('.toast')).toContainText('Applied the E-commerce template');
  await expect(frame.locator('h1')).toHaveText('Everyday goods, thoughtfully made.');
  await expect(switcher.locator('option')).toHaveText([
    'Home',
    'Shop',
    'Stoneware mug',
    'Canvas tote',
    'Linen notebook',
    'About',
  ]);
  saved = await waitSaved(page);
  expect(saved.name).toBe('Common Goods');
  expect(saved.pages.map((item) => item.path)).toEqual([
    '/',
    '/shop',
    '/product/stoneware-mug',
    '/product/canvas-tote',
    '/product/linen-notebook',
    '/about',
  ]);

  await switcher.selectOption({ label: 'Shop' });
  await expect(frame.locator('h1')).toHaveText('Shop all');
  await expect(frame.getByText('View product →')).toHaveCount(3);
  await switcher.selectOption({ label: 'Stoneware mug' });
  await expect(frame.locator('h1')).toHaveText('Stoneware mug');
  saved = await waitSaved(page);
  expect(buttonHrefs(saved, '/', 'Shop the collection')).toEqual(['/shop']);
  expect(buttonHrefs(saved, '/product/stoneware-mug', '← Back to shop')).toEqual(['/shop']);
  expect(buttonHrefs(saved, '/product/stoneware-mug', 'Add to cart')).toEqual(['#']);

  // Art portfolio template
  dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Art portfolio template' }).click();
  await expect(page.locator('.toast')).toContainText('Applied the Art portfolio template');
  await expect(frame.locator('h1')).toHaveText('Paintings for quiet rooms.');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Works', 'About', 'Contact']);
  saved = await waitSaved(page);
  expect(saved.name).toBe('Mara Ellis');
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/works', '/about', '/contact']);

  const canvasNode = collectNodes(saved.pages[0].root).find((node) => node.type === 'canvas');
  expect(canvasNode?.id).toBe('art_home_canvas');
  expect(canvasNode?.children).toHaveLength(6);
  expect(canvasNode?.children.every((node) => Boolean(node.placement))).toBe(true);
  await expect(frame.locator('[data-node-id="art_home_canvas"]')).toBeVisible();

  // Art portfolio artwork elements use square corners (no border radius).
  const heroRadius = await frame
    .locator('[data-node-id="art_home_canvas_image_1"]')
    .evaluate((el) => getComputedStyle(el).borderRadius);
  expect(heroRadius).toBe('0px');

  await switcher.selectOption({ label: 'Works' });
  const workRadius = await frame
    .locator('[data-node-id="art_works_work_tidal_image"]')
    .evaluate((el) => getComputedStyle(el).borderRadius);
  expect(workRadius).toBe('0px');
  await expect(frame.locator('h1')).toHaveText('Works');
  const worksGallery = saved.pages[1].root.children.find((node) => node.id === 'art_works_gallery')?.children?.[0];
  expect(worksGallery?.children).toHaveLength(6);
  await switcher.selectOption({ label: 'About' });
  await expect(frame.locator('h1')).toHaveText('Mara Ellis');
  await switcher.selectOption({ label: 'Contact' });
  await expect(frame.locator('h1')).toHaveText('Contact');
});

test('template gallery applies the creative studio, café, and personal templates', async ({ page }) => {
  await openStudio(page);
  const frame = canvas(page);
  const switcher = page.locator('.page-switcher-select');

  // Creative studio template.
  let dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Creative studio template' }).click();
  await expect(page.locator('.toast')).toContainText('Applied the Creative studio template');
  await expect(frame.locator('h1')).toHaveText('Considered design for small teams with big ideas.');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Services', 'Work', 'About', 'Contact']);
  let saved = await waitSaved(page);
  expect(saved.name).toBe('Fieldwork Studio');
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/services', '/work', '/about', '/contact']);
  await switcher.selectOption({ label: 'Services' });
  await expect(frame.locator('h1')).toHaveText('Services');
  await switcher.selectOption({ label: 'Work' });
  await expect(frame.locator('h1')).toHaveText('Selected work');
  await switcher.selectOption({ label: 'Contact' });
  await expect(frame.locator('h1')).toHaveText('Tell us what you are making.');

  // Café template.
  dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Café template' }).click();
  await expect(page.locator('.toast')).toContainText('Applied the Café template');
  await expect(frame.locator('h1')).toHaveText('Slow mornings, warm plates.');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Menu', 'Story', 'Visit']);
  saved = await waitSaved(page);
  expect(saved.name).toBe('Hearth & Crumb');
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/menu', '/story', '/visit']);
  await switcher.selectOption({ label: 'Menu' });
  await expect(frame.locator('h1')).toHaveText('Menu');
  await expect(frame.getByText('Country sourdough')).toBeVisible();
  await switcher.selectOption({ label: 'Visit' });
  await expect(frame.locator('h1')).toHaveText('Come by for a cup.');

  // Personal template.
  dialog = await openTemplatesFromTopBar(page);
  await dialog.getByRole('button', { name: 'Use Personal template' }).click();
  await expect(page.locator('.toast')).toContainText('Applied the Personal template');
  await expect(frame.locator('h1')).toHaveText('Calm, useful tools for everyday work.');
  await expect(switcher.locator('option')).toHaveText(['Home', 'Projects', 'About', 'Contact']);
  saved = await waitSaved(page);
  expect(saved.name).toBe('Alex Morgan');
  expect(saved.pages.map((item) => item.path)).toEqual(['/', '/projects', '/about', '/contact']);
  await switcher.selectOption({ label: 'Projects' });
  await expect(frame.locator('h1')).toHaveText('Projects');
  await expect(frame.getByText('Field Notebook')).toBeVisible();
  await switcher.selectOption({ label: 'Contact' });
  await expect(frame.locator('h1')).toHaveText('Say hello.');
});

test('migrates a legacy single-page draft into the home page of a project', async ({ page }) => {
  const legacy = {
    schemaVersion: 1,
    id: 'site_legacy',
    name: 'Legacy draft',
    theme: {
      name: 'Mono',
      colors: {
        background: '#ffffff',
        surface: '#f4f4f2',
        text: '#171717',
        mutedText: '#666666',
        primary: '#171717',
        primaryContrast: '#ffffff',
        accent: '#525252',
        accentContrast: '#ffffff',
        border: '#e4e4e2',
      },
      fonts: { heading: 'sans', body: 'sans' },
    },
    root: {
      id: 'root',
      type: 'page',
      props: {},
      style: {},
      children: [
        {
          id: 'sec_legacy',
          type: 'section',
          props: {},
          style: { background: { token: 'background' }, paddingX: 24, paddingY: 48, gap: 16, maxWidth: 1120 },
          children: [
            {
              id: 'hdg_legacy',
              type: 'heading',
              props: { text: 'A legacy headline', level: 1 },
              style: {},
            },
          ],
        },
      ],
    },
  };

  await page.addInitScript(
    ({ legacyKey, legacyValue }) => {
      window.localStorage.setItem(legacyKey, JSON.stringify(legacyValue));
    },
    { legacyKey: LEGACY_STORAGE_KEY, legacyValue: legacy },
  );
  await page.goto('/studio');
  const frame = canvas(page);
  await expect(frame.locator('[data-node-id="hdg_legacy"]')).toContainText('A legacy headline');
  await expect(page.locator('.page-switcher-select option')).toHaveText(['Home']);
  await expect(page.locator('.site-name-input')).toHaveValue('Legacy draft');

  const saved = await waitSaved(page);
  expect(saved.schemaVersion).toBe(2);
  expect(saved.pages).toHaveLength(1);
  expect(saved.pages[0]).toMatchObject({ name: 'Home', path: '/' });
  expect(saved.pages[0].root.children[0].id).toBe('sec_legacy');
  const legacyStillStored = await page.evaluate((key) => window.localStorage.getItem(key), LEGACY_STORAGE_KEY);
  expect(legacyStillStored).toBeNull();
});

test('creates a blank multi-page-ready site and restores pages after reload', async ({ page }) => {
  await openStudio(page);

  page.once('dialog', (dialog) => dialog.accept());
  await page.locator('.topbar-icon-button[title="New blank site"]').click();
  const frame = canvas(page);
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  await expect(page.locator('.page-switcher-select option')).toHaveText(['Home']);

  // Add a heading on the blank home page (wrapped in a section), then add a second page.
  await page.locator('.palette-item', { hasText: 'A short title that introduces a section.' }).click();
  await expect(frame.locator('h2')).toHaveText('A clear headline');
  await page.locator('.sidebar-tab', { hasText: 'Pages' }).click();
  await page.locator('.pages-toolbar-button', { hasText: 'Add page' }).click();
  await expect(frame.locator('.sb-empty-page')).toBeVisible();
  const pathInput = page.locator('.page-settings .page-path-input');
  const nameInput = page.locator('.page-settings input[aria-label="Page name"]');
  await nameInput.fill('Studio');
  await pathInput.fill('/studio');
  await pathInput.press('Enter');
  await expect(page.locator('.page-card.is-selected .page-card-name')).toHaveText('Studio');

  let saved = await waitSaved(page);
  expect(saved.pages.map((item) => [item.name, item.path])).toEqual([
    ['Home', '/'],
    ['Studio', '/studio'],
  ]);
  expect(saved.pages[0].root.children).toHaveLength(1);
  expect(saved.pages[1].root.children).toEqual([]);

  // Reload: active page returns to home, and both pages survive.
  await page.reload();
  await expect(canvas(page).locator('h2')).toHaveText('A clear headline');
  await expect(page.locator('.page-switcher-select option')).toHaveText(['Home', 'Studio']);
  await expect(page.locator('.page-switcher-select')).toHaveValue('page_home');
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');

  await page.locator('.page-switcher-select').selectOption({ label: 'Studio' });
  await expect(canvas(page).locator('.sb-empty-page')).toBeVisible();
  saved = await waitSaved(page);
  expect(saved.pages[1].path).toBe('/studio');
});
