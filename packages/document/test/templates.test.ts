import { describe, expect, it } from 'vitest';
import {
  HOME_PAGE_ID,
  SITE_SCHEMA_VERSION,
  TEMPLATES,
  createAgencyTemplateProject,
  createArtPortfolioTemplateProject,
  createBlogTemplateProject,
  createCafeTemplateProject,
  createPersonalTemplateProject,
  createProjectFromTemplate,
  createShopTemplateProject,
  createStarterProject,
  findNode,
  getHomePage,
  getPage,
  getTemplate,
  type SiteProject,
  type WhiteboardNode,
} from '../src/index';

function collectNodes(root: WhiteboardNode): WhiteboardNode[] {
  const nodes: WhiteboardNode[] = [];
  const visit = (node: WhiteboardNode) => {
    nodes.push(node);
    for (const child of node.children ?? []) visit(child);
  };
  visit(root);
  return nodes;
}

function collect(project: SiteProject): WhiteboardNode[] {
  return project.pages.flatMap((page) => collectNodes(page.root));
}

function buttons(nodes: WhiteboardNode[]): WhiteboardNode[] {
  return nodes.filter((node) => node.type === 'button');
}

function findButton(nodes: WhiteboardNode[], label: string): WhiteboardNode | undefined {
  return nodes.find((node) => node.type === 'button' && node.props.label === label);
}

const projects: Array<[string, SiteProject]> = [
  ['neutral', createStarterProject()],
  ['blog', createBlogTemplateProject()],
  ['shop', createShopTemplateProject()],
  ['portfolio', createArtPortfolioTemplateProject()],
  ['agency', createAgencyTemplateProject()],
  ['cafe', createCafeTemplateProject()],
  ['personal', createPersonalTemplateProject()],
];

describe('template catalog', () => {
  it('lists the neutral starter and every page-based template', () => {
    expect(TEMPLATES.map((template) => template.id)).toEqual([
      'neutral',
      'blog',
      'shop',
      'portfolio',
      'agency',
      'cafe',
      'personal',
    ]);
    expect(TEMPLATES.map((template) => template.name)).toEqual([
      'Neutral starter',
      'Blog',
      'E-commerce',
      'Art portfolio',
      'Creative studio',
      'Café',
      'Personal',
    ]);
    for (const template of TEMPLATES) {
      expect(template.tagline.length).toBeGreaterThan(5);
      expect(template.description.length).toBeGreaterThan(20);
      expect(template.pageSummary.length).toBeGreaterThan(0);
      expect(typeof template.create).toBe('function');
    }
    expect(getTemplate('blog')?.name).toBe('Blog');
    expect(getTemplate('nope')).toBeUndefined();
  });

  it('creates a fresh project for every call and falls back to the neutral starter for unknown ids', () => {
    for (const template of TEMPLATES) {
      const first = template.create();
      const second = template.create();
      expect(first).toEqual(second);
      expect(first).not.toBe(second);
      expect(first.pages[0]).not.toBe(second.pages[0]);
      first.pages[0]!.name = 'Changed';
      expect(second.pages[0]!.name).not.toBe('Changed');
    }
    const fallback = createProjectFromTemplate('unknown-template');
    expect(fallback.pages.map((page) => page.path)).toEqual(['/']);
    expect(fallback.name).toBe('Neutral starter');
  });
});

describe('template structure', () => {
  it('builds the neutral starter as a one-page project', () => {
    const project = createStarterProject();
    expect(project.schemaVersion).toBe(SITE_SCHEMA_VERSION);
    expect(project.name).toBe('Neutral starter');
    expect(project.pages).toHaveLength(1);
    expect(project.pages[0]).toMatchObject({ id: HOME_PAGE_ID, name: 'Home', path: '/' });
    expect(findNode(project.pages[0]!.root, 'cvs_showcase')?.type).toBe('canvas');
    expect(collectNodes(project.pages[0]!.root).length).toBeGreaterThan(20);
  });

  it('builds the five-page blog template with working internal links', () => {
    const project = createBlogTemplateProject();
    expect(project.name).toBe('Field Notes');
    expect(project.schemaVersion).toBe(SITE_SCHEMA_VERSION);
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Blog', '/blog'],
      ['Sample post', '/blog/sample-post'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ]);
    expect(project.pages.map((page) => page.id)).toEqual([
      'page_blog_home',
      'page_blog_list',
      'page_blog_post',
      'page_blog_about',
      'page_blog_contact',
    ]);

    const homeButtons = buttons(collectNodes(project.pages[0]!.root));
    expect(findButton(homeButtons, 'Read the latest')?.props.href).toBe('/blog');
    expect(findButton(homeButtons, 'About this journal')?.props.href).toBe('/about');
    expect(findButton(homeButtons, 'Read the essay →')?.props.href).toBe('/blog/sample-post');
    expect(project.pages[0]!.root.children?.length).toBeGreaterThanOrEqual(5);

    const postButtons = buttons(collectNodes(getPage(project, 'page_blog_post').root));
    expect(findButton(postButtons, '← All posts')?.props.href).toBe('/blog');
    expect(findButton(postButtons, 'Get in touch')?.props.href).toBe('/contact');

    const contactButtons = buttons(collectNodes(getPage(project, 'page_blog_contact').root));
    expect(findButton(contactButtons, 'Write to us')?.props.href).toBe('mailto:hello@fieldnotes.example');
  });

  it('builds the six-page shop template with matching product pages', () => {
    const project = createShopTemplateProject();
    expect(project.name).toBe('Common Goods');
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Shop', '/shop'],
      ['Stoneware mug', '/product/stoneware-mug'],
      ['Canvas tote', '/product/canvas-tote'],
      ['Linen notebook', '/product/linen-notebook'],
      ['About', '/about'],
    ]);

    const homeButtons = buttons(collectNodes(project.pages[0]!.root));
    expect(findButton(homeButtons, 'Shop the collection')?.props.href).toBe('/shop');
    expect(findButton(homeButtons, 'Our story')?.props.href).toBe('/about');
    expect(findButton(homeButtons, 'View the mug')?.props.href).toBe('/product/stoneware-mug');

    const shopButtons = buttons(collectNodes(getPage(project, 'page_shop_list').root));
    expect(shopButtons.filter((node) => String(node.props.label).startsWith('View product'))).toHaveLength(3);
    expect(shopButtons.map((node) => node.props.href)).toEqual(
      expect.arrayContaining(['/product/stoneware-mug', '/product/canvas-tote', '/product/linen-notebook']),
    );

    for (const slug of ['stoneware-mug', 'canvas-tote', 'linen-notebook']) {
      const productPage = project.pages.find((page) => page.path === `/product/${slug}`)!;
      const productButtons = buttons(collectNodes(productPage.root));
      expect(findButton(productButtons, '← Back to shop')?.props.href).toBe('/shop');
      expect(findButton(productButtons, 'Continue shopping')?.props.href).toBe('/shop');
      // Cart actions are deliberate placeholders until commerce is wired.
      expect(findButton(productButtons, 'Add to cart')?.props.href).toBe('#');
    }
  });

  it('builds the four-page art portfolio with a freely composed canvas hero', () => {
    const project = createArtPortfolioTemplateProject();
    expect(project.name).toBe('Mara Ellis');
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Works', '/works'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ]);
    const homeNodes = collectNodes(project.pages[0]!.root);
    const canvas = findNode(project.pages[0]!.root, 'art_home_canvas');
    expect(canvas?.type).toBe('canvas');
    expect(canvas?.props).toMatchObject({ designWidth: 1120, designHeight: 600, stackAt: 'mobile' });
    expect(canvas?.children).toHaveLength(6);
    for (const child of canvas!.children!) {
      expect(child.placement).toBeTruthy();
      expect(child.placement!.x).toBeGreaterThanOrEqual(0);
      expect(child.placement!.y).toBeGreaterThanOrEqual(0);
      expect(child.placement!.x + child.placement!.w).toBeLessThanOrEqual(1120);
      expect(child.placement!.y).toBeLessThan(600);
    }
    expect(canvas!.children!.filter((child) => child.type === 'image')).toHaveLength(3);
    expect(canvas!.children!.map((child) => child.props.label ?? child.props.text ?? child.type)).toContain('View the works');
    expect(findButton(buttons(homeNodes), 'See all works')?.props.href).toBe('/works');
    expect(findButton(buttons(homeNodes), 'Read the artist statement')?.props.href).toBe('/about');

    const worksNodes = collectNodes(getPage(project, 'page_art_works').root);
    const gallery = findNode(getPage(project, 'page_art_works').root, 'art_works_gallery_grid')!;
    expect(gallery.type).toBe('grid');
    expect(gallery.children).toHaveLength(6);
    expect(findButton(buttons(worksNodes), 'Inquire about available work')?.props.href).toBe('/contact');

    const contactButtons = buttons(collectNodes(getPage(project, 'page_art_contact').root));
    expect(findButton(contactButtons, 'Email the studio')?.props.href).toBe('mailto:mara@maraellis.example');

    // Every image in the Art portfolio template has square corners.
    const portfolioImages = collect(project).filter((node) => node.type === 'image');
    expect(portfolioImages).toHaveLength(14);
    for (const artwork of portfolioImages) {
      expect(artwork.style.radius, `${artwork.id} should have square corners`).toBe(0);
    }
  });

  it('builds the five-page creative studio template with linked services and work', () => {
    const project = createAgencyTemplateProject();
    expect(project.name).toBe('Fieldwork Studio');
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Services', '/services'],
      ['Work', '/work'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ]);
    const homeNodes = collectNodes(project.pages[0]!.root);
    expect(findNode(project.pages[0]!.root, 'ag_home_hero_title')?.props.text).toBe(
      'Considered design for small teams with big ideas.',
    );
    expect(findButton(buttons(homeNodes), 'Start a project')?.props.href).toBe('/contact');
    expect(findButton(buttons(homeNodes), 'See our work')?.props.href).toBe('/work');
    const servicesNodes = collectNodes(getPage(project, 'page_agency_services').root);
    expect(findNode(getPage(project, 'page_agency_services').root, 'ag_services_grid')?.children).toHaveLength(4);
    expect(findButton(buttons(servicesNodes), 'Ask us')?.props.href).toBe('/contact');
    const work = findNode(getPage(project, 'page_agency_work').root, 'ag_work_grid');
    expect(work?.children).toHaveLength(4);
    const contactButtons = buttons(collectNodes(getPage(project, 'page_agency_contact').root));
    expect(findButton(contactButtons, 'Email the studio')?.props.href).toBe('mailto:hello@fieldworkstudio.example');
  });

  it('builds the four-page café template with menu sections and visit details', () => {
    const project = createCafeTemplateProject();
    expect(project.name).toBe('Hearth & Crumb');
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Menu', '/menu'],
      ['Story', '/story'],
      ['Visit', '/visit'],
    ]);
    const homeNodes = collectNodes(project.pages[0]!.root);
    expect(findNode(project.pages[0]!.root, 'cf_home_hero_title')?.props.text).toBe('Slow mornings, warm plates.');
    expect(findButton(buttons(homeNodes), 'View the menu')?.props.href).toBe('/menu');
    expect(findButton(buttons(homeNodes), 'Find us')?.props.href).toBe('/visit');
    const menuPage = getPage(project, 'page_cafe_menu');
    expect(findNode(menuPage.root, 'cf_menu_morning_grid')?.children).toHaveLength(3);
    expect(findNode(menuPage.root, 'cf_menu_midday_grid')?.children).toHaveLength(3);
    expect(findNode(menuPage.root, 'cf_menu_drinks_grid')?.children).toHaveLength(3);
    expect(findButton(buttons(collectNodes(menuPage.root)), 'Hours & location')?.props.href).toBe('/visit');
    const visitButtons = buttons(collectNodes(getPage(project, 'page_cafe_visit').root));
    expect(findButton(visitButtons, 'Email the café')?.props.href).toBe('mailto:hello@hearthandcrumb.example');
  });

  it('builds the four-page personal template with projects, about, and contact', () => {
    const project = createPersonalTemplateProject();
    expect(project.name).toBe('Alex Morgan');
    expect(project.pages.map((page) => [page.name, page.path])).toEqual([
      ['Home', '/'],
      ['Projects', '/projects'],
      ['About', '/about'],
      ['Contact', '/contact'],
    ]);
    const homeNodes = collectNodes(project.pages[0]!.root);
    expect(findNode(project.pages[0]!.root, 'ps_home_hero_title')?.props.text).toBe(
      'Calm, useful tools for everyday work.',
    );
    expect(findButton(buttons(homeNodes), 'See selected projects')?.props.href).toBe('/projects');
    expect(findButton(buttons(homeNodes), 'Get in touch')?.props.href).toBe('/contact');
    expect(findNode(getPage(project, 'page_personal_projects').root, 'ps_projects_grid')?.children).toHaveLength(4);
    expect(findNode(getPage(project, 'page_personal_about').root, 'ps_about_facts_grid')?.children).toHaveLength(3);
    const contactButtons = buttons(collectNodes(getPage(project, 'page_personal_contact').root));
    expect(findButton(contactButtons, 'Send an email')?.props.href).toBe('mailto:alex@alexmorgan.example');
  });
});

describe('invariants across every template', () => {
  for (const [label, project] of projects) {
    describe(label, () => {
      it('uses the neutral Mono theme with no literal custom colors', () => {
        expect(project.schemaVersion).toBe(SITE_SCHEMA_VERSION);
        expect(project.theme.name).toBe('Mono');
        expect(project.theme.fonts).toEqual({ heading: 'sans', body: 'sans' });
        expect(project.theme.colors.background).toBe('#ffffff');
        for (const node of collect(project)) {
          for (const key of ['color', 'background', 'borderColor'] as const) {
            const value = node.style[key];
            if (value !== undefined) {
              expect(Object.keys(value)).toEqual(['token']);
              expect(String((value as { token: string }).token)).toBeTruthy();
            }
          }
        }
      });

      it('has a single home page, unique page IDs and paths, and at least one page', () => {
        const homePages = project.pages.filter((page) => page.path === '/');
        expect(homePages).toHaveLength(1);
        expect(getHomePage(project).path).toBe('/');
        expect(new Set(project.pages.map((page) => page.id)).size).toBe(project.pages.length);
        expect(new Set(project.pages.map((page) => page.path)).size).toBe(project.pages.length);
        for (const page of project.pages) {
          expect(page.id).toMatch(/^page_/);
          expect(page.path === '/' || page.path.startsWith('/')).toBe(true);
          expect(page.path === '/' || !page.path.endsWith('/')).toBe(true);
          expect(page.name.length).toBeGreaterThan(0);
          expect(page.root.id).toBe('root');
          expect(page.root.type).toBe('page');
          expect(page.root.children?.length).toBeGreaterThan(0);
        }
      });

      it('keeps every node ID unique across the entire project', () => {
        // Each page keeps the shared root id ("root"); every content node must still be unique.
        const ids = project.pages.flatMap((page) =>
          collectNodes(page.root)
            .filter((node) => node.type !== 'page')
            .map((node) => node.id),
        );
        const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
        expect(duplicates).toEqual([]);
        for (const id of ids) expect(id).toMatch(/^[a-zA-Z0-9_]+$/);
      });

      it('gives every page exactly one H1 heading', () => {
        for (const page of project.pages) {
          const h1s = collectNodes(page.root).filter((node) => node.type === 'heading' && node.props.level === 1);
          expect(h1s, `${page.name} should have one H1`).toHaveLength(1);
        }
      });

      it('only links to pages that exist (plus hashes, mailto, and external URLs)', () => {
        const paths = new Set(project.pages.map((page) => page.path));
        const allButtons = buttons(collect(project));
        expect(allButtons.length).toBeGreaterThan(0);
        for (const button of allButtons) {
          const href = String(button.props.href ?? '');
          expect(href.length).toBeGreaterThan(0);
          if (href.startsWith('/')) {
            expect(paths.has(href), `broken internal link ${href} near ${button.id}`).toBe(true);
          } else {
            expect(
              href === '#' || href.startsWith('mailto:') || href.startsWith('https://') || href.startsWith('http://'),
              `unexpected link target ${href}`,
            ).toBe(true);
          }
        }
      });
    });
  }
});
