import { describe, expect, it } from 'vitest';
import {
  HOME_PAGE_ID,
  HOME_PAGE_PATH,
  PAGE_ROOT_ID,
  SITE_SCHEMA_VERSION,
  addPage,
  createBlankProject,
  createNode,
  createStarterDocument,
  deletePage,
  duplicatePage,
  findNode,
  getHomePage,
  getPage,
  getPageDisplayName,
  migrateLegacyDocument,
  normalizePagePath,
  remapButtonLinks,
  renamePage,
  renamePagePath,
  toPageDocument,
  type SiteProject,
  type WhiteboardNode,
} from '../src/index';

function node(type: WhiteboardNode['type'], id: string, overrides: Partial<WhiteboardNode> = {}): WhiteboardNode {
  return { ...createNode(type as any, { id }), ...overrides };
}

function link(id: string, href: string): WhiteboardNode {
  return node('button', id, { props: { label: 'Link', href }, children: undefined });
}

function ok<T extends { ok: boolean; error?: string }>(result: T): asserts result is Extract<T, { ok: true }> {
  if (!result.ok) throw new Error(`Expected success, got: ${result.error ?? 'unknown error'}`);
}

describe('page paths and names', () => {
  it('normalizes paths into lowercase root-relative form', () => {
    expect(normalizePagePath('/')).toBe('/');
    expect(normalizePagePath('About Us')).toBe('/about-us');
    expect(normalizePagePath('  /Blog/ ')).toBe('/blog');
    expect(normalizePagePath('blog//posts')).toBe('/blog/posts');
    expect(normalizePagePath('/Work_2026/Selected')).toBe('/work_2026/selected');
    expect(normalizePagePath('///')).toBeNull();
    expect(normalizePagePath('')).toBeNull();
    expect(normalizePagePath('   ')).toBeNull();
    expect(normalizePagePath('!!!')).toBeNull();
    expect(normalizePagePath('#anchor')).toBeNull();
    expect(normalizePagePath(`/${'a'.repeat(90)}`)).toBeNull();
    expect(normalizePagePath(null)).toBeNull();
  });

  it('sanitizes display names while allowing a temporary blank name while typing', () => {
    const blank = createBlankProject('  My   Site  ', { id: 'site_blank' });
    expect(blank.name).toBe('  My   Site  ');
    expect(blank.schemaVersion).toBe(SITE_SCHEMA_VERSION);
    expect(blank.pages).toHaveLength(1);
    expect(blank.pages[0]).toMatchObject({ id: HOME_PAGE_ID, name: 'Home', path: HOME_PAGE_PATH });
    expect(blank.pages[0]!.root.id).toBe(PAGE_ROOT_ID);
    expect(blank.theme.name).toBe('Mono');

    const renamed = renamePage(blank, HOME_PAGE_ID, '   ');
    ok(renamed);
    expect(getHomePage(renamed.project).name).toBe('');
    expect(getPageDisplayName(getHomePage(renamed.project))).toBe('Untitled page');

    const longName = renamePage(blank, HOME_PAGE_ID, 'A'.repeat(100));
    ok(longName);
    expect(getHomePage(longName.project).name).toHaveLength(60);

    const missing = renamePage(blank, 'missing', 'Name');
    expect(missing.ok).toBe(false);
  });
});

describe('adding and duplicating pages', () => {
  it('adds numbered pages with unique names and paths', () => {
    const blank = createBlankProject('Site', { id: 'site_add' });
    const first = addPage(blank);
    ok(first);
    expect(first.page.name).toBe('Page 2');
    expect(first.page.path).toBe('/page-2');
    expect(first.page.root.id).toBe(PAGE_ROOT_ID);
    expect(first.project.pages.map((page) => page.path)).toEqual(['/', '/page-2']);

    const second = addPage(first.project);
    ok(second);
    expect(second.page.name).toBe('Page 3');
    expect(second.page.path).toBe('/page-3');
    expect(second.project.pages).toHaveLength(3);
    // The input project is never mutated.
    expect(first.project.pages).toHaveLength(2);
  });

  it('normalizes custom pages and resolves collisions', () => {
    const blank = createBlankProject('Site', { id: 'site_custom' });
    const about = addPage(blank, { name: 'About', path: 'About Us', id: 'page_about' });
    ok(about);
    expect(about.page).toMatchObject({ id: 'page_about', name: 'About', path: '/about-us' });

    const collision = addPage(about.project, { name: 'About', path: '/about-us' });
    ok(collision);
    expect(collision.page.name).toBe('About 2');
    expect(collision.page.path).toBe('/about-us-2');

    const namedOnly = addPage(blank, { name: 'Contact' });
    ok(namedOnly);
    expect(namedOnly.page.name).toBe('Contact');
    expect(namedOnly.page.path).toBe('/page-2');

    const homeCollision = addPage(blank, { name: 'Landing', path: '/' });
    expect(homeCollision.ok).toBe(false);
    const invalid = addPage(blank, { name: 'Bad', path: '###' });
    expect(invalid.ok).toBe(false);
  });

  it('duplicates a page with fresh node IDs, unique name/path, and preserved data', () => {
    const base = createBlankProject('Site', { id: 'site_dup' });
    const added = addPage(base, { name: 'About', path: '/about', id: 'page_about' });
    ok(added);
    let project = added.project;
    const originalSection = node('section', 'sec_about', {
      children: [
        node('canvas', 'cvs_about', {
          children: [
            node('heading', 'hdg_about', {
              props: { text: 'About us', level: 2 },
              style: { fontSize: 40, background: { token: 'surface' } },
              placement: { x: 12, y: 24, w: 300 },
              motion: {
                entrance: { preset: 'fade', trigger: 'load', duration: 400, delay: 0, easing: 'ease-out' },
                hover: 'lift',
              },
            }),
          ],
        }),
      ],
    });
    project = {
      ...project,
      pages: project.pages.map((page) => (page.id === 'page_about' ? { ...page, root: { ...page.root, children: [originalSection] } } : page)),
    };

    const first = duplicatePage(project, 'page_about');
    ok(first);
    expect(first.page.name).toBe('About copy');
    expect(first.page.path).toBe('/about-copy');
    expect(first.project.pages.map((page) => page.path)).toEqual(['/', '/about', '/about-copy']);
    expect(first.page.id).not.toBe('page_about');
    const copiedSection = first.page.root.children![0]!;
    expect(copiedSection.id).not.toBe('sec_about');
    expect(copiedSection.id).toMatch(/^sec_/);
    const copiedHeading = findNode(first.page.root, copiedSection.children![0]!.children![0]!.id)!;
    const originalHeading = findNode(project.pages[1]!.root, 'hdg_about')!;
    expect(copiedHeading.id).not.toBe('hdg_about');
    expect(copiedHeading.props).toEqual(originalHeading.props);
    expect(copiedHeading.style).toEqual(originalHeading.style);
    expect(copiedHeading.placement).toEqual({ x: 12, y: 24, w: 300 });
    expect(copiedHeading.motion).toEqual(originalHeading.motion);
    expect(copiedHeading.motion).not.toBe(originalHeading.motion);
    // Mutating the copy's nested objects cannot affect the original.
    copiedHeading.props.text = 'Changed';
    copiedHeading.style.fontSize = 10;
    copiedHeading.placement!.x = 99;
    expect(originalHeading.props.text).toBe('About us');
    expect(originalHeading.style.fontSize).toBe(40);
    expect(originalHeading.placement).toEqual({ x: 12, y: 24, w: 300 });

    const second = duplicatePage(first.project, 'page_about');
    ok(second);
    expect(second.page.name).toBe('About copy 2');
    expect(second.page.path).toBe('/about-copy-2');
    expect(second.project.pages).toHaveLength(4);

    const homeCopy = duplicatePage(project, HOME_PAGE_ID);
    ok(homeCopy);
    expect(homeCopy.page.name).toBe('Home copy');
    expect(homeCopy.page.path).toBe('/home');
    expect(homeCopy.page.root.id).toBe(PAGE_ROOT_ID);
    expect(homeCopy.project.pages.map((page) => page.path)).toEqual(['/', '/home', '/about']);

    const homeCopyAgain = duplicatePage(homeCopy.project, HOME_PAGE_ID);
    ok(homeCopyAgain);
    expect(homeCopyAgain.page.path).toBe('/home-2');

    const missing = duplicatePage(project, 'missing');
    expect(missing.ok).toBe(false);
  });
});

function linkedProject(): SiteProject {
  let project = createBlankProject('Linked', { id: 'site_linked' });
  project = {
    ...project,
    pages: [
      {
        ...project.pages[0]!,
        root: {
          ...project.pages[0]!.root,
          children: [
            node('section', 'sec_home_links', {
              children: [
                link('b_to_about', '/about'),
                link('b_external', 'https://example.com/about'),
                link('b_hash', '#about'),
                link('b_prefix', '/about-us'),
                link('b_mail', 'mailto:hi@example.com'),
                link('b_blog', '/blog'),
              ],
            }),
          ],
        },
      },
    ],
  };
  const about = addPage(project, { name: 'About', path: '/about', id: 'page_about' });
  ok(about);
  const blog = addPage(about.project, { name: 'Blog', path: '/blog', id: 'page_blog' });
  ok(blog);
  return {
    ...blog.project,
    pages: blog.project.pages.map((page) =>
      page.id === 'page_about'
        ? {
            ...page,
            root: {
              ...page.root,
              children: [
                node('section', 'sec_about_links', {
                  children: [link('b_self', '/about'), link('b_contact', '/contact')],
                }),
              ],
            },
          }
        : page,
    ),
  };
}

function hrefOf(project: SiteProject, pageId: string, buttonId: string): string | undefined {
  const page = getPage(project, pageId);
  let found: string | undefined;
  const visit = (current: WhiteboardNode) => {
    if (current.id === buttonId) found = current.props.href;
    for (const child of current.children ?? []) visit(child);
  };
  visit(page.root);
  return found;
}

describe('renaming paths and deleting pages with internal links', () => {
  it('renames a page path and updates exact internal links across every page', () => {
    const project = linkedProject();
    const result = renamePagePath(project, 'page_about', '/Company/');
    ok(result);
    expect(result.path).toBe('/company');
    expect(getPage(result.project, 'page_about').path).toBe('/company');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_to_about')).toBe('/company');
    expect(hrefOf(result.project, 'page_about', 'b_self')).toBe('/company');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_external')).toBe('https://example.com/about');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_hash')).toBe('#about');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_prefix')).toBe('/about-us');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_mail')).toBe('mailto:hi@example.com');
    expect(hrefOf(result.project, HOME_PAGE_ID, 'b_blog')).toBe('/blog');
    expect(hrefOf(result.project, 'page_about', 'b_contact')).toBe('/contact');
    // Input remains untouched.
    expect(getPage(project, 'page_about').path).toBe('/about');
    expect(hrefOf(project, HOME_PAGE_ID, 'b_to_about')).toBe('/about');
  });

  it('rejects invalid, home, and duplicate paths', () => {
    const project = linkedProject();
    expect(renamePagePath(project, HOME_PAGE_ID, '/start').ok).toBe(false);
    expect(renamePagePath(project, 'missing', '/x').ok).toBe(false);
    expect(renamePagePath(project, 'page_about', '###').ok).toBe(false);
    expect(renamePagePath(project, 'page_about', '/').ok).toBe(false);
    const duplicate = renamePagePath(project, 'page_about', '/blog');
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) expect(duplicate.error).toContain('/blog');
    // Renaming to its own normalized path is harmless.
    const same = renamePagePath(project, 'page_about', 'ABOUT');
    ok(same);
    expect(getPage(same.project, 'page_about').path).toBe('/about');
  });

  it('deletes non-home pages, clears incoming links, and refuses to delete home', () => {
    const project = linkedProject();
    const homeAttempt = deletePage(project, HOME_PAGE_ID);
    expect(homeAttempt.ok).toBe(false);
    const missing = deletePage(project, 'missing');
    expect(missing.ok).toBe(false);

    const removed = deletePage(project, 'page_about');
    ok(removed);
    expect(removed.project.pages.map((page) => page.id)).toEqual([HOME_PAGE_ID, 'page_blog']);
    expect(hrefOf(removed.project, HOME_PAGE_ID, 'b_to_about')).toBe('#');
    expect(hrefOf(removed.project, HOME_PAGE_ID, 'b_external')).toBe('https://example.com/about');
    expect(hrefOf(removed.project, HOME_PAGE_ID, 'b_hash')).toBe('#about');
    expect(hrefOf(removed.project, HOME_PAGE_ID, 'b_prefix')).toBe('/about-us');
    expect(hrefOf(removed.project, HOME_PAGE_ID, 'b_blog')).toBe('/blog');

    const removedAgain = deletePage(removed.project, 'page_blog');
    ok(removedAgain);
    expect(removedAgain.project.pages).toHaveLength(1);
    expect(removedAgain.project.pages[0]!.id).toBe(HOME_PAGE_ID);
    expect(hrefOf(removedAgain.project, HOME_PAGE_ID, 'b_blog')).toBe('#');
  });

  it('remaps links directly with path maps', () => {
    const root: WhiteboardNode = {
      id: 'root',
      type: 'page',
      props: {},
      style: {},
      children: [node('section', 'sec_map', { children: [link('b_map', '/a'), link('b_keep', '/b')] })],
    };
    const unchanged = remapButtonLinks(root, {});
    expect(unchanged).toBe(root);
    const mapped = remapButtonLinks(root, { '/a': '/c' });
    expect(mapped).not.toBe(root);
    expect(mapped.children![0]!.children![0]!.props.href).toBe('/c');
    expect(mapped.children![0]!.children![1]!.props.href).toBe('/b');
    expect(root.children![0]!.children![0]!.props.href).toBe('/a');
  });
});

describe('page views and legacy migration', () => {
  it('creates the single-page render view for a selected page and falls back to home', () => {
    const project = linkedProject();
    const homeView = toPageDocument(project, HOME_PAGE_ID);
    expect(homeView.schemaVersion).toBe(1);
    expect(homeView.id).toContain(HOME_PAGE_ID);
    expect(homeView.name).toBe(project.name);
    expect(homeView.theme).toBe(project.theme);
    expect(homeView.root).toBe(project.pages[0]!.root);

    const blogView = toPageDocument(project, 'page_blog');
    expect(blogView.root).toBe(getPage(project, 'page_blog').root);

    const fallback = toPageDocument(project, 'missing');
    expect(fallback.root).toBe(project.pages[0]!.root);
  });

  it('migrates a legacy single-page document into a one-page project', () => {
    const legacy = createStarterDocument();
    const project = migrateLegacyDocument(legacy);
    expect(project.schemaVersion).toBe(SITE_SCHEMA_VERSION);
    expect(project.pages).toHaveLength(1);
    expect(project.pages[0]).toMatchObject({ id: HOME_PAGE_ID, name: 'Home', path: HOME_PAGE_PATH });
    expect(project.pages[0]!.root).toBe(legacy.root);
    expect(project.name).toBe(legacy.name);
    expect(project.theme).toEqual(legacy.theme);
    expect(project.theme).not.toBe(legacy.theme);
  });
});
