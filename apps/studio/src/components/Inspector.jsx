import React, { useEffect, useState } from 'react';
import { Info, Play } from 'lucide-react';
import {
  COLOR_TOKENS,
  COLOR_TOKEN_META,
  COMPONENT_DEFS,
  FONT_KEYS,
  FONT_PAIRINGS,
  FONT_STACKS,
  PALETTES,
  contrastRatio,
  createThemeFromPalette,
  getNodeLabel,
  getNodeTypeLabel,
  getPageDisplayName,
} from '@whiteboard/document';
import { NodeIcon } from './icons.jsx';
import {
  ColorControl,
  Field,
  NumberControl,
  Section,
  SegmentedControl,
  SelectControl,
  TextControl,
  ToggleControl,
} from './controls.jsx';

const CONTENT_TYPES = new Set(['heading', 'text', 'button', 'image', 'canvas', 'row']);

const COLUMN_ALIGN_OPTIONS = [
  { value: 'flex-start', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'Right' },
  { value: 'stretch', label: 'Stretch' },
];

const CROSS_ALIGN_OPTIONS = [
  { value: 'flex-start', label: 'Top' },
  { value: 'center', label: 'Middle' },
  { value: 'flex-end', label: 'Bottom' },
  { value: 'stretch', label: 'Stretch' },
];

const JUSTIFY_OPTIONS = [
  { value: 'flex-start', label: 'Start' },
  { value: 'center', label: 'Center' },
  { value: 'flex-end', label: 'End' },
  { value: 'space-between', label: 'Between' },
];

const TEXT_ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

const SHADOW_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'sm', label: 'Soft' },
  { value: 'md', label: 'Medium' },
  { value: 'lg', label: 'Deep' },
];

const WEIGHT_OPTIONS = [
  { value: 400, label: 'Regular · 400' },
  { value: 500, label: 'Medium · 500' },
  { value: 600, label: 'Semibold · 600' },
  { value: 700, label: 'Bold · 700' },
  { value: 800, label: 'Extra bold · 800' },
];

const MOTION_PRESETS = [
  { value: 'fade', label: 'Fade' },
  { value: 'rise', label: 'Rise' },
  { value: 'slide-left', label: 'Slide from left' },
  { value: 'slide-right', label: 'Slide from right' },
  { value: 'zoom', label: 'Zoom' },
];

const EASING_OPTIONS = [
  { value: 'ease-out', label: 'Ease out' },
  { value: 'ease-in-out', label: 'Ease in-out' },
  { value: 'linear', label: 'Linear' },
];

const STACK_AT_OPTIONS = [
  { value: 'mobile', label: 'At mobile · below 768px' },
  { value: 'tablet', label: 'At tablet · below 1024px' },
  { value: 'never', label: 'Never · keep positions' },
];

const ASPECT_OPTIONS = [
  { value: '16/9', label: '16:9 · Wide' },
  { value: '4/3', label: '4:3 · Classic' },
  { value: '1/1', label: '1:1 · Square' },
  { value: '3/4', label: '3:4 · Portrait' },
];

const DEFAULT_ENTRANCE = {
  preset: 'rise',
  trigger: 'load',
  duration: 600,
  delay: 0,
  easing: 'ease-out',
  distance: 24,
};

function hasContent(node) {
  return Boolean(node && CONTENT_TYPES.has(node.type));
}

function palettesMatch(theme, palette) {
  return Object.keys(palette.colors).every((token) => theme.colors[token]?.toLowerCase() === palette.colors[token]?.toLowerCase());
}

export default function Inspector({
  doc,
  pages = [],
  node,
  theme,
  isPreview,
  onChangeProps,
  onChangeStyle,
  onChangeTheme,
  onChangeMotion,
  onPreviewMotion,
}) {
  const [tab, setTab] = useState(node && hasContent(node) ? 'content' : 'style');

  useEffect(() => {
    if (!node) return;
    setTab(hasContent(node) ? 'content' : 'style');
    // Reset to the most useful tab when a different element is selected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node?.id]);

  if (!node) {
    return <ThemePanel theme={theme} isPreview={isPreview} onChangeTheme={onChangeTheme} />;
  }

  const style = node.style ?? {};
  const props = node.props ?? {};
  const availableTabs = hasContent(node) ? ['content', 'style', 'motion'] : ['style', 'motion'];
  const activeTab = availableTabs.includes(tab) ? tab : availableTabs[0];
  const typeLabel = getNodeTypeLabel(node.type);
  const label = getNodeLabel(node);
  const def = COMPONENT_DEFS[node.type];

  function setProp(key, value, field = key) {
    onChangeProps(node.id, { [key]: value }, field);
  }

  function styleNumber(key, labelText, options = {}) {
    const { fallback, ...rest } = options;
    const raw = style[key];
    const value = raw === undefined && fallback !== undefined ? fallback : raw;
    return (
      <NumberControl
        key={key}
        label={labelText}
        value={value}
        onCommit={(next) => onChangeStyle(node.id, { [key]: next }, key)}
        {...rest}
      />
    );
  }

  function styleColor(key, labelText, options = {}) {
    const raw = style[key];
    const value = raw === undefined && options.fallback ? options.fallback : raw;
    return (
      <ColorControl
        key={key}
        label={labelText}
        value={value}
        theme={theme}
        allowNone={options.allowNone}
        onChange={(next) => onChangeStyle(node.id, { [key]: next }, key)}
      />
    );
  }

  function styleSelect(key, labelText, options, fallback, hint) {
    const raw = style[key];
    const value = raw === undefined ? fallback : raw;
    const numeric = typeof options[0]?.value === 'number';
    return (
      <SelectControl
        key={key}
        label={labelText}
        value={value}
        options={options}
        hint={hint}
        onChange={(next) => onChangeStyle(node.id, { [key]: numeric ? Number(next) : next }, key)}
      />
    );
  }

  function styleSegmented(key, labelText, options, fallback) {
    const raw = style[key];
    const value = raw === undefined ? fallback : raw;
    return (
      <SegmentedControl
        key={key}
        label={labelText}
        value={value}
        options={options}
        onChange={(next) => onChangeStyle(node.id, { [key]: next }, key)}
      />
    );
  }

  function borderControls() {
    const width = style.borderWidth ?? 0;
    return (
      <>
        {styleNumber('borderWidth', 'Border width', { min: 0, max: 40, step: 1, suffix: 'px', fallback: 0 })}
        {width > 0 ? styleColor('borderColor', 'Border color', { fallback: { token: 'border' } }) : null}
      </>
    );
  }

  function containerSpacing() {
    return (
      <div className="field-grid two">
        {styleNumber('paddingX', 'Padding X', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 0 })}
        {styleNumber('paddingY', 'Padding Y', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 0 })}
      </div>
    );
  }

  function containerAppearance() {
    return (
      <>
        {styleColor('background', 'Background', { allowNone: true })}
        {styleNumber('radius', 'Corner radius', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 0 })}
        {borderControls()}
        {styleSelect('shadow', 'Shadow', SHADOW_OPTIONS, 'none')}
      </>
    );
  }

  function renderContent() {
    switch (node.type) {
      case 'canvas':
        return (
          <>
            <Section title="Design space" description="Elements scale with the canvas inside this coordinate space.">
              <div className="field-grid two">
                <NumberControl
                  label="Design width"
                  value={props.designWidth ?? 1120}
                  min={240}
                  max={2400}
                  step={10}
                  suffix="px"
                  onCommit={(value) => setProp('designWidth', value, 'designWidth')}
                />
                <NumberControl
                  label="Design height"
                  value={props.designHeight ?? 560}
                  min={120}
                  max={2400}
                  step={10}
                  suffix="px"
                  onCommit={(value) => setProp('designHeight', value, 'designHeight')}
                />
              </div>
              <SelectControl
                label="Stack on smaller screens"
                value={props.stackAt ?? 'mobile'}
                options={STACK_AT_OPTIONS}
                onChange={(value) => setProp('stackAt', value, 'stackAt')}
              />
              <p className="helper-text">
                When stacked, elements flow in the order shown in Layers and use the padding and gap from the Style tab.
                Stacking never changes saved positions.
              </p>
            </Section>
            <Section title="Layer order" description="Reading order and visual order both follow the Layers panel. Move a layer up or down to change which free element sits on top." />
          </>
        );
      case 'row':
        return (
          <Section title="Row behavior">
            <ToggleControl
              label="Wrap items"
              hint="Let items move onto a new line when space runs out."
              checked={props.wrap !== false}
              onChange={(checked) => setProp('wrap', checked, 'wrap')}
            />
          </Section>
        );
      case 'heading':
        return (
          <Section title="Heading">
            <TextControl
              label="Text"
              multiline
              rows={3}
              value={props.text ?? ''}
              onChange={(value) => setProp('text', value, 'text')}
            />
            <SelectControl
              label="Heading level"
              value={String(props.level ?? 2)}
              options={[
                { value: '1', label: 'Heading 1' },
                { value: '2', label: 'Heading 2' },
                { value: '3', label: 'Heading 3' },
                { value: '4', label: 'Heading 4' },
              ]}
              onChange={(value) => setProp('level', Number(value), 'level')}
            />
            <p className="helper-text">Heading level sets the HTML tag for search engines and screen readers. Font size is set in Style.</p>
          </Section>
        );
      case 'text':
        return (
          <Section title="Text">
            <TextControl
              label="Paragraph"
              multiline
              rows={6}
              value={props.text ?? ''}
              onChange={(value) => setProp('text', value, 'text')}
            />
          </Section>
        );
      case 'button': {
        const currentHref = typeof props.href === 'string' ? props.href : '';
        const linkedPagePath = pages.some((page) => page.path === currentHref) ? currentHref : '';
        return (
          <Section title="Button">
            <TextControl
              label="Label"
              value={props.label ?? ''}
              onChange={(value) => setProp('label', value, 'label')}
            />
            <SelectControl
              label="Link to a page"
              value={linkedPagePath}
              options={[
                { value: '', label: 'Choose a page (optional)' },
                ...pages.map((page) => ({
                  value: page.path,
                  label: `${getPageDisplayName(page)} · ${page.path}`,
                })),
              ]}
              onChange={(value) => {
                const page = pages.find((candidate) => candidate.path === value);
                if (page) setProp('href', page.path, 'href');
              }}
            />
            <TextControl
              label="Or enter a custom link"
              value={currentHref}
              placeholder="https://example.com or #"
              onChange={(value) => setProp('href', value, 'href')}
            />
            <p className="helper-text">
              Links can use https://, http://, mailto:, tel:, a #anchor, or a path starting with /. Page links follow
              that page when its path changes.
            </p>
          </Section>
        );
      }
      case 'image': {
        const aspect = ASPECT_OPTIONS.some((option) => option.value === props.aspect) ? props.aspect : '4/3';
        return (
          <Section title="Image">
            <TextControl
              label="Image URL"
              value={props.src ?? ''}
              placeholder="https://… or /path"
              onChange={(value) => setProp('src', value, 'src')}
            />
            <p className="helper-text">Leave empty to use the neutral placeholder. Only http(s), root-relative, and image data URLs are loaded.</p>
            <SelectControl
              label="Aspect ratio"
              value={aspect}
              options={ASPECT_OPTIONS}
              onChange={(value) => setProp('aspect', value, 'aspect')}
            />
            <TextControl
              label="Alt text"
              value={props.alt ?? ''}
              placeholder="Describe the image"
              onChange={(value) => setProp('alt', value, 'alt')}
            />
            <p className="helper-text">Alt text is read aloud by screen readers when an image cannot be seen.</p>
          </Section>
        );
      }
      default:
        return null;
    }
  }

  function renderStyle() {
    switch (node.type) {
      case 'section':
        return (
          <>
            <Section title="Layout">
              {styleSegmented('alignItems', 'Align content', COLUMN_ALIGN_OPTIONS, 'flex-start')}
              <div className="field-grid two">
                {styleNumber('gap', 'Gap', { min: 0, max: 240, step: 2, suffix: 'px', fallback: 20 })}
                {styleNumber('maxWidth', 'Max width', { min: 80, max: 4000, step: 10, suffix: 'px', fallback: 1120 })}
              </div>
            </Section>
            <Section title="Spacing">
              <div className="field-grid two">
                {styleNumber('paddingX', 'Padding X', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 24 })}
                {styleNumber('paddingY', 'Padding Y', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 64 })}
              </div>
            </Section>
            <Section title="Appearance">{containerAppearance()}</Section>
          </>
        );
      case 'canvas':
        return (
          <>
            <Section title="When stacked" description="Spacing used once the canvas switches to a single-column flow.">
              <div className="field-grid two">
                {styleNumber('paddingX', 'Padding X', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 24 })}
                {styleNumber('paddingY', 'Padding Y', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 32 })}
              </div>
              {styleNumber('gap', 'Gap', { min: 0, max: 240, step: 2, suffix: 'px', fallback: 20 })}
            </Section>
            <Section title="Appearance">{containerAppearance()}</Section>
          </>
        );
      case 'stack':
        return (
          <>
            <Section title="Layout">
              {styleSegmented('alignItems', 'Align items', COLUMN_ALIGN_OPTIONS, 'flex-start')}
              {styleSegmented('justifyContent', 'Justify content', JUSTIFY_OPTIONS, 'flex-start')}
              <div className="field-grid two">
                {styleNumber('gap', 'Gap', { min: 0, max: 240, step: 2, suffix: 'px', fallback: 12 })}
                {styleNumber('maxWidth', 'Max width', { min: 80, max: 4000, step: 10, suffix: 'px', allowEmpty: true, hint: 'Optional' })}
              </div>
            </Section>
            <Section title="Spacing">{containerSpacing()}</Section>
            <Section title="Appearance">{containerAppearance()}</Section>
          </>
        );
      case 'row':
        return (
          <>
            <Section title="Layout">
              {styleSegmented('alignItems', 'Align items', CROSS_ALIGN_OPTIONS, 'center')}
              {styleSegmented('justifyContent', 'Justify content', JUSTIFY_OPTIONS, 'flex-start')}
              <div className="field-grid two">
                {styleNumber('gap', 'Gap', { min: 0, max: 240, step: 2, suffix: 'px', fallback: 16 })}
                {styleNumber('maxWidth', 'Max width', { min: 80, max: 4000, step: 10, suffix: 'px', allowEmpty: true, hint: 'Optional' })}
              </div>
            </Section>
            <Section title="Spacing">{containerSpacing()}</Section>
            <Section title="Appearance">{containerAppearance()}</Section>
          </>
        );
      case 'grid':
        return (
          <>
            <Section title="Layout">
              <div className="field-grid two">
                {styleNumber('columns', 'Columns', { min: 1, max: 6, step: 1, fallback: 2 })}
                {styleNumber('gap', 'Gap', { min: 0, max: 240, step: 2, suffix: 'px', fallback: 20 })}
              </div>
              {styleSegmented('alignItems', 'Align items', CROSS_ALIGN_OPTIONS, 'stretch')}
              {styleNumber('maxWidth', 'Max width', { min: 80, max: 4000, step: 10, suffix: 'px', allowEmpty: true, hint: 'Optional' })}
            </Section>
            <Section title="Spacing">{containerSpacing()}</Section>
            <Section title="Appearance">{containerAppearance()}</Section>
          </>
        );
      case 'heading':
      case 'text':
        return (
          <>
            <Section title="Typography">
              {styleColor('color', 'Text color', { fallback: { token: 'text' } })}
              <div className="field-grid two">
                {styleNumber('fontSize', 'Font size', { min: 8, max: 240, step: 1, suffix: 'px', fallback: node.type === 'heading' ? 44 : 17 })}
                {styleSelect('fontWeight', 'Weight', WEIGHT_OPTIONS, node.type === 'heading' ? 700 : 400)}
              </div>
              {styleNumber('lineHeight', 'Line height', { min: 0.8, max: 3, step: 0.05, fallback: node.type === 'heading' ? 1.12 : 1.6 })}
            </Section>
            <Section title="Alignment">
              {styleSegmented('textAlign', 'Text alignment', TEXT_ALIGN_OPTIONS, 'left')}
            </Section>
          </>
        );
      case 'button':
        return (
          <>
            <Section title="Colors">
              {styleColor('background', 'Background', { allowNone: true })}
              {styleColor('color', 'Label color', { fallback: { token: 'primaryContrast' } })}
            </Section>
            <Section title="Typography">
              <div className="field-grid two">
                {styleNumber('fontSize', 'Font size', { min: 8, max: 80, step: 1, suffix: 'px', fallback: 15 })}
                {styleSelect('fontWeight', 'Weight', WEIGHT_OPTIONS, 600)}
              </div>
            </Section>
            <Section title="Spacing and shape">
              <div className="field-grid two">
                {styleNumber('paddingX', 'Padding X', { min: 0, max: 200, step: 2, suffix: 'px', fallback: 20 })}
                {styleNumber('paddingY', 'Padding Y', { min: 0, max: 200, step: 2, suffix: 'px', fallback: 12 })}
              </div>
              {styleNumber('radius', 'Corner radius', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 10 })}
            </Section>
            <Section title="Border and shadow">
              {borderControls()}
              {styleSelect('shadow', 'Shadow', SHADOW_OPTIONS, 'none')}
            </Section>
          </>
        );
      case 'image':
        return (
          <Section title="Size and shape">
            {styleNumber('imageWidth', 'Width in flow', { min: 48, max: 4000, step: 10, suffix: 'px', fallback: 520, hint: 'Canvas elements resize directly' })}
            {styleNumber('radius', 'Corner radius', { min: 0, max: 400, step: 2, suffix: 'px', fallback: 16 })}
            {styleSelect('shadow', 'Shadow', SHADOW_OPTIONS, 'none')}
          </Section>
        );
      default:
        return null;
    }
  }

  return (
    <div className="inspector">
      <div className="inspector-head">
        <div className="inspector-title">
          <span className="inspector-title-icon">
            <NodeIcon type={node.type} size={16} />
          </span>
          <div className="inspector-title-copy">
            <h2>{typeLabel}</h2>
            <p title={label}>{def?.description ?? ''}</p>
          </div>
        </div>
        <div className="inspector-tabs" role="tablist" aria-label="Inspector sections">
          {availableTabs.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={activeTab === item}
              className={`inspector-tab${activeTab === item ? ' is-active' : ''}`}
              onClick={() => setTab(item)}
            >
              {item === 'content' ? 'Content' : item === 'style' ? 'Style' : 'Motion'}
            </button>
          ))}
        </div>
      </div>

      <div className="inspector-scroll">
        {activeTab === 'motion' ? (
          <MotionTab node={node} isPreview={isPreview} onChangeMotion={onChangeMotion} onPreviewMotion={onPreviewMotion} />
        ) : (
          <fieldset className="inspector-fieldset" disabled={isPreview}>
            {activeTab === 'content' ? renderContent() : renderStyle()}
          </fieldset>
        )}
      </div>
    </div>
  );
}

function ThemePanel({ theme, isPreview, onChangeTheme }) {
  const selectedPalette = PALETTES.find((palette) => palettesMatch(theme, palette))?.id ?? null;
  const selectedPairing = FONT_PAIRINGS.find(
    (pairing) => pairing.heading === theme.fonts.heading && pairing.body === theme.fonts.body,
  )?.id;

  const lowContrast =
    (contrastRatio(theme.colors.text, theme.colors.background) ?? 21) < 4.5 ||
    (contrastRatio(theme.colors.mutedText, theme.colors.background) ?? 21) < 4.5 ||
    (contrastRatio(theme.colors.primaryContrast, theme.colors.primary) ?? 21) < 3 ||
    (contrastRatio(theme.colors.accentContrast, theme.colors.accent) ?? 21) < 3;

  function choosePalette(paletteId) {
    if (paletteId === selectedPalette) return;
    onChangeTheme(createThemeFromPalette(paletteId, theme.fonts), `palette:${paletteId}`);
  }

  function choosePairing(pairing) {
    if (pairing.heading === theme.fonts.heading && pairing.body === theme.fonts.body) return;
    onChangeTheme({ ...theme, fonts: { heading: pairing.heading, body: pairing.body } }, `fonts:${pairing.id}`);
  }

  function chooseFont(key, value) {
    if (theme.fonts[key] === value) return;
    onChangeTheme({ ...theme, fonts: { ...theme.fonts, [key]: value } }, `font:${key}`);
  }

  function chooseColor(token, value) {
    if (theme.colors[token]?.toLowerCase() === value.toLowerCase()) return;
    onChangeTheme({ ...theme, colors: { ...theme.colors, [token]: value } }, `color:${token}`);
  }

  return (
    <div className="inspector">
      <div className="inspector-head">
        <div className="inspector-title">
          <span className="inspector-title-icon">
            <NodeIcon type="section" size={16} />
          </span>
          <div className="inspector-title-copy">
            <h2>Site theme</h2>
            <p>Global colors and fonts. Select an element to restyle it on its own.</p>
          </div>
        </div>
      </div>

      <div className="inspector-scroll">
        <fieldset className="inspector-fieldset" disabled={isPreview}>
          <Section title="Palette" description="Changes every color that follows a theme swatch.">
            <div className="palette-grid">
              {PALETTES.map((palette) => {
                const selected = selectedPalette === palette.id;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    className={`palette-card${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => choosePalette(palette.id)}
                  >
                    <span className="palette-strip" aria-hidden="true">
                      {['background', 'surface', 'text', 'primary', 'accent'].map((token) => (
                        <span key={token} style={{ background: palette.colors[token] }} />
                      ))}
                    </span>
                    <span className="palette-name">{palette.name}</span>
                    <span className="palette-description">{palette.description}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Typography">
            <div className="font-pairing-grid" role="group" aria-label="Font pairings">
              {FONT_PAIRINGS.map((pairing) => {
                const selected = selectedPairing === pairing.id;
                return (
                  <button
                    key={pairing.id}
                    type="button"
                    className={`font-pairing${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => choosePairing(pairing)}
                  >
                    <span className="font-pairing-sample" style={{ fontFamily: FONT_STACKS[pairing.heading].stack }}>
                      Aa
                    </span>
                    <span className="font-pairing-name">{pairing.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="field-grid two">
              <SelectControl
                label="Heading font"
                value={theme.fonts.heading}
                options={FONT_KEYS.map((key) => ({ value: key, label: FONT_STACKS[key].label }))}
                onChange={(value) => chooseFont('heading', value)}
              />
              <SelectControl
                label="Body font"
                value={theme.fonts.body}
                options={FONT_KEYS.map((key) => ({ value: key, label: FONT_STACKS[key].label }))}
                onChange={(value) => chooseFont('body', value)}
              />
            </div>
          </Section>

          <Section title="Colors" description="Fine-tune any role in the active palette.">
            <div className="theme-color-list">
              {COLOR_TOKENS.map((token) => {
                const hex = theme.colors[token];
                const meta = COLOR_TOKEN_META[token];
                return (
                  <div className="theme-color-row" key={token}>
                    <div className="theme-color-copy">
                      <span className="theme-color-name">{meta.label}</span>
                      <span className="theme-color-desc">{meta.description}</span>
                    </div>
                    <div className="theme-color-control">
                      <span className="theme-color-hex">{hex}</span>
                      <label className="theme-color-input" style={{ background: hex }} title={`Change ${token} color`}>
                        <input
                          type="color"
                          value={hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex}
                          aria-label={`${token} color`}
                          onChange={(event) => chooseColor(token, event.target.value)}
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
            {lowContrast ? (
              <div className="contrast-warning" role="status">
                <Info size={14} aria-hidden="true" />
                <span>Some text and background pairs have low contrast. Check Text, Muted text, and button colors.</span>
              </div>
            ) : null}
          </Section>
        </fieldset>
      </div>
    </div>
  );
}

function MotionTab({ node, isPreview, onChangeMotion, onPreviewMotion }) {
  const motion = node.motion ?? {};
  const entrance = motion.entrance;
  const hover = motion.hover ?? 'none';

  function commit(nextMotion, fieldKey) {
    onChangeMotion(node.id, nextMotion, fieldKey);
  }

  function setEntrance(patch, fieldKey) {
    const base = entrance ?? DEFAULT_ENTRANCE;
    commit({ ...motion, entrance: { ...base, ...patch } }, fieldKey);
  }

  function toggleEntrance(enabled) {
    if (enabled) {
      commit({ ...motion, entrance: { ...DEFAULT_ENTRANCE } }, 'entrance-toggle');
    } else {
      commit({ ...motion, entrance: undefined }, 'entrance-toggle');
    }
  }

  function setHover(value) {
    commit({ ...motion, hover: value === 'none' ? undefined : value }, 'hover');
  }

  return (
    <>
      <fieldset className="inspector-fieldset" disabled={isPreview}>
        <Section title="Entrance" description="Plays once when the page loads or when the element scrolls into view.">
          <ToggleControl
            label="Entrance animation"
            hint="Off means the element is always visible."
            checked={Boolean(entrance)}
            onChange={toggleEntrance}
          />
          {entrance ? (
            <>
              <Field label="Preset">
                <div className="motion-preset-grid" role="group" aria-label="Entrance preset">
                  {MOTION_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      className={`motion-preset${entrance.preset === preset.value ? ' is-selected' : ''}`}
                      aria-pressed={entrance.preset === preset.value}
                      onClick={() => setEntrance({ preset: preset.value }, 'preset')}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </Field>
              <SelectControl
                label="Trigger"
                value={entrance.trigger === 'scroll' ? 'scroll' : 'load'}
                options={[
                  { value: 'load', label: 'On page load' },
                  { value: 'scroll', label: 'When scrolled into view' },
                ]}
                onChange={(value) => setEntrance({ trigger: value }, 'trigger')}
              />
              <div className="field-grid two">
                <NumberControl
                  label="Duration"
                  value={entrance.duration}
                  min={100}
                  max={5000}
                  step={50}
                  suffix="ms"
                  onCommit={(value) => setEntrance({ duration: value }, 'duration')}
                />
                <NumberControl
                  label="Delay"
                  value={entrance.delay}
                  min={0}
                  max={5000}
                  step={50}
                  suffix="ms"
                  onCommit={(value) => setEntrance({ delay: value }, 'delay')}
                />
              </div>
              <SelectControl
                label="Easing"
                value={entrance.easing ?? 'ease-out'}
                options={EASING_OPTIONS}
                onChange={(value) => setEntrance({ easing: value }, 'easing')}
              />
              {entrance.preset === 'rise' || entrance.preset === 'slide-left' || entrance.preset === 'slide-right' ? (
                <NumberControl
                  label="Travel distance"
                  value={entrance.distance ?? 24}
                  min={0}
                  max={400}
                  step={2}
                  suffix="px"
                  onCommit={(value) => setEntrance({ distance: value }, 'distance')}
                />
              ) : null}
            </>
          ) : null}
        </Section>

        <Section title="Hover" description="A subtle response when someone points at this element.">
          <SelectControl
            label="Hover effect"
            value={hover}
            options={[
              { value: 'none', label: 'None' },
              { value: 'lift', label: 'Lift' },
              { value: 'zoom', label: 'Zoom' },
            ]}
            onChange={setHover}
          />
        </Section>
      </fieldset>

      <div className="motion-callout">
        <p>
          {isPreview
            ? 'Preview mode is showing animations. Scroll inside the page to trigger scroll effects.'
            : 'Animations play in Preview mode. Your system reduced-motion setting is respected.'}
        </p>
        <button type="button" className="button button-secondary" onClick={onPreviewMotion}>
          <Play size={14} aria-hidden="true" />
          {isPreview ? 'Replay animations' : 'Preview animations'}
        </button>
      </div>
    </>
  );
}
