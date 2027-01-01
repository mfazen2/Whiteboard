import { compileDocumentCss } from '@whiteboard/compiler';
import { getHomePage, toPageDocument } from '@whiteboard/document';
import { renderSiteToHtml } from '@whiteboard/renderer';

/**
 * Build a script-free static HTML preview of a project's home page for profile thumbnails.
 * The thumbnail iframe is sandboxed without scripts, so entrance animations stay at their
 * natural visible state and the mini page loads as quickly as any static image.
 */
export function buildSitePreviewHtml(project) {
  const home = getHomePage(project);
  const page = toPageDocument(project, home.id);
  const css = compileDocumentCss(page);
  const markup = renderSiteToHtml(page, 'publish');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body>${markup}</body></html>`;
}
