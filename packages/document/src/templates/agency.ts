import { createThemeFromPalette } from '../theme';
import { SITE_SCHEMA_VERSION, type SiteProject } from '../project';
import {
  cardStack,
  eyebrow,
  grid,
  heading,
  image,
  introColumn,
  linkButton,
  outlineButton,
  paragraph,
  primaryButton,
  row,
  section,
  siteFooter,
  siteHeader,
  stack,
  templatePage,
  type TemplateLink,
} from './shared';

const BRAND = 'Fieldwork Studio';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];
const FOOTER_NOTE = '© 2026 Fieldwork Studio · Independent design for small teams with big ideas.';

const SERVICES = [
  {
    key: 'brand',
    title: 'Brand identity',
    text: 'Names, marks, typography, and the everyday pieces that make a small company feel unmistakably itself.',
  },
  {
    key: 'web',
    title: 'Websites',
    text: 'Clear, fast, content-first websites that are easy to update and built to last beyond a launch week.',
  },
  {
    key: 'direction',
    title: 'Art direction',
    text: 'Photography, illustration, and visual systems that give a growing brand a consistent point of view.',
  },
  {
    key: 'systems',
    title: 'Design systems',
    text: 'Simple component libraries and guidelines so your team can keep making new pages without losing the thread.',
  },
];

const PROCESS = [
  {
    key: 'listen',
    title: 'Listen closely',
    text: 'We start with conversations, not decks. The goal is to understand what makes the work worth doing before deciding how it should look.',
  },
  {
    key: 'shape',
    title: 'Shape the idea',
    text: 'A few focused directions, shown in the places they will actually live. We narrow together instead of presenting a wall of options.',
  },
  {
    key: 'build',
    title: 'Make it real',
    text: 'Templates, components, and practical notes for your team. Everything is handed over clean and ready to use.',
  },
];

const PROJECTS = [
  {
    key: 'northline',
    title: 'Northline Coffee',
    meta: 'Brand identity · Packaging',
    text: 'A warmer, clearer identity for a neighborhood roaster expanding into a second café.',
    alt: 'Neutral abstract artwork for the Northline Coffee brand project',
  },
  {
    key: 'harbor',
    title: 'Harbor Health',
    meta: 'Website · Design system',
    text: 'A calm patient website that makes booking, insurance, and finding a clinic feel straightforward.',
    alt: 'Neutral abstract artwork for the Harbor Health website project',
  },
  {
    key: 'fieldnotes',
    title: 'Field Notes Journal',
    meta: 'Editorial design · Web',
    text: 'A flexible reading experience for a long-running independent journal and its growing archive.',
    alt: 'Neutral abstract artwork for the Field Notes Journal project',
  },
  {
    key: 'littlegrove',
    title: 'Little Grove School',
    meta: 'Brand refresh · Website',
    text: 'A friendly refresh for a community school, with a clear admissions journey for new families.',
    alt: 'Neutral abstract artwork for the Little Grove School project',
  },
];

function projectCard(prefix: string, project: (typeof PROJECTS)[number]) {
  return cardStack(
    `${prefix}${project.key}`,
    [
      image(`${prefix}${project.key}_image`, project.alt, {
        aspect: '4/3',
        style: { radius: 14, imageWidth: 520 },
      }),
      eyebrow(`${prefix}${project.key}_meta`, project.meta),
      heading(`${prefix}${project.key}_title`, project.title, { fontSize: 22, lineHeight: 1.2 }, 3),
      paragraph(`${prefix}${project.key}_text`, project.text, { fontSize: 15, lineHeight: 1.6 }),
    ],
    { background: { token: 'background' }, gap: 10, alignItems: 'flex-start', paddingX: 16, paddingY: 16 },
  );
}

function serviceCard(prefix: string, service: (typeof SERVICES)[number], index: number) {
  return cardStack(
    `${prefix}${service.key}`,
    [
      eyebrow(`${prefix}${service.key}_num`, `0${index + 1}`),
      heading(`${prefix}${service.key}_title`, service.title, { fontSize: 22, lineHeight: 1.2 }, 3),
      paragraph(`${prefix}${service.key}_text`, service.text, { fontSize: 15, lineHeight: 1.6 }),
    ],
    { gap: 10, alignItems: 'flex-start' },
  );
}

function createHomePage() {
  const prefix = 'ag_home_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}hero`,
      [
        row(
          `${prefix}hero_row`,
          [
            stack(
              `${prefix}hero_copy`,
              [
                eyebrow(`${prefix}hero_eyebrow`, 'INDEPENDENT DESIGN STUDIO'),
                heading(`${prefix}hero_title`, 'Considered design for small teams with big ideas.', { fontSize: 54, lineHeight: 1.05 }, 1),
                paragraph(
                  `${prefix}hero_text`,
                  'Fieldwork is a two-person studio helping thoughtful companies find their voice, shape their website, and look consistent everywhere they show up.',
                  { fontSize: 18, lineHeight: 1.6 },
                ),
                row(
                  `${prefix}hero_actions`,
                  [
                    primaryButton(`${prefix}hero_primary`, 'Start a project', '/contact'),
                    outlineButton(`${prefix}hero_secondary`, 'See our work', '/work'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 16, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 580 },
            ),
            image(`${prefix}hero_image`, 'Neutral abstract artwork for the studio hero', {
              aspect: '4/3',
              style: { radius: 22, imageWidth: 440 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}services`,
      [
        heading(`${prefix}services_heading`, 'What we do', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}services_grid`,
          SERVICES.slice(0, 3).map((service, index) => serviceCard(`${prefix}service_`, service, index)),
          { columns: 3, gap: 18, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
        row(
          `${prefix}services_actions`,
          [linkButton(`${prefix}services_link`, 'Explore all services →', '/services')],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}work`,
      [
        heading(`${prefix}work_heading`, 'Selected work', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}work_grid`,
          PROJECTS.slice(0, 3).map((project) => projectCard(`${prefix}work_`, project)),
          { columns: 3, gap: 18, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
        row(
          `${prefix}work_actions`,
          [linkButton(`${prefix}work_link`, 'View every project →', '/work')],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Have a project in mind?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Tell us a little about the work, the timing, and what you are hoping to change.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Start a conversation', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_agency_home', 'Home', '/', children);
}

function createServicesPage() {
  const prefix = 'ag_services_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Services',
          'Most projects combine two or three of these. We scope each engagement together so the work stays focused on what your team actually needs.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}list`,
      [
        grid(
          `${prefix}grid`,
          SERVICES.map((service, index) => serviceCard(`${prefix}card_`, service, index)),
          { columns: 2, gap: 20, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 8, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}process`,
      [
        heading(`${prefix}process_heading`, 'How a project runs', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}process_grid`,
          PROCESS.map((step, index) =>
            stack(
              `${prefix}step_${step.key}`,
              [
                eyebrow(`${prefix}step_${step.key}_num`, `0${index + 1}`),
                heading(`${prefix}step_${step.key}_title`, step.title, { fontSize: 24, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}step_${step.key}_text`, step.text, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
            ),
          ),
          { columns: 3, gap: 24, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 28, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Not sure where to start?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Send a short note about what you are working on and we will suggest a sensible first step.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Ask us', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_agency_services', 'Services', '/services', children);
}

function createWorkPage() {
  const prefix = 'ag_work_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Selected work',
          'A small selection of recent identities, websites, and ongoing partnerships. Every project starts with a conversation and ends with something your team can run with.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}grid_section`,
      [
        grid(
          `${prefix}grid`,
          PROJECTS.map((project) => projectCard(`${prefix}project_`, project)),
          { columns: 2, gap: 24, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 8, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Could your project be next?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'We take on a handful of projects each season so every one gets our full attention.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Tell us about it', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_agency_work', 'Work', '/work', children);
}

function createAboutPage() {
  const prefix = 'ag_about_';
  const values = [
    {
      key: 'clear',
      title: 'Clear over clever',
      text: 'The work should make your story easier to understand, not show off how many ideas we can fit on one page.',
    },
    {
      key: 'small',
      title: 'Small by design',
      text: 'We keep the studio deliberately small so the people you meet are the people doing the work.',
    },
    {
      key: 'lasting',
      title: 'Built to last',
      text: 'No trend cycles or fragile one-off pages. You get practical systems your team can keep using.',
    },
  ];

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'A small studio, deliberately.',
          'Fieldwork Studio is led by two designers with a shared background in editorial work and a soft spot for small businesses that care about craft.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}story`,
      [
        row(
          `${prefix}story_row`,
          [
            image(`${prefix}story_image`, 'Neutral abstract artwork representing the studio workspace', {
              aspect: '4/3',
              style: { radius: 20, imageWidth: 460 },
            }),
            stack(
              `${prefix}story_copy`,
              [
                eyebrow(`${prefix}story_eyebrow`, 'ABOUT THE STUDIO'),
                heading(`${prefix}story_title`, 'Good work starts with listening.', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}story_text_1`,
                  'We started Fieldwork after years of working inside larger agencies and in-house teams. We wanted a simpler way to work: fewer layers, closer collaboration, and more attention on the details that make a brand feel real.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_2`,
                  'Today we partner with founders, small teams, and community organizations on identities and websites that need to last longer than a season.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                outlineButton(`${prefix}story_button`, 'Start a project', '/contact'),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 540 },
            ),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 16, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}values`,
      [
        heading(`${prefix}values_heading`, 'A few things we believe', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}values_grid`,
          values.map((value, index) =>
            stack(
              `${prefix}value_${value.key}`,
              [
                eyebrow(`${prefix}value_${value.key}_num`, `0${index + 1}`),
                heading(`${prefix}value_${value.key}_title`, value.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}value_${value.key}_text`, value.text, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
            ),
          ),
          { columns: 3, gap: 24, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 28, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Let us make something useful together.', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'We are currently booking projects for the next season.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Get in touch', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_agency_about', 'About', '/about', children);
}

function createContactPage() {
  const prefix = 'ag_contact_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Tell us what you are making.',
          'A short note is enough to get started. Tell us what the project is, who it is for, and roughly when you would like to launch.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cards`,
      [
        grid(
          `${prefix}grid`,
          [
            cardStack(
              `${prefix}email_card`,
              [
                heading(`${prefix}email_title`, 'Start a project', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}email_text`,
                  'Email is the best way to reach the studio. We usually reply within two working days with next steps or a time to talk.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                paragraph(`${prefix}email_address`, 'hello@fieldworkstudio.example', {
                  fontSize: 18,
                  lineHeight: 1.5,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                primaryButton(`${prefix}email_button`, 'Email the studio', 'mailto:hello@fieldworkstudio.example'),
                paragraph(
                  `${prefix}email_note`,
                  'Replace this address with your own before publishing the site.',
                  { fontSize: 14, lineHeight: 1.6 },
                ),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
            cardStack(
              `${prefix}studio_card`,
              [
                heading(`${prefix}studio_title`, 'Good to know', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}studio_text`,
                  'Most projects run for six to ten weeks from kickoff to handover. We work with teams remotely and share progress in short, regular reviews.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}studio_link`, 'See how a project runs →', '/services'),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
          ],
          { columns: 2, gap: 20, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 28, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_agency_contact', 'Contact', '/contact', children);
}

export function createAgencyTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_agency_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [createHomePage(), createServicesPage(), createWorkPage(), createAboutPage(), createContactPage()],
  };
}
