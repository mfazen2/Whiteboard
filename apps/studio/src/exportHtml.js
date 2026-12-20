import { renderSiteToHtml } from '@whiteboard/renderer';
import { compileStandaloneHtml } from '@whiteboard/compiler';

/**
 * Build a self-contained HTML document for the current draft. The downloaded file contains
 * only plain HTML, generated CSS, and a tiny motion script: no editor or framework runtime.
 */
export async function buildExportHtml(doc) {
  const markup = renderSiteToHtml(doc, 'publish');
  return compileStandaloneHtml(doc, markup);
}

export function slugifyFilename(name) {
  const slug = String(name || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return slug || 'site';
}

export function downloadHtml(filename, html) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
