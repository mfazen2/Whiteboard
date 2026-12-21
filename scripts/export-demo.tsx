import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compileStandaloneHtml } from '@whiteboard/compiler';
import { createStarterProject, getHomePage, toPageDocument } from '@whiteboard/document';
import { renderSiteToHtml } from '@whiteboard/renderer';

/**
 * CLI proof: compile the neutral starter project's home page to one self-contained HTML file
 * using the same pure serializer and CSS compiler as the browser export button.
 */
const project = createStarterProject();
const doc = toPageDocument(project, getHomePage(project).id);
const markup = renderSiteToHtml(doc, 'publish');
const html = compileStandaloneHtml(doc, markup);
const outputPath = fileURLToPath(new URL('../examples/export-demo/index.html', import.meta.url));

mkdirSync(fileURLToPath(new URL('../examples/export-demo/', import.meta.url)), { recursive: true });
writeFileSync(outputPath, html, 'utf8');

console.log(`Exported ${doc.name}: ${Buffer.byteLength(html, 'utf8')} bytes`);
console.log(`  ${outputPath}`);
