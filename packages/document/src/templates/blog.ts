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

const BRAND = 'Field Notes';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];
const FOOTER_NOTE = '© 2026 Field Notes · A quiet corner of the internet.';

const RECENT_NOTES = [
  {
    key: 'archive',
    meta: 'PRACTICE · 4 MIN READ',
    title: 'The quiet power of a small archive',
    excerpt: 'Why a modest collection of notes can outlast any ambitious productivity system.',
  },
  {
    key: 'attention',
    meta: 'OBSERVATION · 3 MIN READ',
    title: 'What changes when you look twice',
    excerpt: 'A short exercise in paying attention to the ordinary things that surround a working day.',
  },
  {
    key: 'margin',
    meta: 'NOTEBOOK · 5 MIN READ',
    title: 'Notes from the margin',
    excerpt: 'Fragments on reading, walking, and leaving enough space for an idea to arrive.',
  },
];

const LIST_POSTS = [
  {
    key: 'archive',
    meta: 'PRACTICE · 4 MIN READ',
    title: 'The quiet power of a small archive',
    excerpt: 'A small, steady record of what you noticed can become more useful than a perfect system.',
  },
  {
    key: 'attention',
    meta: 'OBSERVATION · 3 MIN READ',
    title: 'What changes when you look twice',
    excerpt: 'Slowing down for one more look is often the whole creative practice.',
  },
  {
    key: 'margin',
    meta: 'NOTEBOOK · 5 MIN READ',
    title: 'Notes from the margin',
    excerpt: 'Fragments on reading, walking, and leaving room for an unfinished thought.',
  },
];

function createHomePage() {
  const prefix = 'blg_home_';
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
                eyebrow(`${prefix}hero_eyebrow`, 'A PERSONAL JOURNAL'),
                heading(`${prefix}hero_title`, 'Slow ideas, clearly told.', { fontSize: 54, lineHeight: 1.06 }, 1),
                paragraph(
                  `${prefix}hero_text`,
                  'Field Notes is a home for essays, observations, and half-formed thoughts about making things carefully and paying attention to the ordinary.',
                  { fontSize: 18, lineHeight: 1.6 },
                ),
                row(
                  `${prefix}hero_actions`,
                  [
                    primaryButton(`${prefix}hero_primary`, 'Read the latest', '/blog'),
                    outlineButton(`${prefix}hero_secondary`, 'About this journal', '/about'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 16, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 600 },
            ),
            image(`${prefix}hero_image`, 'Abstract neutral journal artwork', {
              aspect: '3/4',
              style: { radius: 24, imageWidth: 400 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}featured`,
      [
        heading(`${prefix}featured_heading`, 'Featured essay', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}featured_grid`,
          [
            cardStack(
              `${prefix}featured_card`,
              [
                eyebrow(`${prefix}featured_meta`, 'ESSAY · 6 MIN READ'),
                heading(
                  `${prefix}featured_title`,
                  'The quiet power of a small archive',
                  { fontSize: 30, lineHeight: 1.15 },
                  2,
                ),
                paragraph(
                  `${prefix}featured_excerpt`,
                  'A personal archive does not need to be exhaustive. It needs to be tended. A few notes, returned to often, can become a place to think.',
                  { fontSize: 16, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}featured_link`, 'Read the essay →', '/blog/sample-post'),
              ],
              { background: { token: 'background' }, gap: 14, paddingX: 28, paddingY: 28 },
            ),
            image(`${prefix}featured_image`, 'Neutral abstract artwork for the featured essay', {
              aspect: '4/3',
              style: { radius: 20, imageWidth: 520 },
            }),
          ],
          { columns: 2, gap: 24, alignItems: 'center', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}notes`,
      [
        heading(`${prefix}notes_heading`, 'Recent notes', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}notes_grid`,
          RECENT_NOTES.map((note) =>
            cardStack(
              `${prefix}notes_${note.key}`,
              [
                eyebrow(`${prefix}notes_${note.key}_meta`, note.meta),
                heading(`${prefix}notes_${note.key}_title`, note.title, { fontSize: 24, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}notes_${note.key}_text`, note.excerpt, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
        row(
          `${prefix}notes_actions`,
          [primaryButton(`${prefix}notes_all`, 'Browse every note', '/blog')],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_blog_home', 'Home', '/', children);
}

function createBlogListPage() {
  const prefix = 'blg_list_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'The journal',
          'Essays, field notes, and small observations. Start anywhere — the archive is meant to be wandered.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}posts`,
      [
        grid(
          `${prefix}posts_grid`,
          LIST_POSTS.map((post) =>
            cardStack(
              `${prefix}post_${post.key}`,
              [
                eyebrow(`${prefix}post_${post.key}_meta`, post.meta),
                heading(`${prefix}post_${post.key}_title`, post.title, { fontSize: 24, lineHeight: 1.2 }, 2),
                paragraph(`${prefix}post_${post.key}_text`, post.excerpt, { fontSize: 15, lineHeight: 1.6 }),
                linkButton(`${prefix}post_${post.key}_link`, 'Read the essay →', '/blog/sample-post'),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 20, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 16, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_blog_list', 'Blog', '/blog', children);
}

function createBlogPostPage() {
  const prefix = 'blg_post_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}article`,
      [
        linkButton(`${prefix}back_top`, '← All posts', '/blog'),
        eyebrow(`${prefix}meta`, 'ESSAY · 6 MIN READ'),
        heading(`${prefix}title`, 'The quiet power of a small archive', { fontSize: 46, lineHeight: 1.08 }, 1),
        paragraph(
          `${prefix}lede`,
          'A personal archive does not need to be exhaustive. It needs to be tended. A few notes, returned to often, can become a place to think.',
          { fontSize: 19, lineHeight: 1.6, color: { token: 'text' } },
        ),
        image(`${prefix}image`, 'Neutral abstract editorial artwork', {
          aspect: '16/9',
          style: { radius: 20, imageWidth: 760 },
        }),
        paragraph(
          `${prefix}body_1`,
          'Most of us keep more than we revisit. Bookmarks pile up, drafts multiply, and the folder we meant to organize becomes another thing to feel behind on. A small archive begins with the opposite instinct: keep less, and return more.',
          { fontSize: 17, lineHeight: 1.7 },
        ),
        paragraph(
          `${prefix}body_2`,
          'The point is not to build a perfect system. It is to give a few ideas enough room to change. One page of notes read four times will teach you more than forty pages skimmed once.',
          { fontSize: 17, lineHeight: 1.7 },
        ),
        heading(`${prefix}subhead`, 'What a small archive can do', { fontSize: 28, lineHeight: 1.2 }, 2),
        paragraph(
          `${prefix}body_3`,
          'First, it makes collecting feel like tending rather than hoarding. You begin to notice which ideas keep asking to be written down. Those are usually the ones worth following.',
          { fontSize: 17, lineHeight: 1.7 },
        ),
        paragraph(
          `${prefix}body_4`,
          'Second, it gives your future self a way in. A short note with a clear title and a little context is a door you can open later. The archive becomes less like storage and more like a conversation.',
          { fontSize: 17, lineHeight: 1.7 },
        ),
        row(
          `${prefix}actions`,
          [
            primaryButton(`${prefix}primary`, 'Back to the journal', '/blog'),
            outlineButton(`${prefix}secondary`, 'Get in touch', '/contact'),
          ],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 760, alignItems: 'flex-start' },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_blog_post', 'Sample post', '/blog/sample-post', children);
}

function createAboutPage() {
  const prefix = 'blg_about_';
  const values = [
    {
      key: 'essays',
      title: 'Essays',
      body: 'Longer pieces that take one idea seriously and follow it as far as it wants to go.',
    },
    {
      key: 'field_notes',
      title: 'Field notes',
      body: 'Short observations gathered from reading, walking, making, and paying attention.',
    },
    {
      key: 'reading_lists',
      title: 'Reading lists',
      body: 'Small collections of books and links that keep finding their way back into the conversation.',
    },
  ];
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        row(
          `${prefix}intro_row`,
          [
            stack(
              `${prefix}intro_copy`,
              [
                eyebrow(`${prefix}intro_eyebrow`, 'ABOUT'),
                heading(`${prefix}intro_title`, 'A journal for unfinished thoughts.', { fontSize: 48, lineHeight: 1.08 }, 1),
                paragraph(
                  `${prefix}intro_text_1`,
                  'Field Notes began as a folder of fragments: sentences copied out of books, questions jotted down after a walk, and ideas that were not ready to become essays.',
                  { fontSize: 17, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}intro_text_2`,
                  'It is still that, mostly. The only difference is that the folder now has a door, and you are welcome to come in.',
                  { fontSize: 17, lineHeight: 1.65 },
                ),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 580 },
            ),
            image(`${prefix}intro_image`, 'Abstract neutral portrait-orientation artwork', {
              aspect: '3/4',
              style: { radius: 24, imageWidth: 340 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}values`,
      [
        heading(`${prefix}values_heading`, "What you'll find here", { fontSize: 32, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}values_grid`,
          values.map((value) =>
            cardStack(
              `${prefix}value_${value.key}`,
              [
                heading(`${prefix}value_${value.key}_title`, value.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}value_${value.key}_text`, value.body, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { background: { token: 'background' }, gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_blog_about', 'About', '/about', children);
}

function createContactPage() {
  const prefix = 'blg_contact_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}main`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Say hello',
          'Questions, corrections, or a book you think belongs here? Email is the best place to reach the journal.',
          { maxWidth: 680 },
        ),
        grid(
          `${prefix}cards`,
          [
            cardStack(
              `${prefix}email_card`,
              [
                heading(`${prefix}email_title`, 'Email', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(`${prefix}email_address`, 'hello@fieldnotes.example', {
                  fontSize: 18,
                  lineHeight: 1.5,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                primaryButton(`${prefix}email_button`, 'Write to us', 'mailto:hello@fieldnotes.example'),
                paragraph(
                  `${prefix}email_note`,
                  'Replace this address with your own before publishing the site.',
                  { fontSize: 14, lineHeight: 1.6 },
                ),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
            cardStack(
              `${prefix}reply_card`,
              [
                heading(`${prefix}reply_title`, 'Response time', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}reply_text`,
                  'Notes are usually answered within two working days. If you are writing about a specific essay, mention its title so it is easy to find.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}reply_link`, 'Read the latest notes →', '/blog'),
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
  return templatePage('page_blog_contact', 'Contact', '/contact', children);
}

export function createBlogTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_blog_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [createHomePage(), createBlogListPage(), createBlogPostPage(), createAboutPage(), createContactPage()],
  };
}
