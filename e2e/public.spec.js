import { test, expect } from '@playwright/test';

const SITES_KEY = 'whiteboard:sites:v1:cell';
const LEGACY_PROJECT_KEY = 'whiteboard:site:v2:cell';

function canvas(page) {
  return page.frameLocator('iframe.canvas-frame');
}

async function readProject(page) {
  await page.waitForTimeout(500);
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const collection = JSON.parse(raw);
    const sorted = [...collection.sites].sort((a, b) => b.updatedAt - a.updatedAt);
    return sorted[0]?.project ?? null;
  }, SITES_KEY);
}

async function readCollection(page) {
  await page.waitForTimeout(150);
  return page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) || 'null'), SITES_KEY);
}

async function openTemplatesFromTopBar(page) {
  await page.getByRole('button', { name: 'Browse templates', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Start from a structure' });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function horizontalOverflow(frame) {
  return frame.locator('html').evaluate((html) => {
    const doc = html.ownerDocument;
    const win = doc.defaultView;
    const root = doc.querySelector('.site-root');
    const viewport = doc.documentElement.clientWidth;
    if (!root || !win) return { viewport, htmlScroll: 0, bodyScroll: 0, rootScroll: 0, rootClient: 0, offenders: [] };
    const offenders = [];
    for (const el of root.querySelectorAll('[data-node-id]')) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Elements intentionally clipped inside a canvas or overflowing ancestor are fine.
      let ancestor = el.parentElement;
      let clippedByAncestor = false;
      while (ancestor && ancestor !== root) {
        const style = win.getComputedStyle(ancestor);
        if (style.overflowX === 'hidden' || style.overflowX === 'clip') {
          clippedByAncestor = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (!clippedByAncestor && rect.right > viewport + 1) {
        offenders.push(`${el.getAttribute('data-node-id')} (${Math.round(rect.right)} > ${viewport})`);
      }
    }
    return {
      viewport,
      htmlScroll: doc.documentElement.scrollWidth,
      bodyScroll: doc.body.scrollWidth,
      rootScroll: root.scrollWidth,
      rootClient: root.clientWidth,
      offenders: offenders.slice(0, 8),
    };
  });
}

test('home and about pages present Whiteboard and route into the profile and studio', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Whiteboard/);
  await expect(page.locator('.home-hero h1')).toHaveText('A calmer way to build a website.');
  await expect(page.locator('.home-hero-actions').getByRole('link', { name: /Open studio/ })).toHaveCSS(
    'color',
    'rgb(255, 255, 255)',
  );
  await expect(page.locator('.public-nav-links .public-nav-link')).toHaveText(['Home', 'About', 'Profile']);
  await expect(page.locator('.home-hero-actions').getByRole('link', { name: 'Open studio', exact: true }).locator('svg')).toHaveCount(0);
  await expect(page.locator('.public-nav-actions').getByRole('link', { name: 'Open studio', exact: true }).locator('svg')).toHaveCount(0);
  await expect(page.locator('.home-templates-section h2')).toHaveText('Six quiet templates, ready to make yours.');
  await expect(page.locator('.home-template-card')).toHaveCount(6);
  await expect(page.locator('.home-bento-section .public-section-heading h2')).toHaveText(
    "Everything a small site needs. Nothing it doesn't.",
  );
  await expect(page.locator('.bento-palette-chip')).toHaveCount(12);

  // Home → About via the main navigation.
  await page.locator('.public-nav-links').getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('.about-hero h1')).toHaveText('A small, careful tool for the web.');
  await expect(page.locator('.about-principle-card')).toHaveCount(6);
  await expect(page.locator('.about-status-card')).toHaveCount(2);
  await expect(page.locator('.about-status-card').first()).toContainText('Available today');
  await expect(page.locator('.about-status-card').nth(1)).toContainText('Coming next');

  // About → Profile via the main navigation.
  await page.locator('.public-nav-links').getByRole('link', { name: 'Profile', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.locator('#profile-sites-title')).toHaveText('Your websites');
  await expect(page.locator('.site-card')).toHaveCount(1);
  await expect(page.locator('.site-card h3')).toHaveText('Neutral starter');
  const preview = page
    .locator('.site-card')
    .filter({ has: page.locator('h3', { hasText: /^Neutral starter$/ }) })
    .frameLocator('iframe');
  await expect(preview.locator('h1')).toHaveText('A calm place for your ideas.');

  // Profile → Studio via the main nav CTA.
  await page.locator('.public-nav-actions').getByRole('link', { name: /Open studio/ }).click();
  await expect(page).toHaveURL(/\/studio\?site=site_starter$/);
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
  await expect(page.locator('.site-name-input')).toHaveValue('Neutral starter');

  // The top-left Whiteboard icon always links home; browser Back returns to the studio.
  await expect(page.getByRole('link', { name: 'Whiteboard home', exact: true }).first()).toBeVisible();
  await page.locator('.topbar').getByRole('link', { name: 'Whiteboard home', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.home-hero h1')).toHaveText('A calmer way to build a website.');
  await page.goBack();
  await expect(page).toHaveURL(/\/studio\?site=site_starter$/);
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();

  // A missing path gets a useful 404 with a way home.
  await page.goto('/not-a-real-page');
  await expect(page.locator('.notfound-main h1')).toHaveText('This page wandered off.');
  await page.getByRole('link', { name: 'Back to home', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.home-hero h1')).toHaveText('A calmer way to build a website.');
});

test('profile edits, persists, and manages a collection of websites', async ({ page }) => {
  await page.goto('/profile');
  await expect(page.locator('.profile-heading-row h1')).toHaveText('Your Name');
  await expect(page.locator('.site-card')).toHaveCount(1);

  // Edit profile: validation first, then save valid details.
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Display name', { exact: true }).fill('');
  await page.getByLabel('Handle', { exact: true }).fill('x');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.locator('.profile-error')).toHaveCount(2);
  await expect(page.locator('.profile-error').first()).toContainText('Add a display name');

  await page.getByLabel('Display name', { exact: true }).fill('Mara Ellis');
  await page.getByLabel('Handle', { exact: true }).fill('Mara Studio');
  await page.getByLabel('Bio', { exact: true }).fill('Painter and printmaker working from a small studio on the coast.');
  await page.getByLabel('Location', { exact: true }).fill('North Coast');
  await page.getByRole('button', { name: 'Save profile' }).click();

  await expect(page.locator('.profile-heading-row h1')).toHaveText('Mara Ellis');
  await expect(page.locator('.profile-handle')).toHaveText('@mara-studio');
  await expect(page.locator('.profile-bio')).toHaveText('Painter and printmaker working from a small studio on the coast.');
  await expect(page.locator('.profile-meta')).toContainText('North Coast');
  await expect(page.locator('.profile-notice')).toHaveText('Profile saved.');
  await expect(page.locator('.profile-avatar')).toHaveText('ME');

  let stored = await readCollection(page);
  expect(stored.profile).toMatchObject({
    name: 'Mara Ellis',
    handle: 'mara-studio',
    location: 'North Coast',
  });

  // Profile changes survive a reload.
  await page.reload();
  await expect(page.locator('.profile-heading-row h1')).toHaveText('Mara Ellis');
  await expect(page.locator('.profile-handle')).toHaveText('@mara-studio');

  // New website: Blog template opens directly in the studio.
  await page.getByRole('button', { name: 'New website' }).click();
  let dialog = page.getByRole('dialog', { name: 'Choose a starting point' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.template-card')).toHaveCount(8);
  await dialog.getByRole('button', { name: 'Create Blog' }).click();
  await expect(page).toHaveURL(/\/studio\?site=/);
  await expect(canvas(page).locator('h1')).toHaveText('Slow ideas, clearly told.');
  await expect(page.locator('.site-name-input')).toHaveValue('Field Notes');

  await page.goBack();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.locator('.site-card')).toHaveCount(2);
  await expect(page.locator('.site-card h3')).toHaveText(['Field Notes', 'Neutral starter']);
  const blogPreview = page
    .locator('.site-card')
    .filter({ has: page.locator('h3', { hasText: /^Field Notes$/ }) })
    .frameLocator('iframe');
  await expect(blogPreview.locator('h1')).toHaveText('Slow ideas, clearly told.');
  await expect(page.locator('.site-page-chip').first()).toBeVisible();

  // New website: E-commerce template.
  await page.getByRole('button', { name: 'New website' }).click();
  dialog = page.getByRole('dialog', { name: 'Choose a starting point' });
  await dialog.getByRole('button', { name: 'Create E-commerce' }).click();
  await expect(page).toHaveURL(/\/studio\?site=/);
  await expect(canvas(page).locator('h1')).toHaveText('Everyday goods, thoughtfully made.');
  await expect(page.locator('.site-name-input')).toHaveValue('Common Goods');

  await page.goBack();
  await expect(page.locator('.site-card')).toHaveCount(3);
  const siteNames = await page.locator('.site-card h3').allTextContents();
  expect(siteNames).toEqual(expect.arrayContaining(['Field Notes', 'Common Goods', 'Neutral starter']));
  const shopPreview = page
    .locator('.site-card')
    .filter({ has: page.locator('h3', { hasText: /^Common Goods$/ }) })
    .frameLocator('iframe');
  await expect(shopPreview.locator('h1')).toHaveText('Everyday goods, thoughtfully made.');

  // Duplicate Field Notes; the copy gets fresh IDs and a distinct name.
  await page.getByRole('button', { name: 'Duplicate Field Notes', exact: true }).click();
  await expect(page.locator('.site-card')).toHaveCount(4);
  await expect(page.locator('.site-card h3')).toContainText(['Field Notes copy']);
  await expect(page.locator('.profile-notice')).toContainText('Duplicated “Field Notes” as “Field Notes copy”.');
  await page.waitForTimeout(500);
  stored = await readCollection(page);
  expect(stored.sites).toHaveLength(4);
  const originalSite = stored.sites.find((site) => site.name === 'Field Notes');
  const copySite = stored.sites.find((site) => site.name === 'Field Notes copy');
  expect(copySite.id).not.toBe(originalSite.id);
  expect(copySite.project.id).toBe(copySite.id);
  expect(copySite.project.pages.map((entry) => entry.path)).toEqual(
    originalSite.project.pages.map((entry) => entry.path),
  );
  expect(copySite.project.pages[0].id).not.toBe(originalSite.project.pages[0].id);
  expect(copySite.project.pages[0].root.children[0].id).not.toBe(originalSite.project.pages[0].root.children[0].id);
  expect(copySite.project.pages[0].root.children[0].props.label).toBe(
    originalSite.project.pages[0].root.children[0].props.label,
  );
  // Duplicating does not mutate the source site.
  const sourceAfter = stored.sites.find((site) => site.name === 'Field Notes');
  expect(sourceAfter.updatedAt).toBe(originalSite.updatedAt);
  expect(copySite.project.pages.length).toBe(originalSite.project.pages.length);
  expect(copySite.project.pages.length).toBeGreaterThan(1);

  // Delete the duplicate after confirming; deleting does not touch the other sites.
  page.once('dialog', (confirm) => confirm.accept());
  await page.getByRole('button', { name: 'Delete Field Notes copy', exact: true }).click();
  await expect(page.locator('.site-card')).toHaveCount(3);
  await expect(page.locator('.profile-notice')).toContainText('Deleted “Field Notes copy”.');
  await expect(page.locator('.site-card h3')).not.toContainText(['Field Notes copy']);
  stored = await readCollection(page);
  expect(stored.sites.map((site) => site.name)).toEqual(expect.arrayContaining(['Field Notes', 'Common Goods', 'Neutral starter']));
  expect(stored.sites).toHaveLength(3);

  // Reload keeps the collection, and the three remaining sites open in the studio.
  await page.reload();
  await expect(page.locator('.profile-heading-row h1')).toHaveText('Mara Ellis');
  await expect(page.locator('.site-card')).toHaveCount(3);
  await page.getByRole('button', { name: 'Open Neutral starter', exact: true }).click();
  await expect(page).toHaveURL(/\/studio\?site=/);
  await expect(page.locator('.site-name-input')).toHaveValue('Neutral starter');
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
});

test('migrates the previous single-site draft and legacy document into the profile collection', async ({ page }) => {
  // First produce a valid current single-site project through the studio itself.
  await page.goto('/studio');
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
  await page.waitForTimeout(650);
  const singleSiteProject = await page.evaluate((sitesKey) => {
    const collection = JSON.parse(window.localStorage.getItem(sitesKey));
    return collection.sites[0].project;
  }, SITES_KEY);

  // Replace storage with only the previous single-site key, then open the profile.
  await page.evaluate(
    ({ project, legacyKey }) => {
      window.localStorage.clear();
      window.localStorage.setItem(legacyKey, JSON.stringify(project));
    },
    { project: singleSiteProject, legacyKey: LEGACY_PROJECT_KEY },
  );
  await page.goto('/profile');
  await expect(page.locator('.site-card')).toHaveCount(1);
  await expect(page.locator('.site-card h3')).toHaveText('Neutral starter');
  const migrated = await readCollection(page);
  expect(migrated.sites).toHaveLength(1);
  expect(migrated.sites[0].name).toBe('Neutral starter');
  expect(migrated.sites[0].project.pages.map((entry) => entry.path)).toEqual(['/']);
  expect(migrated.profile.name).toBe('Your Name');
  const legacyStillThere = await page.evaluate((key) => window.localStorage.getItem(key), LEGACY_PROJECT_KEY);
  expect(legacyStillThere).toBeNull();

  // The older schema-1 document key is still handled by the pages suite; verify /studio opens the migrated site.
  await page.getByRole('button', { name: 'Open Neutral starter', exact: true }).click();
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
  await expect(page.locator('.site-name-input')).toHaveValue('Neutral starter');
});

test('the Theme button toggles between the theme panel and the last selected element', async ({ page }) => {
  await page.goto('/studio');
  const frame = canvas(page);
  await expect(frame.locator('[data-node-id="sec_hero"]')).toBeVisible();
  const themeButton = page.locator('.topbar-theme');

  // Select a free-positioned card, then open the theme.
  await frame.locator('[data-node-id="stk_card_clarity"]').click({ position: { x: 12, y: 12 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Stack');
  await expect(frame.locator('.ov-handle')).toHaveCount(8);
  await expect(themeButton).toHaveAttribute('aria-pressed', 'false');

  await themeButton.click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  await expect(themeButton).toHaveAttribute('aria-pressed', 'true');
  await expect(frame.locator('.ov-selection')).toHaveCount(0);

  // Clicking Theme again brings back the Stack element and its canvas handles.
  await themeButton.click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Stack');
  await expect(themeButton).toHaveAttribute('aria-pressed', 'false');
  await expect(frame.locator('.ov-selection')).toHaveCount(1);
  await expect(frame.locator('.ov-handle')).toHaveCount(8);

  // Selecting a different element replaces what Theme returns to.
  await frame.locator('[data-node-id="hdg_hero"]').click({ position: { x: 70, y: 26 } });
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');
  await themeButton.click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Site theme');
  await themeButton.click();
  await expect(page.locator('.inspector-title-copy h2')).toHaveText('Heading');
  await expect(frame.locator('.ov-label')).toContainText('Heading');
});

test('pages do not overflow horizontally at desktop, tablet, or mobile widths', async ({ page }) => {
  await page.goto('/studio');
  await expect(canvas(page).locator('[data-node-id="sec_hero"]')).toBeVisible();
  const frame = canvas(page);

  const templates = [
    { id: 'neutral', name: 'Neutral starter', button: 'Use Neutral starter template' },
    { id: 'blog', name: 'Blog', button: 'Use Blog template' },
    { id: 'shop', name: 'E-commerce', button: 'Use E-commerce template' },
    { id: 'portfolio', name: 'Art portfolio', button: 'Use Art portfolio template' },
    { id: 'agency', name: 'Creative studio', button: 'Use Creative studio template' },
    { id: 'cafe', name: 'Café', button: 'Use Café template' },
    { id: 'personal', name: 'Personal', button: 'Use Personal template' },
  ];
  const devices = [
    { label: 'Desktop', width: 1280 },
    { label: 'Tablet', width: 834 },
    { label: 'Mobile', width: 390 },
  ];

  for (const template of templates) {
    const dialog = await openTemplatesFromTopBar(page);
    await dialog.getByRole('button', { name: template.button }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const project = await readProject(page);
    expect(project.name.length).toBeGreaterThan(0);

    for (const savedPage of project.pages) {
      await page.locator('.page-switcher-select').selectOption({ label: savedPage.name });
      await page.waitForTimeout(120);

      for (const device of devices) {
        await page.locator(`.topbar-device[aria-label^="${device.label}"]`).click();
        await page.waitForTimeout(180);
        const metrics = await horizontalOverflow(frame);
        const label = `${template.name} / ${savedPage.name} / ${device.label} (${device.width})`;
        expect(metrics.viewport, label).toBe(device.width);
        expect(metrics.htmlScroll, `${label}: html scrollWidth`).toBeLessThanOrEqual(metrics.viewport + 1);
        expect(metrics.bodyScroll, `${label}: body scrollWidth`).toBeLessThanOrEqual(metrics.viewport + 1);
        expect(metrics.rootScroll, `${label}: root scrollWidth`).toBeLessThanOrEqual(metrics.rootClient + 1);
        expect(metrics.offenders, `${label}: visible elements extending past the right edge`).toEqual([]);
      }
    }
  }
});
