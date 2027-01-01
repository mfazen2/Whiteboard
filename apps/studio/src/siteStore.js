import {
  COLOR_TOKENS,
  FONT_KEYS,
  SITE_SCHEMA_VERSION,
  cloneSubtreeWithNewIds,
  cloneTheme,
  createBlankProject,
  createId,
  createProjectFromTemplate,
  createRootNode,
  createStarterProject,
  migrateLegacyDocument,
} from '@whiteboard/document';

export const SITES_STORAGE_KEY = 'whiteboard:sites:v1:cell';
export const COLLECTION_VERSION = 1;

const LEGACY_PROJECT_KEY = 'whiteboard:site:v2:cell';
const LEGACY_DOCUMENT_KEY = 'whiteboard:draft:v1:cell';

export const PROFILE_LIMITS = {
  name: 60,
  handle: 24,
  bio: 280,
  location: 60,
};

export const DEFAULT_PROFILE = {
  name: 'Your Name',
  handle: 'your-handle',
  bio: 'A collection of websites built with Whiteboard. Edit your profile to make it yours.',
  location: '',
};

function isValidTheme(theme) {
  return Boolean(
    theme &&
      COLOR_TOKENS.every((token) => typeof theme.colors?.[token] === 'string') &&
      FONT_KEYS.includes(theme.fonts?.heading) &&
      FONT_KEYS.includes(theme.fonts?.body),
  );
}

function isValidStoredPage(page) {
  return Boolean(
    page &&
      typeof page.id === 'string' &&
      typeof page.name === 'string' &&
      typeof page.path === 'string' &&
      page.root?.type === 'page' &&
      Array.isArray(page.root.children),
  );
}

function isValidProject(value) {
  if (
    !value ||
    value.schemaVersion !== SITE_SCHEMA_VERSION ||
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !isValidTheme(value.theme) ||
    !Array.isArray(value.pages) ||
    value.pages.length === 0 ||
    !value.pages.every(isValidStoredPage)
  ) {
    return false;
  }
  const pageIds = new Set(value.pages.map((page) => page.id));
  const paths = new Set(value.pages.map((page) => page.path));
  return pageIds.size === value.pages.length && paths.size === value.pages.length && paths.has('/');
}

function isLegacyDocument(value) {
  return Boolean(
    value &&
      value.schemaVersion === 1 &&
      value.root?.type === 'page' &&
      Array.isArray(value.root.children) &&
      isValidTheme(value.theme),
  );
}

function isValidSiteRecord(site) {
  return Boolean(
    site &&
      typeof site.id === 'string' &&
      typeof site.name === 'string' &&
      typeof site.createdAt === 'number' &&
      Number.isFinite(site.createdAt) &&
      typeof site.updatedAt === 'number' &&
      Number.isFinite(site.updatedAt) &&
      isValidProject(site.project),
  );
}

function isValidCollection(value) {
  return Boolean(
    value &&
      value.version === COLLECTION_VERSION &&
      value.profile &&
      typeof value.profile === 'object' &&
      Array.isArray(value.sites) &&
      value.sites.length > 0 &&
      value.sites.every(isValidSiteRecord) &&
      new Set(value.sites.map((site) => site.id)).size === value.sites.length,
  );
}

export function normalizeHandle(input) {
  return String(input ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[-._]+$/g, '')
    .slice(0, PROFILE_LIMITS.handle);
}

function normalizeProfile(profile) {
  const source = profile && typeof profile === 'object' ? profile : {};
  const name = String(source.name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PROFILE_LIMITS.name);
  const bio = String(source.bio ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, PROFILE_LIMITS.bio);
  const location = String(source.location ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PROFILE_LIMITS.location);
  const handle = normalizeHandle(source.handle);
  return {
    name: name || DEFAULT_PROFILE.name,
    handle: handle || DEFAULT_PROFILE.handle,
    bio,
    location,
  };
}

export function validateProfileDraft(draft) {
  const errors = {};
  const name = String(draft?.name ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  const handle = normalizeHandle(draft?.handle);
  const bio = String(draft?.bio ?? '')
    .replace(/\r\n/g, '\n')
    .trim();
  const location = String(draft?.location ?? '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!name) errors.name = 'Add a display name.';
  else if (name.length > PROFILE_LIMITS.name) errors.name = `Keep the name to ${PROFILE_LIMITS.name} characters or fewer.`;

  if (!/^[a-z0-9][a-z0-9._-]{1,23}$/.test(handle)) {
    errors.handle = 'Use 2–24 lowercase letters, numbers, dots, dashes, or underscores.';
  }
  if (bio.length > PROFILE_LIMITS.bio) errors.bio = `Keep the bio to ${PROFILE_LIMITS.bio} characters or fewer.`;
  if (location.length > PROFILE_LIMITS.location) {
    errors.location = `Keep the location to ${PROFILE_LIMITS.location} characters or fewer.`;
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, handle, bio, location },
  };
}

function persistCollection(collection) {
  try {
    window.localStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(collection));
  } catch {
    // Storage can be full or unavailable; callers still receive the in-memory collection.
  }
  return collection;
}

function makeSiteRecord(project, options = {}) {
  const id = options.id ?? createId('site');
  const name = options.name ?? String(project.name ?? 'Untitled site').slice(0, 80);
  const now = options.now ?? Date.now();
  // A site record owns its project id, so the same template can be used for many sites.
  return {
    id,
    name,
    project: { ...project, id, name },
    createdAt: options.createdAt ?? now,
    updatedAt: options.updatedAt ?? now,
  };
}

function createDefaultCollection() {
  const project = createStarterProject();
  const now = Date.now();
  const site = makeSiteRecord(project, { id: project.id, name: project.name, now });
  return {
    version: COLLECTION_VERSION,
    profile: { ...DEFAULT_PROFILE },
    sites: [site],
  };
}

/**
 * Load the local site collection. Existing single-site/legacy drafts are migrated into a
 * one-site collection and the old keys are removed once the new collection is stored.
 */
function clearLegacyKeys() {
  try {
    window.localStorage.removeItem(LEGACY_PROJECT_KEY);
    window.localStorage.removeItem(LEGACY_DOCUMENT_KEY);
  } catch {
    // Ignore cleanup failures.
  }
}

export function loadCollection() {
  try {
    const raw = window.localStorage.getItem(SITES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidCollection(parsed)) {
        clearLegacyKeys();
        return {
          version: COLLECTION_VERSION,
          profile: normalizeProfile(parsed.profile),
          sites: parsed.sites.map((site) => ({
            ...site,
            project: { ...site.project, id: site.id, name: site.name },
          })),
        };
      }
    }
  } catch {
    // Corrupt or unavailable storage falls through to migration/defaults.
  }

  let project = null;
  let migrated = false;

  try {
    const legacyProject = window.localStorage.getItem(LEGACY_PROJECT_KEY);
    if (legacyProject) {
      const parsed = JSON.parse(legacyProject);
      if (isValidProject(parsed)) {
        project = parsed;
        migrated = true;
      }
    }
  } catch {
    // Ignore a corrupt previous-format project and try older formats.
  }

  if (!project) {
    try {
      const legacyDocument = window.localStorage.getItem(LEGACY_DOCUMENT_KEY);
      if (legacyDocument) {
        const parsed = JSON.parse(legacyDocument);
        if (isLegacyDocument(parsed)) {
          project = migrateLegacyDocument(parsed);
          migrated = true;
        }
      }
    } catch {
      // Ignore a corrupt legacy document.
    }
  }

  if (!project) project = createStarterProject();

  const now = Date.now();
  const site = makeSiteRecord(project, {
    id: typeof project.id === 'string' && project.id ? project.id : createId('site'),
    name: String(project.name ?? 'Untitled site').slice(0, 80),
    now,
  });
  const collection = {
    version: COLLECTION_VERSION,
    profile: { ...DEFAULT_PROFILE },
    sites: [site],
  };
  persistCollection(collection);
  if (migrated) clearLegacyKeys();
  return collection;
}

export function getMostRecentSite(collection) {
  let latest = collection.sites[0];
  for (const site of collection.sites) {
    if (site.updatedAt > latest.updatedAt) latest = site;
  }
  return latest;
}

export function resolveStudioSite(collection, requestedSiteId) {
  return collection.sites.find((site) => site.id === requestedSiteId) ?? getMostRecentSite(collection);
}

/** Load the project for one site, normalized so project.id always equals the site record id. */
export function loadSiteProject(siteId) {
  const collection = loadCollection();
  const site = resolveStudioSite(collection, siteId);
  return { ...site.project, id: site.id, name: site.name };
}

/** Save a site project back into the local collection, creating the record if necessary. */
export function saveSiteProject(siteId, project) {
  if (!siteId || !project) return null;
  const collection = loadCollection();
  const now = Date.now();
  const index = collection.sites.findIndex((site) => site.id === siteId);
  const name = String(project.name ?? '').trim().slice(0, 80) || (index >= 0 ? collection.sites[index].name : 'Untitled site');
  const normalizedProject = { ...project, id: siteId, name };

  if (index === -1) {
    collection.sites.unshift(makeSiteRecord(normalizedProject, { id: siteId, name, createdAt: now, updatedAt: now }));
  } else {
    collection.sites[index] = {
      ...collection.sites[index],
      name,
      project: normalizedProject,
      updatedAt: now,
    };
  }
  return persistCollection(collection);
}

export function uniqueSiteName(collection, desired) {
  const base = String(desired ?? '').replace(/\s+/g, ' ').trim().slice(0, 70) || 'Untitled site';
  const taken = new Set(collection.sites.map((site) => site.name.toLowerCase()));
  if (!taken.has(base.toLowerCase())) return base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${base} ${suffix}`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return `${base} ${Date.now()}`;
}

/** Create a new website in the collection from a template id or "blank". */
export function createSiteFromTemplate(templateId) {
  const collection = loadCollection();
  const chosenId = templateId === 'blank' ? 'blank' : templateId;
  const baseProject =
    chosenId === 'blank' ? createBlankProject('Untitled site') : createProjectFromTemplate(chosenId);
  const siteId = createId('site');
  const name = uniqueSiteName(collection, baseProject.name || 'Untitled site');
  const now = Date.now();
  const site = makeSiteRecord({ ...baseProject, id: siteId, name }, { id: siteId, name, createdAt: now, updatedAt: now });
  collection.sites.unshift(site);
  persistCollection(collection);
  return { ok: true, collection, site, siteId };
}

function cloneProjectWithNewIds(project, newId, newName) {
  return {
    ...project,
    id: newId,
    name: newName,
    theme: cloneTheme(project.theme),
    pages: project.pages.map((page) => ({
      id: createId('page'),
      name: page.name,
      path: page.path,
      root: {
        ...createRootNode(),
        children: (page.root.children ?? []).map((child) => cloneSubtreeWithNewIds(child)),
      },
    })),
  };
}

export function duplicateSite(siteId) {
  const collection = loadCollection();
  const index = collection.sites.findIndex((site) => site.id === siteId);
  if (index === -1) return { ok: false, error: 'That website no longer exists.' };
  const source = collection.sites[index];
  const newId = createId('site');
  const name = uniqueSiteName(collection, `${source.name} copy`);
  const project = cloneProjectWithNewIds(source.project, newId, name);
  const now = Date.now();
  const copy = makeSiteRecord(project, { id: newId, name, createdAt: now, updatedAt: now });
  collection.sites.splice(index + 1, 0, copy);
  persistCollection(collection);
  return { ok: true, collection, site: copy, siteId: newId };
}

export function deleteSite(siteId) {
  const collection = loadCollection();
  if (collection.sites.length <= 1) {
    return { ok: false, error: 'Keep at least one website in your profile.' };
  }
  const site = collection.sites.find((candidate) => candidate.id === siteId);
  if (!site) return { ok: false, error: 'That website no longer exists.' };
  const updated = { ...collection, sites: collection.sites.filter((candidate) => candidate.id !== siteId) };
  persistCollection(updated);
  return { ok: true, collection: updated };
}

export function updateProfile(patch) {
  const collection = loadCollection();
  const nextProfile = normalizeProfile({ ...collection.profile, ...patch });
  const updated = { ...collection, profile: nextProfile };
  persistCollection(updated);
  return { ok: true, collection: updated, profile: nextProfile };
}
