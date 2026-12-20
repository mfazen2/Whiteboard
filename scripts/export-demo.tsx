import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compileStandaloneHtml } from '@whiteboard/compiler';
import { createStarterDocument } from '@whiteboard/document';
import { renderSiteToHtml } from '@whiteboard/renderer';

/**
 * Phase 0 CLI proof: compile the neutral starter to one self-contained HTML file using the
 * same pure serializer and CSS compiler as the browser export button.
 */
const doc = createStarterDocument();
const markup = renderSiteToHtml(doc, 'publish');
const html = compileStandaloneHtml(doc, markup);
const outputPath = fileURLToPath(new URL('../examples/export-demo/index.html', import.meta.url));

mkdirSync(fileURLToPath(new URL('../examples/export-demo/', import.meta.url)), { recursive: true });
writeFileSync(outputPath, html, 'utf8');

console.log(`Exported ${doc.name}: ${Buffer.byteLength(html, 'utf8')} bytes`);
console.log(`  ${outputPath}`);
