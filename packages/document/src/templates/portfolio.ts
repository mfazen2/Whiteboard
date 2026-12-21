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
  tNode,
  templatePage,
  type TemplateLink,
} from './shared';

const BRAND = 'Mara Ellis';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Works', href: '/works' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];
const FOOTER_NOTE = '© 2026 Mara Ellis · All artwork shown is placeholder artwork.';

function workCard(id: string, title: string, meta: string, aspect: '16/9' | '4/3' | '1/1' | '3/4', alt: string) {
  return stack(
    id,
    [
      image(`${id}_image`, alt, { aspect, style: { radius: 16, imageWidth: 520 } }),
      heading(`${id}_title`, title, { fontSize: 22, lineHeight: 1.2 }, 3),
      paragraph(`${id}_meta`, meta, { fontSize: 14, lineHeight: 1.5 }),
    ],
    { gap: 9, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
  );
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

function createHomePage() {
  const prefix = 'art_home_';

  const heroCanvas = tNode('canvas', `${prefix}canvas`, {
    props: { designWidth: 1120, designHeight: 600, stackAt: 'mobile' },
    style: {
      background: { token: 'surface' },
      paddingX: 24,
      paddingY: 32,
      gap: 20,
      radius: 24,
      alignItems: 'flex-start',
    },
    children: [
      heading(
        `${prefix}canvas_title`,
        'Paintings for quiet rooms.',
        { fontSize: 58, lineHeight: 1.04, fontWeight: 700, textAlign: 'left' },
        1,
        { placement: { x: 64, y: 88, w: 500 } },
      ),
      paragraph(
        `${prefix}canvas_text`,
        'Works on paper and linen by Mara Ellis, made slowly in a small studio by the coast.',
        { fontSize: 17, lineHeight: 1.6 },
        { placement: { x: 64, y: 250, w: 420 } },
      ),
      primaryButton(`${prefix}canvas_cta`, 'View the works', '/works', { placement: { x: 64, y: 392, w: 208 } }),
      image(`${prefix}canvas_image_1`, 'Abstract painting study, portrait format', {
        aspect: '3/4',
        style: { radius: 18, imageWidth: 188 },
        extra: { placement: { x: 648, y: 56, w: 188 } },
      }),
      image(`${prefix}canvas_image_2`, 'Abstract painting study, square format', {
        aspect: '1/1',
        style: { radius: 18, imageWidth: 200 },
        extra: { placement: { x: 856, y: 176, w: 200 } },
      }),
      image(`${prefix}canvas_image_3`, 'Abstract painting study, landscape format', {
        aspect: '4/3',
        style: { radius: 18, imageWidth: 180 },
        extra: { placement: { x: 650, y: 372, w: 180 } },
      }),
    ],
  });

  const selected = [
    workCard(
      `${prefix}work_tidal`,
      'Tidal Study No. 3',
      'Oil on linen · 2026',
      '3/4',
      'Abstract painting in neutral tones titled Tidal Study No. 3',
    ),
    workCard(
      `${prefix}work_quiet`,
      'Quiet Field',
      'Acrylic and pencil on panel · 2025',
      '1/1',
      'Abstract painting in neutral tones titled Quiet Field',
    ),
    workCard(
      `${prefix}work_window`,
      'Morning Window',
      'Oil on canvas · 2025',
      '4/3',
      'Abstract painting in neutral tones titled Morning Window',
    ),
  ];

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(`${prefix}hero`, [heroCanvas], {
      paddingY: 24,
      gap: 0,
      background: { token: 'background' },
      maxWidth: 1120,
      alignItems: 'flex-start',
    }),
    section(
      `${prefix}selected`,
      [
        heading(`${prefix}selected_heading`, 'Selected works', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(`${prefix}selected_grid`, selected, {
          columns: 3,
          gap: 20,
          alignItems: 'flex-start',
          paddingX: 0,
          paddingY: 0,
        }),
        row(
          `${prefix}selected_actions`,
          [
            primaryButton(`${prefix}selected_all`, 'See all works', '/works'),
            outlineButton(`${prefix}selected_about`, 'About the artist', '/about'),
          ],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}about`,
      [
        row(
          `${prefix}about_row`,
          [
            image(`${prefix}about_image`, 'Abstract neutral artwork representing the artist studio', {
              aspect: '3/4',
              style: { radius: 24, imageWidth: 360 },
            }),
            stack(
              `${prefix}about_copy`,
              [
                eyebrow(`${prefix}about_eyebrow`, 'ABOUT THE ARTIST'),
                heading(`${prefix}about_title`, 'A slow, observational practice', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}about_text_1`,
                  'Mara Ellis makes paintings and works on paper that begin with ordinary light: a window at a certain hour, the shape of a field after rain, the surface of the water at low tide.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}about_text_2`,
                  'Each piece is built slowly in layers, with long periods of looking between each mark. The work is held in small, quiet spaces so that it can be lived with for a long time.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                outlineButton(`${prefix}about_button`, 'Read the artist statement', '/about'),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 560 },
            ),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_art_home', 'Home', '/', children);
}

// ---------------------------------------------------------------------------
// Works
// ---------------------------------------------------------------------------

function createWorksPage() {
  const prefix = 'art_works_';
  const works = [
    workCard(`${prefix}work_tidal`, 'Tidal Study No. 3', 'Oil on linen · 2026', '3/4', 'Abstract painting in neutral tones titled Tidal Study No. 3'),
    workCard(`${prefix}work_quiet`, 'Quiet Field', 'Acrylic and pencil on panel · 2025', '1/1', 'Abstract painting in neutral tones titled Quiet Field'),
    workCard(`${prefix}work_window`, 'Morning Window', 'Oil on canvas · 2025', '4/3', 'Abstract painting in neutral tones titled Morning Window'),
    workCard(`${prefix}work_shore`, 'Shoreline, Late Light', 'Oil on linen · 2025', '4/3', 'Abstract painting in neutral tones titled Shoreline, Late Light'),
    workCard(`${prefix}work_stone`, 'Stone and Shadow', 'Gouache on paper · 2024', '3/4', 'Abstract painting in neutral tones titled Stone and Shadow'),
    workCard(`${prefix}work_garden`, 'Small Garden', 'Oil on board · 2024', '1/1', 'Abstract painting in neutral tones titled Small Garden'),
  ];

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Works',
          'Paintings and works on paper made between 2024 and 2026. Available works are noted in each caption; inquiries are welcome.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}gallery`,
      [
        grid(`${prefix}gallery_grid`, works, {
          columns: 3,
          gap: 28,
          alignItems: 'flex-start',
          paddingX: 0,
          paddingY: 0,
        }),
      ],
      { paddingY: 8, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Interested in a piece?', { fontSize: 30, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Available works and commissions can be discussed directly with the studio.',
              { fontSize: 16, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Inquire about available work', '/contact'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_art_works', 'Works', '/works', children);
}

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

function createAboutPage() {
  const prefix = 'art_about_';
  const exhibitions = [
    { key: 'tidal', year: '2026', title: 'Tidal Studies', venue: 'Solo exhibition · North Coast Gallery' },
    { key: 'quiet', year: '2025', title: 'Quiet Fields', venue: 'Two-person exhibition · Foundry Arts' },
    { key: 'windows', year: '2024', title: 'Morning Windows', venue: 'Group exhibition · The Drawing Room' },
  ];

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        row(
          `${prefix}intro_row`,
          [
            image(`${prefix}intro_image`, 'Abstract neutral portrait artwork representing the artist', {
              aspect: '3/4',
              style: { radius: 24, imageWidth: 360 },
            }),
            stack(
              `${prefix}intro_copy`,
              [
                eyebrow(`${prefix}intro_eyebrow`, 'ABOUT'),
                heading(`${prefix}intro_title`, 'Mara Ellis', { fontSize: 50, lineHeight: 1.08 }, 1),
                paragraph(`${prefix}intro_meta`, 'Painter and printmaker · Coastal studio', {
                  fontSize: 16,
                  lineHeight: 1.5,
                  color: { token: 'text' },
                  fontWeight: 500,
                }),
                paragraph(
                  `${prefix}intro_text_1`,
                  'Mara Ellis makes paintings, prints, and works on paper from a small studio on the coast. Her practice is led by close observation of weather, light, and the changing shapes of the landscape.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}intro_text_2`,
                  'She works in short, unhurried series, returning to the same motif until it has been looked at from every side. Works are held in private collections and shown in small group and solo exhibitions.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                row(
                  `${prefix}intro_actions`,
                  [
                    primaryButton(`${prefix}intro_primary`, 'View the works', '/works'),
                    linkButton(`${prefix}intro_link`, 'Get in touch →', '/contact'),
                  ],
                  { gap: 16, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 580 },
            ),
          ],
          { gap: 40, alignItems: 'flex-start', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}statement`,
      [
        stack(
          `${prefix}statement_inner`,
          [
            heading(`${prefix}statement_title`, 'Artist statement', { fontSize: 30, lineHeight: 1.15 }, 2),
            paragraph(
              `${prefix}statement_text_1`,
              'I am interested in the moments when a familiar place becomes strange again: the hour when the light turns, the tide pulls back from the shore, the quiet after a long period of rain.',
              { fontSize: 17, lineHeight: 1.7 },
            ),
            paragraph(
              `${prefix}statement_text_2`,
              'Each painting begins with a few marks and a long period of looking. I build the surface slowly, scraping back and adding thin layers until the image feels less like a description and more like a memory of being somewhere.',
              { fontSize: 17, lineHeight: 1.7 },
            ),
            paragraph(
              `${prefix}statement_text_3`,
              'The work is intentionally quiet. I hope it asks for a slower kind of attention and gives something back over time.',
              { fontSize: 17, lineHeight: 1.7 },
            ),
          ],
          { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 780 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}exhibitions`,
      [
        heading(`${prefix}exhibitions_heading`, 'Selected exhibitions', { fontSize: 30, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}exhibitions_grid`,
          exhibitions.map((item) =>
            cardStack(
              `${prefix}exhibition_${item.key}`,
              [
                eyebrow(`${prefix}exhibition_${item.key}_year`, item.year),
                heading(`${prefix}exhibition_${item.key}_title`, item.title, { fontSize: 20, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}exhibition_${item.key}_venue`, item.venue, { fontSize: 14, lineHeight: 1.55 }),
              ],
              { gap: 8, paddingX: 20, paddingY: 20, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_art_about', 'About', '/about', children);
}

// ---------------------------------------------------------------------------
// Contact
// ---------------------------------------------------------------------------

function createContactPage() {
  const prefix = 'art_contact_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}main`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Contact',
          'For available works, commissions, or studio visits, send a note. Include the title of any piece you are asking about.',
          { maxWidth: 680 },
        ),
        grid(
          `${prefix}cards`,
          [
            cardStack(
              `${prefix}inquiries_card`,
              [
                heading(`${prefix}inquiries_title`, 'Inquiries', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(`${prefix}inquiries_email`, 'mara@maraellis.example', {
                  fontSize: 18,
                  lineHeight: 1.5,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                primaryButton(`${prefix}inquiries_button`, 'Email the studio', 'mailto:mara@maraellis.example'),
                paragraph(
                  `${prefix}inquiries_note`,
                  'Replace this address with your own before publishing the site.',
                  { fontSize: 14, lineHeight: 1.6 },
                ),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
            cardStack(
              `${prefix}studio_card`,
              [
                heading(`${prefix}studio_title`, 'Studio', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}studio_text`,
                  'The studio is open by appointment for collectors, curators, and anyone curious about a particular piece. Please write ahead with a few dates that suit you.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}studio_link`, 'Return to the works →', '/works'),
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
  return templatePage('page_art_contact', 'Contact', '/contact', children);
}

export function createArtPortfolioTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_portfolio_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [createHomePage(), createWorksPage(), createAboutPage(), createContactPage()],
  };
}
