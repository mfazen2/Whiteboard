import { cloneSubtreeWithNewIds, createId, createRootNode } from './nodes';
import { DEFAULT_THEME, cloneTheme } from './theme';
import { PAGE_ROOT_ID, SCHEMA_VERSION, type SiteDocument, type Theme, type WhiteboardNode } from './types';

export const SITE_SCHEMA_VERSION = 2 as const;
export const HOME_PAGE_PATH = '/';
export const HOME_PAGE_ID = 'page_home';

export interface SitePage {
  id: string;
  name: string;
  path: string;
  root: WhiteboardNode;
}

/**
 * A site project contains one theme and an ordered list of pages. The page whose path is "/"
 * is the home page. Page roots always use the shared PAGE_ROOT_ID.
 */
export interface SiteProject {
  schemaVersion: typeof SITE_SCHEMA_VERSION;
  id: string;
  name: string;
  theme: Theme;
  pages: SitePage[];
}

export type ProjectResult =
  | { ok: true; project: SiteProject; page: SitePage; pageId: string }
  | { ok: false; error: string };

export type SimpleProjectResult =
  | { ok: true; project: SiteProject }
  | { ok: false; error: string };

/**

 * Normalize user input into a clean root-relative path: lowercase, single slashes, no trailing
 * slash. "/" is returned only for an exact root input; callers decide whether that is allowed.
 */
export function normalizePagePath(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (trimmed === '') return null;
  if (trimmed === '/') return '/';
  // Query strings and fragments are not part of a page path; reject them instead of silently
  // folding them into the slug.
  if (/[?#]/.test(trimmed)) return null;
  let value = trimmed
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9/_-]/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/+|\/+$/g, '');
  if (value === '') return null;
  if (value.length > 78) return null;
  if (!/^[a-z0-9][a-z0-9/_-]*$/.test(value)) return null;
  return `/${value}`;
}

export function sanitizePageName(input: unknown): string {
  const name = String(input ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return name || 'Untitled page';
}

export function getPageDisplayName(page: SitePage | null | undefined): string {
  return sanitizePageName(page?.name);
}

export function isHomePage(page: SitePage | null | undefined): boolean {
  return Boolean(page && page.path === HOME_PAGE_PATH);
}

export function getHomePage(project: SiteProject): SitePage {
  const page = project.pages.find((candidate) => candidate.path === HOME_PAGE_PATH) ?? project.pages[0];
  if (!page) throw new Error('A site project needs at least one page.');
  return page;
}

export function getPage(project: SiteProject, pageId: string | null | undefined): SitePage {
  return project.pages.find((page) => page.id === pageId) ?? getHomePage(project);
}

export function getPageByPath(project: SiteProject, path: string): SitePage | null {
  return project.pages.find((page) => page.path === path) ?? null;
}

export function createPage(
  name: string,
  path: string,
  options: { id?: string; root?: WhiteboardNode } = {},
): SitePage {
  return {
    id: options.id ?? createId('page'),
    name: sanitizePageName(name),
    path: normalizePagePath(path) ?? HOME_PAGE_PATH,
    root: options.root ?? createRootNode(),
  };
}

export function createBlankProject(name = 'Untitled site', options: { id?: string } = {}): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: options.id ?? createId('site'),
    name: name.slice(0, 80),
    theme: cloneTheme(DEFAULT_THEME),
    pages: [createPage('Home', HOME_PAGE_PATH, { id: HOME_PAGE_ID })],
  };
}

/** Wrap a legacy single-page document as the home page of a new multi-page project. */
export function migrateLegacyDocument(document: SiteDocument, options: { projectId?: string } = {}): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: options.projectId ?? document.id,
    name: String(document.name ?? 'Untitled site').slice(0, 80),
    theme: cloneTheme(document.theme ?? DEFAULT_THEME),
    pages: [
      {
        id: HOME_PAGE_ID,
        name: 'Home',
        path: HOME_PAGE_PATH,
        root: document.root,
      },
    ],
  };
}

/**
 * Produce the single-page document shape consumed by the renderer, compiler, command layer, and
 * sandbox. The returned page document shares the page root with the project; treat it as read-only.
 */
export function toPageDocument(project: SiteProject, pageId: string | null | undefined): SiteDocument {
  const page = getPage(project, pageId);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: `${project.id}:${page.id}`,
    name: project.name,
    theme: project.theme,
    root: page.root,
  };
}

function clonePageWithNewIds(page: SitePage, options: { id?: string; name?: string; path?: string } = {}): SitePage {
  const root: WhiteboardNode = {
    ...createRootNode(),
    id: PAGE_ROOT_ID,
    children: (page.root.children ?? []).map((child) => cloneSubtreeWithNewIds(child)),
  };
  return {
    id: options.id ?? createId('page'),
    name: options.name ?? page.name,
    path: options.path ?? page.path,
    root,
  };
}

export function uniquePageName(project: SiteProject, desired: string, ignorePageId?: string): string {
  const base = sanitizePageName(desired);
  const taken = new Set(
    project.pages
      .filter((page) => page.id !== ignorePageId)
      .map((page) => getPageDisplayName(page).toLowerCase()),
  );
  if (!taken.has(base.toLowerCase())) return base;
  for (let suffix = 2; suffix < 10000; suffix += 1) {
    const candidate = `${base} ${suffix}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return `${base} ${Date.now()}`;
}

export function uniquePagePath(project: SiteProject, desired: string, ignorePageId?: string): string {
  const normalized = normalizePagePath(desired);
  const base = !normalized || normalized === HOME_PAGE_PATH ? '/page' : normalized;
  const taken = new Set(project.pages.filter((page) => page.id !== ignorePageId).map((page) => page.path));
  if (!taken.has(base)) return base;
  for (let suffix = 2; suffix < 10000; suffix += 1) {
    const candidate = `${base}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

function nextNumberedPage(project: SiteProject, makeName: (n: number) => string, makePath: (n: number) => string): { name: string; path: string } {
  const names = new Set(project.pages.map((page) => getPageDisplayName(page).toLowerCase()));
  const paths = new Set(project.pages.map((page) => page.path));
  for (let n = project.pages.length + 1; n < project.pages.length + 10000; n += 1) {
    const name = makeName(n);
    const path = makePath(n);
    if (!names.has(name.toLowerCase()) && !paths.has(path)) return { name, path };
  }
  throw new Error('Could not find an unused page name and path.');
}

export function addPage(
  project: SiteProject,
  options: { name?: string; path?: string; id?: string } = {},
): ProjectResult {
  const hasName = typeof options.name === 'string' && options.name.trim() !== '';
  const hasPath = typeof options.path === 'string' && options.path.trim() !== '';

  let baseName: string;
  let basePath: string;

  if (hasPath) {
    const normalized = normalizePagePath(options.path);
    if (!normalized) return { ok: false, error: 'Use lowercase letters, numbers, hyphens, and slashes for the path.' };
    if (normalized === HOME_PAGE_PATH) return { ok: false, error: 'The / path belongs to the home page.' };
    basePath = normalized;
  } else {
    basePath = nextNumberedPage(project, (n) => `Page ${n}`, (n) => `/page-${n}`).path;
  }
  baseName = hasName ? sanitizePageName(options.name) : nextNumberedPage(project, (n) => `Page ${n}`, (n) => `/page-${n}`).name;

  const page = createPage(uniquePageName(project, baseName), uniquePagePath(project, basePath), {
    id: options.id,
  });
  return {
    ok: true,
    project: { ...project, pages: [...project.pages, page] },
    page,
    pageId: page.id,
  };
}

export function renamePage(project: SiteProject, pageId: string, name: string): SimpleProjectResult {
  const page = project.pages.find((candidate) => candidate.id === pageId);
  if (!page) return { ok: false, error: 'That page no longer exists.' };
  const nextName = String(name ?? '')
    .replace(/\s+/g, ' ')
    .trimStart()
    .slice(0, 60);
  return {
    ok: true,
    project: {
      ...project,
      pages: project.pages.map((candidate) => (candidate.id === pageId ? { ...candidate, name: nextName } : candidate)),
    },
  };
}

export function duplicatePage(project: SiteProject, pageId: string): ProjectResult {
  const index = project.pages.findIndex((page) => page.id === pageId);
  if (index === -1) return { ok: false, error: 'That page no longer exists.' };
  const source = project.pages[index]!;
  const baseName = uniquePageName(project, `${getPageDisplayName(source)} copy`);
  const basePath = source.path === HOME_PAGE_PATH ? '/home' : `${source.path}-copy`;
  const copy = clonePageWithNewIds(source, {
    name: baseName,
    path: uniquePagePath(project, basePath),
  });
  const pages = [...project.pages];
  pages.splice(index + 1, 0, copy);
  return { ok: true, project: { ...project, pages }, page: copy, pageId: copy.id };
}

export function deletePage(project: SiteProject, pageId: string): SimpleProjectResult {
  const page = project.pages.find((candidate) => candidate.id === pageId);
  if (!page) return { ok: false, error: 'That page no longer exists.' };
  if (isHomePage(page)) return { ok: false, error: 'The home page cannot be deleted.' };
  if (project.pages.length <= 1) return { ok: false, error: 'A site needs at least one page.' };
  const pathMap: Record<string, string> = { [page.path]: '#' };
  return {
    ok: true,
    project: {
      ...project,
      pages: project.pages
        .filter((candidate) => candidate.id !== pageId)
        .map((candidate) => ({ ...candidate, root: remapButtonLinks(candidate.root, pathMap) })),
    },
  };
}

export function renamePagePath(project: SiteProject, pageId: string, rawPath: string): SimpleProjectResult & { path?: string } {
  const page = project.pages.find((candidate) => candidate.id === pageId);
  if (!page) return { ok: false, error: 'That page no longer exists.' };
  if (isHomePage(page)) return { ok: false, error: 'The home page keeps the / path.' };
  const normalized = normalizePagePath(rawPath);
  if (!normalized) return { ok: false, error: 'Use lowercase letters, numbers, hyphens, and slashes for the path.' };
  if (normalized === HOME_PAGE_PATH) return { ok: false, error: 'The / path belongs to the home page.' };
  if (project.pages.some((candidate) => candidate.id !== pageId && candidate.path === normalized)) {
    return { ok: false, error: `Another page already uses ${normalized}.` };
  }
  const oldPath = page.path;
  const pathMap: Record<string, string> = { [oldPath]: normalized };
  const pages = project.pages.map((candidate) => ({
    ...candidate,
    path: candidate.id === pageId ? normalized : candidate.path,
    root: remapButtonLinks(candidate.root, pathMap),
  }));
  return { ok: true, project: { ...project, pages }, path: normalized };
}

function remapHref(href: string, pathMap: Record<string, string>): string | null {
  if (Object.prototype.hasOwnProperty.call(pathMap, href)) return pathMap[href]!;
  return null;
}

function remapNodeLinks(node: WhiteboardNode, pathMap: Record<string, string>): WhiteboardNode {
  let hrefChanged = false;
  let newHref: string | undefined;
  if (node.type === 'button' && typeof node.props.href === 'string') {
    const mapped = remapHref(node.props.href, pathMap);
    if (mapped !== null && mapped !== node.props.href) {
      hrefChanged = true;
      newHref = mapped;
    }
  }

  let childrenChanged = false;
  let children = node.children;
  if (node.children) {
    const nextChildren = node.children.map((child) => remapNodeLinks(child, pathMap));
    if (nextChildren.some((child, index) => child !== node.children![index])) {
      childrenChanged = true;
      children = nextChildren;
    }
  }

  if (!hrefChanged && !childrenChanged) return node;
  return {
    ...node,
    props: hrefChanged ? { ...node.props, href: newHref } : node.props,
    children: childrenChanged ? children : node.children,
  };
}

/**
 * Update internal button links after a page path changes or a page is removed. Matching is exact
 * on root-relative paths, so external URLs, hashes, and mailto links are never touched.
 */
export function remapButtonLinks(root: WhiteboardNode, pathMap: Record<string, string>): WhiteboardNode {
  if (Object.keys(pathMap).length === 0) return root;
  return remapNodeLinks(root, pathMap);
}
