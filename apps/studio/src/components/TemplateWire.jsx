import React from 'react';

function TemplateWire({ id }) {
  if (id === 'blank') {
    return (
      <div className="wire wire-blank" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-blank-box" />
      </div>
    );
  }
  if (id === 'blog') {
    return (
      <div className="wire wire-blog" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-col wire-hero-copy">
          <span className="wire-kicker" />
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-line wire-line-short" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-hero-photo" />
        <span className="wire-card wire-card-a" />
        <span className="wire-card wire-card-b" />
        <span className="wire-card wire-card-c" />
      </div>
    );
  }
  if (id === 'shop') {
    return (
      <div className="wire wire-shop" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-col wire-hero-copy">
          <span className="wire-kicker" />
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-hero-photo" />
        <span className="wire-product wire-product-a" />
        <span className="wire-product wire-product-b" />
        <span className="wire-product wire-product-c" />
      </div>
    );
  }
  if (id === 'portfolio') {
    return (
      <div className="wire wire-portfolio" aria-hidden="true">
        <span className="wire-bar" />
        <span className="wire-canvas-plate" />
        <span className="wire-col wire-canvas-copy">
          <span className="wire-title" />
          <span className="wire-title wire-title-short" />
          <span className="wire-line" />
          <span className="wire-button" />
        </span>
        <span className="wire-photo wire-portrait-a" />
        <span className="wire-photo wire-square-b" />
        <span className="wire-photo wire-landscape-c" />
        <span className="wire-thumb wire-thumb-a" />
        <span className="wire-thumb wire-thumb-b" />
        <span className="wire-thumb wire-thumb-c" />
      </div>
    );
  }
  return (
    <div className="wire wire-neutral" aria-hidden="true">
      <span className="wire-bar" />
      <span className="wire-title wire-title-wide" />
      <span className="wire-line" />
      <span className="wire-line wire-line-short" />
      <span className="wire-button" />
      <span className="wire-canvas-plate wire-neutral-plate" />
      <span className="wire-chip wire-neutral-chip-a" />
      <span className="wire-chip wire-neutral-chip-b" />
      <span className="wire-chip wire-neutral-chip-c" />
      <span className="wire-feature wire-feature-a" />
      <span className="wire-feature wire-feature-b" />
      <span className="wire-feature wire-feature-c" />
    </div>
  );
}

export default TemplateWire;
