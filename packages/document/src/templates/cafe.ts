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

const BRAND = 'Hearth & Crumb';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Menu', href: '/menu' },
  { label: 'Story', href: '/story' },
  { label: 'Visit', href: '/visit' },
];
const FOOTER_NOTE = '© 2026 Hearth & Crumb · Baked slowly, served warmly.';

const MENU_SECTIONS = [
  {
    key: 'morning',
    title: 'Morning',
    note: 'Served until 11:30am, or until the basket is empty.',
    items: [
      { key: 'sourdough', name: 'Country sourdough', price: '$7', text: 'Naturally leavened, cracked wheat crust, and a soft open crumb. Baked at dawn.' },
      { key: 'croissant', name: 'Butter croissant', price: '$5', text: 'Laminated over three days with cultured butter and a little honey in the dough.' },
      { key: 'porridge', name: 'Steel-cut porridge', price: '$9', text: 'Toasted oats, poached pear, brown sugar, and a spoon of toasted seeds.' },
    ],
  },
  {
    key: 'midday',
    title: 'Midday',
    note: 'A short lunch board that changes with the market.',
    items: [
      { key: 'toast', name: 'Tomato & ricotta toast', price: '$13', text: 'Grilled sourdough, whipped ricotta, slow-roasted tomatoes, and basil oil.' },
      { key: 'beans', name: 'White beans on toast', price: '$14', text: 'Rosemary-braised beans, charred lemon, and a handful of bitter greens.' },
      { key: 'soup', name: 'Soup of the day', price: '$11', text: 'Whatever the garden and the market have plenty of, served with bread.' },
    ],
  },
  {
    key: 'drinks',
    title: 'Coffee & tea',
    note: 'Espresso from a small roaster two neighborhoods away.',
    items: [
      { key: 'filter', name: 'Filter coffee', price: '$4', text: 'Rotating single-origin beans, brewed by the cup. Ask what is on today.' },
      { key: 'flatwhite', name: 'Flat white', price: '$5', text: 'Double espresso with steamed milk, poured short and sweet.' },
      { key: 'tea', name: 'Loose-leaf tea', price: '$4', text: 'Black, green, or herbal, steeped to order and refilled with hot water.' },
    ],
  },
];

const VALUES = [
  {
    key: 'slow',
    title: 'Long mornings',
    text: 'We start before sunrise so the bread is ready when the first neighbors arrive. Nothing is rushed out of the oven.',
  },
  {
    key: 'local',
    title: 'Close to the source',
    text: 'Flour from a regional mill, milk from a nearby farm, and produce that changes with the season rather than a fixed menu.',
  },
  {
    key: 'neighbors',
    title: 'A room to linger',
    text: 'No laptops after noon on weekends, no rush on the coffee. Stay for a second cup or take it to the corner.',
  },
];

function createHomePage() {
  const prefix = 'cf_home_';
  const counter = [
    { key: 'bakes', title: 'Morning bakes', text: 'Sourdough loaves, buttery croissants, and a rotating tray of morning pastries from the oven.' },
    { key: 'plates', title: 'Midday plates', text: 'A short lunch board of toast, beans, and soup that follows the market each week.' },
    { key: 'coffee', title: 'Coffee & tea', text: 'Filter coffee brewed by the cup, espresso with milk, and loose-leaf tea for lingering.' },
  ];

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
                eyebrow(`${prefix}hero_eyebrow`, 'NEIGHBORHOOD CAFÉ & BAKERY'),
                heading(`${prefix}hero_title`, 'Slow mornings, warm plates.', { fontSize: 58, lineHeight: 1.03 }, 1),
                paragraph(
                  `${prefix}hero_text`,
                  'A small corner bakery serving naturally leavened bread, seasonal lunch plates, and coffee worth sitting down for.',
                  { fontSize: 18, lineHeight: 1.6 },
                ),
                row(
                  `${prefix}hero_actions`,
                  [
                    primaryButton(`${prefix}hero_primary`, 'View the menu', '/menu'),
                    outlineButton(`${prefix}hero_secondary`, 'Find us', '/visit'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 16, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 560 },
            ),
            image(`${prefix}hero_image`, 'Neutral abstract artwork for the café hero', {
              aspect: '4/3',
              style: { radius: 22, imageWidth: 460 },
            }),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}counter`,
      [
        heading(`${prefix}counter_heading`, 'At the counter today', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}counter_grid`,
          counter.map((item) =>
            cardStack(
              `${prefix}counter_${item.key}`,
              [
                heading(`${prefix}counter_${item.key}_title`, item.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}counter_${item.key}_text`, item.text, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 18, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
        row(
          `${prefix}counter_actions`,
          [linkButton(`${prefix}counter_link`, 'See the full menu →', '/menu')],
          { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}story`,
      [
        row(
          `${prefix}story_row`,
          [
            image(`${prefix}story_image`, 'Neutral abstract artwork representing the café kitchen', {
              aspect: '4/3',
              style: { radius: 20, imageWidth: 440 },
            }),
            stack(
              `${prefix}story_copy`,
              [
                eyebrow(`${prefix}story_eyebrow`, 'OUR STORY'),
                heading(`${prefix}story_title`, 'Started with one loaf and a borrowed oven.', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}story_text_1`,
                  'Hearth & Crumb began as a weekend baking table at the neighborhood market. A few years later we moved into the old corner shop on Mill Street and added a small kitchen.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_2`,
                  'We still bake the same way: slowly, by hand, and in amounts that let us know the people we are feeding.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                outlineButton(`${prefix}story_button`, 'Read our story', '/story'),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 540 },
            ),
          ],
          { gap: 40, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}visit`,
      [
        stack(
          `${prefix}visit_inner`,
          [
            heading(`${prefix}visit_title`, 'Come sit for a while.', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}visit_text`,
              'Open Tuesday to Sunday from 7:30am. Find us on the corner of Mill Street and Oak, a short walk from the park.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}visit_button`, 'Plan your visit', '/visit'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_cafe_home', 'Home', '/', children);
}

function createMenuPage() {
  const prefix = 'cf_menu_';
  const sections = MENU_SECTIONS.map((menu, index) =>
    section(
      `${prefix}${menu.key}`,
      [
        stack(
          `${prefix}${menu.key}_head`,
          [
            heading(`${prefix}${menu.key}_title`, menu.title, { fontSize: 34, lineHeight: 1.15 }, 2),
            paragraph(`${prefix}${menu.key}_note`, menu.note, { fontSize: 16, lineHeight: 1.6 }),
          ],
          { gap: 6, alignItems: 'flex-start', paddingX: 0, paddingY: 0 },
        ),
        grid(
          `${prefix}${menu.key}_grid`,
          menu.items.map((item) =>
            cardStack(
              `${prefix}${menu.key}_${item.key}`,
              [
                row(
                  `${prefix}${menu.key}_${item.key}_row`,
                  [
                    heading(`${prefix}${menu.key}_${item.key}_name`, item.name, { fontSize: 20, lineHeight: 1.25 }, 3),
                    paragraph(`${prefix}${menu.key}_${item.key}_price`, item.price, {
                      fontSize: 16,
                      lineHeight: 1.4,
                      color: { token: 'text' },
                      fontWeight: 600,
                    }),
                  ],
                  { gap: 12, alignItems: 'center', justifyContent: 'space-between', paddingX: 0, paddingY: 0 },
                ),
                paragraph(`${prefix}${menu.key}_${item.key}_text`, item.text, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 8, alignItems: 'stretch', paddingX: 18, paddingY: 18 },
            ),
          ),
          { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      {
        paddingY: index === 0 ? 28 : 56,
        gap: 22,
        background: { token: index % 2 === 0 ? 'background' : 'surface' },
        maxWidth: 1120,
      },
    ),
  );

  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Menu',
          'Baked each morning and written on the board before service. The menu changes with the season and whatever the market has plenty of.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    ...sections,
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'See you at the counter.', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Everything on the board is available to take away. Whole loaves can be reserved for the same day.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Hours & location', '/visit'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_cafe_menu', 'Menu', '/menu', children);
}

function createStoryPage() {
  const prefix = 'cf_story_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'A small bakery with long mornings.',
          'We opened the doors on Mill Street with one rule: make everything the way we would want it made for our own table.',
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
            image(`${prefix}story_image`, 'Neutral abstract artwork representing a baker shaping dough', {
              aspect: '4/3',
              style: { radius: 20, imageWidth: 460 },
            }),
            stack(
              `${prefix}story_copy`,
              [
                eyebrow(`${prefix}story_eyebrow`, 'FROM THE BEGINNING'),
                heading(`${prefix}story_title`, 'One loaf at a time.', { fontSize: 32, lineHeight: 1.15 }, 2),
                paragraph(
                  `${prefix}story_text_1`,
                  'The first year was a single oven, a market table, and a handwritten list of names for the Saturday loaf. People began to linger and ask when we might open something permanent.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_2`,
                  'When the old corner shop came up for lease, it felt like the right next step. We kept the long window, built a simple counter, and added a few more chairs than we thought we needed.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
                paragraph(
                  `${prefix}story_text_3`,
                  'Today the bakery is still small on purpose. We bake what we can sell, make as much as we can by hand, and close when the bread runs out.',
                  { fontSize: 16, lineHeight: 1.65 },
                ),
              ],
              { gap: 14, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 560 },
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
        heading(`${prefix}values_heading`, 'How we like to work', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}values_grid`,
          VALUES.map((value) =>
            cardStack(
              `${prefix}value_${value.key}`,
              [
                heading(`${prefix}value_${value.key}_title`, value.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}value_${value.key}_text`, value.text, { fontSize: 15, lineHeight: 1.6 }),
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
            heading(`${prefix}cta_title`, 'The kettle is usually on.', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Stop by for a cup, or check the menu before you make the walk over.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Plan your visit', '/visit'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_cafe_story', 'Story', '/story', children);
}

function createVisitPage() {
  const prefix = 'cf_visit_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Come by for a cup.',
          'We are on the corner of Mill Street and Oak, with the long window facing the park. Walk-ins are always welcome.',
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
              `${prefix}hours_card`,
              [
                heading(`${prefix}hours_title`, 'Hours', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}hours_week`,
                  'Tuesday – Friday\n7:30am – 4:00pm\n\nSaturday – Sunday\n8:00am – 4:00pm\n\nClosed Mondays',
                  { fontSize: 16, lineHeight: 1.7, color: { token: 'text' }, fontWeight: 500 },
                ),
                paragraph(
                  `${prefix}hours_note`,
                  'The bread basket usually sells out by early afternoon. Whole loaves can be reserved by phone the day before.',
                  { fontSize: 14, lineHeight: 1.6 },
                ),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
            cardStack(
              `${prefix}find_card`,
              [
                heading(`${prefix}find_title`, 'Find us', { fontSize: 22, lineHeight: 1.2 }, 2),
                paragraph(
                  `${prefix}find_address`,
                  '14 Mill Street\nCorner of Mill & Oak\nPortland, OR 97214',
                  { fontSize: 16, lineHeight: 1.7, color: { token: 'text' }, fontWeight: 500 },
                ),
                paragraph(
                  `${prefix}find_text`,
                  'Two blocks from the east gate of the park. Street parking is available on Oak, and the number 12 bus stops at the corner.',
                  { fontSize: 15, lineHeight: 1.6 },
                ),
                linkButton(`${prefix}find_link`, 'Back to the menu →', '/menu'),
              ],
              { background: { token: 'surface' }, gap: 12, alignItems: 'flex-start' },
            ),
          ],
          { columns: 2, gap: 20, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 8, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}image_section`,
      [
        image(`${prefix}image`, 'Neutral abstract illustration of the café corner and park', {
          aspect: '16/9',
          style: { radius: 20, imageWidth: 1120 },
        }),
      ],
      { paddingY: 24, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Questions before you visit?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Send a note and we will get back to you between bakes.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Email the café', 'mailto:hello@hearthandcrumb.example'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_cafe_visit', 'Visit', '/visit', children);
}

export function createCafeTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_cafe_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [createHomePage(), createMenuPage(), createStoryPage(), createVisitPage()],
  };
}
