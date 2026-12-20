import React, { useEffect, useRef, useState } from 'react';
import { Pipette } from 'lucide-react';
import {
  COLOR_TOKENS,
  COLOR_TOKEN_META,
  normalizeHexColor,
} from '@whiteboard/document';

export function Field({ label, hint, children, className = '' }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label ? (
        <div className="field-label-row">
          <span className="field-label">{label}</span>
          {hint ? <span className="field-hint">{hint}</span> : null}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function Section({ title, description, children }) {
  return (
    <section className="inspector-section">
      <div className="inspector-section-heading">
        <h3>{title}</h3>
        {description ? <p>{description}</p> : null}
      </div>
      <div className="inspector-section-body">{children}</div>
    </section>
  );
}

export function TextControl({ label, value, onChange, placeholder, multiline = false, rows = 3, hint, maxLength = 4000 }) {
  const shared = {
    className: `input${multiline ? ' textarea' : ''}`,
    value: value ?? '',
    placeholder,
    maxLength,
    spellCheck: false,
    'aria-label': label,
    onChange: (event) => onChange(event.target.value),
  };
  return (
    <Field label={label} hint={hint}>
      {multiline ? <textarea {...shared} rows={rows} /> : <input {...shared} type="text" />}
    </Field>
  );
}

function formatNumber(value) {
  if (value === undefined || value === null || value === '') return '';
  const numeric = Number(value);
  return Number.isFinite(numeric) ? String(numeric) : '';
}

export function NumberControl({ label, value, onCommit, min, max, step = 1, suffix, allowEmpty = false, hint }) {
  const inputRef = useRef(null);
  const [text, setText] = useState(() => formatNumber(value));

  useEffect(() => {
    if (typeof document !== 'undefined' && document.activeElement === inputRef.current) return;
    setText(formatNumber(value));
  }, [value]);

  function handleChange(raw) {
    setText(raw);
    if (raw.trim() === '') {
      if (allowEmpty) onCommit(undefined);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    if (min !== undefined && parsed < min) return;
    if (max !== undefined && parsed > max) return;
    onCommit(parsed);
  }

  function handleBlur() {
    const raw = text.trim();
    if (raw === '') {
      if (allowEmpty) {
        setText('');
        if (value !== undefined && value !== null) onCommit(undefined);
      } else {
        setText(formatNumber(value));
      }
      return;
    }
    let parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setText(formatNumber(value));
      return;
    }
    if (min !== undefined) parsed = Math.max(min, parsed);
    if (max !== undefined) parsed = Math.min(max, parsed);
    if (parsed !== value) onCommit(parsed);
    setText(formatNumber(parsed));
  }

  return (
    <Field label={label} hint={hint}>
      <div className="number-wrap">
        <input
          ref={inputRef}
          className="input number-input"
          type="number"
          inputMode="decimal"
          value={text}
          min={min}
          max={max}
          step={step}
          aria-label={label}
          onChange={(event) => handleChange(event.target.value)}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {suffix ? <span className="number-suffix">{suffix}</span> : null}
      </div>
    </Field>
  );
}

export function SelectControl({ label, value, onChange, options, hint }) {
  return (
    <Field label={label} hint={hint}>
      <select className="input select" value={value} aria-label={label} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function SegmentedControl({ label, value, onChange, options, hint }) {
  return (
    <Field label={label} hint={hint}>
      <div className="segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            className={`segmented-option${value === option.value ? ' is-active' : ''}`}
            aria-pressed={value === option.value}
            title={option.title}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </Field>
  );
}

export function ToggleControl({ label, hint, checked, onChange }) {
  return (
    <div className="toggle-row">
      <div className="toggle-copy">
        <span className="toggle-label">{label}</span>
        {hint ? <span className="toggle-hint">{hint}</span> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`switch${checked ? ' is-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="switch-thumb" />
      </button>
    </div>
  );
}

function toSixDigitHex(hex) {
  const safe = normalizeHexColor(hex) ?? '#000000';
  const raw = safe.slice(1);
  if (raw.length === 3 || raw.length === 4) {
    return `#${raw
      .slice(0, 3)
      .split('')
      .map((char) => char + char)
      .join('')}`;
  }
  return `#${raw.slice(0, 6)}`;
}

export function ColorControl({ label, value, theme, onChange, allowNone = false, hint }) {
  const activeToken = value && typeof value === 'object' && 'token' in value ? value.token : null;
  const rawLiteral = value && typeof value === 'object' && 'value' in value ? value.value : null;
  const activeLiteral = rawLiteral ? normalizeHexColor(rawLiteral) ?? null : null;
  const resolvedHex = activeToken ? theme.colors[activeToken] : activeLiteral;
  const customBase = activeLiteral ?? resolvedHex ?? theme.colors.text ?? '#000000';

  const hexInputRef = useRef(null);
  const [hexText, setHexText] = useState(resolvedHex ?? '');

  useEffect(() => {
    if (typeof document !== 'undefined' && document.activeElement === hexInputRef.current) return;
    setHexText(resolvedHex ?? '');
  }, [resolvedHex]);

  function handleHexChange(raw) {
    setHexText(raw);
    const normalized = normalizeHexColor(raw.startsWith('#') ? raw : `#${raw}`);
    if (normalized) onChange({ value: normalized });
  }

  function handleHexBlur() {
    setHexText(resolvedHex ?? '');
  }

  return (
    <div className="color-control">
      <div className="field-label-row">
        <span className="field-label">{label}</span>
        {hint ? <span className="field-hint">{hint}</span> : null}
      </div>
      <div className="color-swatches" role="group" aria-label={`${label} theme colors`}>
        {COLOR_TOKENS.map((token) => {
          const hex = theme.colors[token];
          const selected = activeToken === token;
          return (
            <button
              key={token}
              type="button"
              className={`color-swatch${selected ? ' is-selected' : ''}`}
              style={{ background: hex }}
              title={`${COLOR_TOKEN_META[token].label} · ${hex}`}
              aria-label={`${COLOR_TOKEN_META[token].label} ${hex}`}
              aria-pressed={selected}
              onClick={() => onChange({ token })}
            />
          );
        })}
        <label
          className={`color-swatch color-swatch-custom${activeLiteral || !value ? ' is-selected' : ''}`}
          style={{ background: customBase }}
          title="Pick a custom color"
        >
          <input
            type="color"
            value={toSixDigitHex(customBase)}
            aria-label={`${label} custom color picker`}
            onChange={(event) => onChange({ value: event.target.value })}
          />
          <Pipette size={11} strokeWidth={2.2} aria-hidden="true" />
        </label>
      </div>
      <div className="color-meta">
        <span className="color-current">
          {activeToken
            ? `Theme · ${COLOR_TOKEN_META[activeToken].label}`
            : activeLiteral
              ? 'Custom color'
              : 'Not set'}
        </span>
        <input
          ref={hexInputRef}
          className="input color-hex-input"
          type="text"
          value={hexText}
          placeholder="—"
          spellCheck={false}
          maxLength={7}
          aria-label={`${label} hex value`}
          onChange={(event) => handleHexChange(event.target.value)}
          onBlur={handleHexBlur}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {allowNone && value ? (
          <button type="button" className="text-button" onClick={() => onChange(undefined)}>
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
