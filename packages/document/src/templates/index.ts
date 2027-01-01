import { HOME_PAGE_ID, SITE_SCHEMA_VERSION, type SiteProject } from '../project';
import { cloneTheme } from '../theme';
import { createStarterDocument } from '../sample';
import { createBlogTemplateProject } from './blog';
import { createShopTemplateProject } from './shop';
import { createArtPortfolioTemplateProject } from './portfolio';
import { createAgencyTemplateProject } from './agency';
import { createCafeTemplateProject } from './cafe';
import { createPersonalTemplateProject } from './personal';

export { createBlogTemplateProject } from './blog';
export { createShopTemplateProject } from './shop';
export { createArtPortfolioTemplateProject } from './portfolio';
export { createAgencyTemplateProject } from './agency';
export { createCafeTemplateProject } from './cafe';
export { createPersonalTemplateProject } from './personal';

export type TemplateId = 'neutral' | 'blog' | 'shop' | 'portfolio' | 'agency' | 'cafe' | 'personal';

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  tagline: string;
  description: string;
  pageSummary: string[];
  create: () => SiteProject;
}

/**
 * The neutral single-page starter wrapped as a multi-page project. All templates use the
 * neutral Mono palette and system fonts; they are layout skeletons, not prescriptive identities.
 */
export function createStarterProject(): SiteProject {
  const legacy = createStarterDocument();
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_starter',
    name: legacy.name,
    theme: cloneTheme(legacy.theme),
    pages: [
      {
        id: HOME_PAGE_ID,
        name: 'Home',
        path: '/',
        root: legacy.root,
      },
    ],
  };
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'neutral',
    name: 'Neutral starter',
    tagline: 'One calm page, no commitments',
    description:
      'The original single-page starting point. A clear hero, a free canvas section, and a simple feature grid — all in the neutral Mono theme.',
    pageSummary: ['Home'],
    create: createStarterProject,
  },
  {
    id: 'blog',
    name: 'Blog',
    tagline: 'Home, journal, sample essay, about, and contact',
    description:
      'A five-page editorial skeleton with a featured essay, article cards, a long-form post layout, an about page, and a contact page.',
    pageSummary: ['Home', 'Blog', 'Sample post', 'About', 'Contact'],
    create: createBlogTemplateProject,
  },
  {
    id: 'shop',
    name: 'E-commerce',
    tagline: 'Storefront, shop, product pages, and about',
    description:
      'A six-page storefront skeleton with a featured product, a three-product shop grid, individual product layouts, and an about page. Cart buttons are placeholders until commerce is connected.',
    pageSummary: ['Home', 'Shop', '3 product pages', 'About'],
    create: createShopTemplateProject,
  },
  {
    id: 'portfolio',
    name: 'Art portfolio',
    tagline: 'Free-canvas hero, gallery, artist statement, and contact',
    description:
      'A four-page portfolio for visual artists. The home page opens with a freely positioned composition on a canvas, followed by selected works and an artist statement.',
    pageSummary: ['Home', 'Works', 'About', 'Contact'],
    create: createArtPortfolioTemplateProject,
  },
  {
    id: 'agency',
    name: 'Creative studio',
    tagline: 'Home, services, selected work, studio story, and contact',
    description:
      'A five-page studio site with a clear service overview, a process section, project cards, a short studio story, and a simple contact page for project inquiries.',
    pageSummary: ['Home', 'Services', 'Work', 'About', 'Contact'],
    create: createAgencyTemplateProject,
  },
  {
    id: 'cafe',
    name: 'Café',
    tagline: 'Home, menu, bakery story, and visit details',
    description:
      'A four-page neighborhood café site with a warm hero, counter highlights, a three-section menu, a story page, and practical hours and location details.',
    pageSummary: ['Home', 'Menu', 'Story', 'Visit'],
    create: createCafeTemplateProject,
  },
  {
    id: 'personal',
    name: 'Personal',
    tagline: 'Home, projects, about, and contact for an independent maker',
    description:
      'A four-page personal site for a designer, writer, or consultant. It pairs a clear introduction with selected projects, a short biography, and a simple contact page.',
    pageSummary: ['Home', 'Projects', 'About', 'Contact'],
    create: createPersonalTemplateProject,
  },
];

export function getTemplate(templateId: string | null | undefined): TemplateDefinition | undefined {
  return TEMPLATES.find((template) => template.id === templateId);
}

export function createProjectFromTemplate(templateId: string): SiteProject {
  const template = getTemplate(templateId) ?? TEMPLATES[0]!;
  return template.create();
}
