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

const BRAND = 'Common Goods';
const NAV: TemplateLink[] = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop' },
  { label: 'About', href: '/about' },
];
const FOOTER_NOTE = '© 2026 Common Goods · Small-batch goods for everyday use.';

interface Product {
  key: string;
  slug: string;
  pageId: string;
  name: string;
  price: string;
  blurb: string;
  details: string;
  alt: string;
}

const PRODUCTS: Product[] = [
  {
    key: 'mug',
    slug: 'stoneware-mug',
    pageId: 'page_shop_product_mug',
    name: 'Stoneware mug',
    price: '$28',
    blurb: 'A hand-thrown 12 oz mug with a matte glaze. Dishwasher and microwave safe.',
    details: 'Made in small batches from speckled stoneware. Each mug is finished by hand, so color and shape vary slightly from piece to piece.',
    alt: 'Neutral abstract product artwork for the stoneware mug',
  },
  {
    key: 'tote',
    slug: 'canvas-tote',
    pageId: 'page_shop_product_tote',
    name: 'Canvas tote',
    price: '$36',
    blurb: 'A sturdy 16 oz organic cotton tote for market runs and everyday carrying.',
    details: 'Reinforced at the handles and sewn with a wide base so it stands on its own. Unbleached cotton with a single-color screen print.',
    alt: 'Neutral abstract product artwork for the canvas tote',
  },
  {
    key: 'notebook',
    slug: 'linen-notebook',
    pageId: 'page_shop_product_notebook',
    name: 'Linen notebook',
    price: '$22',
    blurb: 'A lay-flat notebook with 160 pages of warm white paper and a linen cover.',
    details: 'Bound by hand with a lay-flat spine, 100 gsm paper that takes ink and pencil well, and a linen cover in a soft natural tone.',
    alt: 'Neutral abstract product artwork for the linen notebook',
  },
];

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

function createHomePage() {
  const prefix = 'shp_home_';
  const featured = PRODUCTS[0]!;
  const values = [
    {
      key: 'makers',
      title: 'Small-batch makers',
      body: 'Every item is made in short runs with independent studios and makers we know by name.',
    },
    {
      key: 'packaging',
      title: 'Plastic-free packaging',
      body: 'Orders travel in recycled paper, paper tape, and compostable wrap. Nothing extra, nothing plastic.',
    },
    {
      key: 'returns',
      title: 'Easy 30-day returns',
      body: 'Live with it for a month. If it does not fit your everyday routine, send it back for a simple return.',
    },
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
                eyebrow(`${prefix}hero_eyebrow`, 'SMALL-BATCH EVERYDAY GOODS'),
                heading(`${prefix}hero_title`, 'Everyday goods, thoughtfully made.', { fontSize: 54, lineHeight: 1.06 }, 1),
                paragraph(
                  `${prefix}hero_text`,
                  'Useful objects for the kitchen, the desk, and the daily walk. Designed to be used often and made to last.',
                  { fontSize: 18, lineHeight: 1.6 },
                ),
                row(
                  `${prefix}hero_actions`,
                  [
                    primaryButton(`${prefix}hero_primary`, 'Shop the collection', '/shop'),
                    outlineButton(`${prefix}hero_secondary`, 'Our story', '/about'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 16, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 600 },
            ),
            image(`${prefix}hero_image`, 'Neutral abstract still-life artwork', {
              aspect: '4/3',
              style: { radius: 24, imageWidth: 460 },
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
        heading(`${prefix}featured_heading`, 'Featured this season', { fontSize: 34, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}featured_grid`,
          [
            image(`${prefix}featured_image`, featured.alt, {
              aspect: '1/1',
              style: { radius: 22, imageWidth: 460 },
            }),
            stack(
              `${prefix}featured_copy`,
              [
                eyebrow(`${prefix}featured_meta`, 'FEATURED · SMALL BATCH'),
                heading(`${prefix}featured_title`, featured.name, { fontSize: 36, lineHeight: 1.12 }, 2),
                paragraph(`${prefix}featured_price`, featured.price, {
                  fontSize: 22,
                  lineHeight: 1.4,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                paragraph(`${prefix}featured_text`, featured.blurb, { fontSize: 17, lineHeight: 1.65 }),
                row(
                  `${prefix}featured_actions`,
                  [
                    primaryButton(`${prefix}featured_primary`, 'View the mug', `/product/${featured.slug}`),
                    linkButton(`${prefix}featured_link`, 'See the whole shop →', '/shop'),
                  ],
                  { gap: 16, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
              ],
              { gap: 12, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 500 },
            ),
          ],
          { columns: 2, gap: 36, alignItems: 'center', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 64, gap: 24, background: { token: 'surface' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}values`,
      [
        heading(`${prefix}values_heading`, 'Made to be lived with', { fontSize: 32, lineHeight: 1.15 }, 2),
        grid(
          `${prefix}values_grid`,
          values.map((value) =>
            cardStack(
              `${prefix}value_${value.key}`,
              [
                heading(`${prefix}value_${value.key}_title`, value.title, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}value_${value.key}_text`, value.body, { fontSize: 15, lineHeight: 1.6 }),
              ],
              { gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 16, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_shop_home', 'Home', '/', children);
}

// ---------------------------------------------------------------------------
// Shop listing
// ---------------------------------------------------------------------------

function createShopPage() {
  const prefix = 'shp_list_';
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Shop all',
          'A small collection of useful, everyday objects. Each one is made in a short run and shipped without plastic.',
        ),
      ],
      { paddingY: 56, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}products`,
      [
        grid(
          `${prefix}products_grid`,
          PRODUCTS.map((product) =>
            cardStack(
              `${prefix}card_${product.key}`,
              [
                image(`${prefix}card_${product.key}_image`, product.alt, {
                  aspect: '1/1',
                  style: { radius: 14, imageWidth: 520 },
                }),
                eyebrow(`${prefix}card_${product.key}_meta`, 'SMALL BATCH'),
                heading(`${prefix}card_${product.key}_title`, product.name, { fontSize: 22, lineHeight: 1.2 }, 3),
                paragraph(`${prefix}card_${product.key}_price`, product.price, {
                  fontSize: 16,
                  lineHeight: 1.4,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                paragraph(`${prefix}card_${product.key}_text`, product.blurb, { fontSize: 14, lineHeight: 1.55 }),
                linkButton(`${prefix}card_${product.key}_link`, 'View product →', `/product/${product.slug}`),
              ],
              { paddingX: 16, paddingY: 16, gap: 10, alignItems: 'flex-start' },
            ),
          ),
          { columns: 3, gap: 20, alignItems: 'stretch', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 8, gap: 24, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_shop_list', 'Shop', '/shop', children);
}

// ---------------------------------------------------------------------------
// Product detail pages
// ---------------------------------------------------------------------------

function createProductPage(product: Product) {
  const prefix = `shp_${product.key}_`;
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}main`,
      [
        linkButton(`${prefix}back`, '← Back to shop', '/shop'),
        grid(
          `${prefix}grid`,
          [
            image(`${prefix}image`, product.alt, {
              aspect: '1/1',
              style: { radius: 24, imageWidth: 520 },
            }),
            stack(
              `${prefix}copy`,
              [
                eyebrow(`${prefix}meta`, 'SMALL BATCH'),
                heading(`${prefix}title`, product.name, { fontSize: 46, lineHeight: 1.08 }, 1),
                paragraph(`${prefix}price`, product.price, {
                  fontSize: 22,
                  lineHeight: 1.4,
                  color: { token: 'text' },
                  fontWeight: 600,
                }),
                paragraph(`${prefix}blurb`, product.blurb, { fontSize: 17, lineHeight: 1.65 }),
                paragraph(`${prefix}details`, product.details, { fontSize: 15, lineHeight: 1.65 }),
                row(
                  `${prefix}actions`,
                  [
                    primaryButton(`${prefix}add`, 'Add to cart', '#'),
                    outlineButton(`${prefix}continue`, 'Continue shopping', '/shop'),
                  ],
                  { gap: 10, alignItems: 'center', justifyContent: 'flex-start', paddingX: 0, paddingY: 0 },
                ),
                paragraph(
                  `${prefix}note`,
                  'Connect a store to accept payments and manage orders. Until then, cart buttons are placeholders.',
                  { fontSize: 13, lineHeight: 1.6 },
                ),
              ],
              { gap: 12, alignItems: 'flex-start', paddingX: 0, paddingY: 0, maxWidth: 520 },
            ),
          ],
          { columns: 2, gap: 36, alignItems: 'center', paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 24, background: { token: 'background' }, maxWidth: 1120, alignItems: 'flex-start' },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage(product.pageId, product.name, `/product/${product.slug}`, children);
}

// ---------------------------------------------------------------------------
// About
// ---------------------------------------------------------------------------

function createAboutPage() {
  const prefix = 'shp_about_';
  const values = [
    {
      key: 'materials',
      title: 'Materials',
      body: 'Stoneware, organic cotton, linen, and paper. Simple materials that age well and feel good in the hand.',
    },
    {
      key: 'makers',
      title: 'Makers',
      body: 'We work directly with small studios and independent makers, paying fairly and ordering in quantities they can plan around.',
    },
    {
      key: 'packaging',
      title: 'Packaging',
      body: 'Every order leaves in recycled paper and compostable wrap. No plastic, no filler, nothing you have to throw away.',
    },
  ];
  const children = [
    siteHeader(`${prefix}header`, BRAND, NAV),
    section(
      `${prefix}intro`,
      [
        introColumn(
          `${prefix}intro_col`,
          'Made to be used every day',
          'Common Goods began with a simple question: what if the things we use every day were made with the same care we give to the things we save for best?',
          { maxWidth: 760 },
        ),
      ],
      { paddingY: 64, gap: 20, background: { token: 'background' }, maxWidth: 1120 },
    ),
    section(
      `${prefix}values`,
      [
        heading(`${prefix}values_heading`, 'How we choose what to make', { fontSize: 32, lineHeight: 1.15 }, 2),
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
    section(
      `${prefix}cta`,
      [
        stack(
          `${prefix}cta_inner`,
          [
            heading(`${prefix}cta_title`, 'Ready to find something useful?', { fontSize: 32, lineHeight: 1.15, textAlign: 'center' }, 2),
            paragraph(
              `${prefix}cta_text`,
              'Browse the full collection and see what is available this season.',
              { fontSize: 17, lineHeight: 1.6, textAlign: 'center' },
            ),
            primaryButton(`${prefix}cta_button`, 'Browse the shop', '/shop'),
          ],
          { alignItems: 'center', gap: 12, paddingX: 0, paddingY: 0 },
        ),
      ],
      { paddingY: 56, gap: 0, background: { token: 'background' }, maxWidth: 1120 },
    ),
    siteFooter(`${prefix}footer`, BRAND, FOOTER_NOTE, NAV),
  ];
  return templatePage('page_shop_about', 'About', '/about', children);
}

export function createShopTemplateProject(): SiteProject {
  return {
    schemaVersion: SITE_SCHEMA_VERSION,
    id: 'site_shop_template',
    name: BRAND,
    theme: createThemeFromPalette('mono'),
    pages: [
      createHomePage(),
      createShopPage(),
      ...PRODUCTS.map(createProductPage),
      createAboutPage(),
    ],
  };
}
