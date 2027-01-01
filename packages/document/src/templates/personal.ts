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

const BRAND = 'Alex Morgan';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Projects', href: '/projects' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];
const FOOTER_NOTE = '© 2026 Alex Morgan · Designed and built with care.';

const PROJECTS = [
  {
    key: 'ledger',
    title: 'Ledger',
    meta: 'Personal finance · 2025',
    text: 'A quiet budgeting tool that helps freelancers see what is actually left after tax and set aside for the months ahead.',
    alt: 'Neutral abstract artwork for the Ledger project',
  },
  {
    key: 'notebook',
    title: 'Field Notebook',
    meta: 'Writing app · 2024',
    text: 'A small daily notebook with a calendar view, plain text files, and no notifications at all.',
    alt: 'Neutral abstract artwork for the Field Notebook project',
  },
  {
    key: 'atlas',
    title: 'Atlas Library',
    meta: 'Reading list · 2024',
    text: 'A shared reading list for a small book club, designed around what to read next rather than what you already finished.',
    alt: 'Neutral abstract artwork for the Atlas Library project',
  },
  {
    key: 'studio',
    title: 'Studio Hours',
    meta: 'Time tracking · 2023',
    text: 'A simple timer and weekly review for independent designers, with time grouped by project and by kind of work.',
    alt: 'Neutral abstract artwork for the Studio Hours project',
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

function createHomePage() {
  const prefix = 'ps_home_';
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
                eyebrow(`${prefix}hero_eyebrow`, 'PRODUCT DESIGNER · WRITER'),
                heading(`${prefix}hero_title`, 'Calm, useful tools for everyday work.', { fontSize: 58, lineHeight: 1.03 }, 1),
                paragraph(
                  `${prefix}hero_text`,
                  'I am Alex, a product designer who likes small software, clear writing, and interfaces that know when to get out of the way.',
                  { fontSize: 18, lineHeight: 1.6 },
                ),
                row(
                  `${prefix}hero_actions`,
                  [
                    primaryButton(`${prefix}hero_primary`, 'See selected projects', '/projects'),
                    outlineButton(`${prefix}hero_secondary`, 'Get in touch', '/contact'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 16, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 580 },
            ),
            image(`${prefix}hero_image`, 'Neutral abstract portrait placeholder for Alex Morgan', {
              aspect: '3/4',
              style: { radius: 22, imageWidth: 360 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}projects`,
      [
        heading(`${prefix}projects_heading`, 'Selected projects', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}projects_grid`,
          PROJECTS.slice(0, 3).map((project) => projectCard(`${prefix}project_`, project)),
          { columns: 3, gap: 18, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
        row(
          `${prefix}projects_actions`,
          [linkButton(`${prefix}projects_link`, 'See every project →', '/projects')],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}about`,
      [
        row(
          `${prefix}about_row`,
          [
            stack(
              `${prefix}about_copy`,
              [
                eyebrow(`${prefix}about_eyebrow`, 'A LITTLE CONTEXT'),
                heading(`${prefix}about_title`, 'Design is mostly listening.', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}about_text_1`,
                  'Most of my work starts with a long conversation and a simple question: what is this really for? I like projects where the answer is modest and the craft is careful.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}about_text_2`,
                  'I work independently with small teams and founders, usually on product strategy, interface design, and the writing that holds it together.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                outlineButton(`${prefix}about_button`, 'More about me', '/about'),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 520 },
            ),
            image(`${prefix}about_image`, 'Neutral abstract artwork representing Alex at work', {
              aspect: '4/3',
              style: { radius: 20, imageWidth: 440 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Have something in mind?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'I am always happy to hear about new projects, good questions, or a problem worth untangling.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Say hello', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_personal_home', 'Home', '/', children);
}

function createProjectsPage() {
  const prefix = 'ps_projects_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Projects',
          'A few independent products and collaborations from the last few years. Each one began with a small problem and a preference for fewer features done properly.',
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
            heading(`${prefix}cta_title`, 'Working on something similar?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Tell me a little about the idea and where it is stuck.',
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
  return templatePage('page_personal_projects', 'Projects', '/projects', children);
}

function createAboutPage() {
  const prefix = 'ps_about_';
  const facts = [
    {
      key: 'now',
      title: 'Currently',
      text: 'Designing independent tools and helping small teams simplify their products. Based in the Pacific Northwest, working remotely.',
    },
    {
      key: 'before',
      title: 'Before this',
      text: 'Product design at a small publishing platform and, earlier, an editorial studio. I have always liked working where words and interfaces meet.',
    },
    {
      key: 'outside',
      title: 'Outside work',
      text: 'Long walks, paper notebooks, and a slowly improving sourdough starter. I write occasionally about software and attention.',
    },
  ];

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'About Alex',
          'I am a product designer and occasional writer. I like thoughtful constraints, plain language, and software that feels calm to open every day.',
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
            image(`${prefix}story_image`, 'Neutral abstract portrait placeholder for Alex Morgan', {
              aspect: '3/4',
              style: { radius: 20, imageWidth: 360 },
            }),
            stack(
              `${prefix}story_copy`,
              [
                eyebrow(`${prefix}story_eyebrow`, 'THE LONGER VERSION'),
                heading(`${prefix}story_title`, 'A winding path to product design.', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}story_text_1`,
                  'I studied literature and worked in publishing before discovering that designing software felt a lot like editing: you are trying to make an idea easier to follow.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_2`,
                  'Over the last eight years I have worked with small teams on tools for writing, money, and daily planning. I am happiest when the scope is clear and the details matter.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_3`,
                  'If you are curious about how I work or want to compare notes, send a note through the contact page.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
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
      `${prefix}facts`,
      [
        heading(`${prefix}facts_heading`, 'A few quick facts', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}facts_grid`,
          facts.map((fact) =>
            cardStack(
              `${prefix}fact_${fact.key}`,
              [
                heading(`${prefix}fact_${fact.key}_title`, fact.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}fact_${fact.key}_text`, fact.text, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 18, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Let us compare notes.', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'I am open to a small number of projects each quarter.',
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
  return templatePage('page_personal_about', 'About', '/about', children);
}

function createContactPage() {
  const prefix = 'ps_contact_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Say hello.',
          'The best way to reach me is a short email. Tell me what you are working on, what stage it is at, and what you are hoping to figure out.',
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
                heading(`${prefix}email_title`, 'Email', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(`${prefix}email_address`, 'alex@alexmorgan.example', {
                  fontSize: 18,
                  lineHeight: 1.5,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                paragraph(
                  `${prefix}email_text`,
                  'I usually reply within two working days. If it is easier, send a few times that suit you for a short call.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                primaryButton(`${prefix}email_button`, 'Send an email', 'mailto:alex@alexmorgan.example'),
                paragraph(
                  `${prefix}email_note`,
                  'Replace this address with your own before publishing the site.',
                  { fontSize: 14, lineHeight: 1.6 },
                ),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
            cardStack(
              `${prefix}availability_card`,
              [
                heading(`${prefix}availability_title`, 'Availability', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}availability_text`,
                  'I take on one or two projects at a time, usually over four to eight weeks. If the timing is not right, I am still happy to point you toward someone who might be a good fit.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}availability_link`, 'See recent projects →', '/projects'),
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
  return templatePage('page_personal_contact', 'Contact', '/contact', children);
}

export function createPersonalTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_personal_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [createHomePage(), createProjectsPage(), createAboutPage(), createContactPage()],
  };
}
