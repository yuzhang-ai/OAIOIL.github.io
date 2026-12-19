const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const classicPath = path.join(root, 'v1', 'index.html');
const classic = fs.readFileSync(classicPath, 'utf8');
const errors = [];
const sectionPattern = /<section id="portfolio"[\s\S]*?<\/section>/;
const portfolio = html.match(sectionPattern)?.[0] || '';
const archive = classic.match(sectionPattern)?.[0] || '';
const expected = portfolio
  .replace('Selected <em>works.</em>', 'SELECTED WORKS')
  .replaceAll('"assets/portfolio-', '"../assets/portfolio-');
const sync = process.argv.includes('--sync-portfolio');
const normalize = s => s.replace(/\r\n/g, '\n');

if (!archive || !portfolio) errors.push('Missing portfolio section');
const differs = normalize(archive) !== normalize(expected);
if (differs && !sync) errors.push('Portfolio drift in v1. Review and run node scripts/check-editorial.cjs --sync-portfolio');
const updated = sync && differs && archive ? classic.replace(sectionPattern, () => expected) : classic;

for (const [file, page] of [['index.html', html], ['v1/index.html', updated]]) {
  const dir = path.dirname(path.join(root, file));
  for (const match of page.matchAll(/(?:src|href)=["']([^"']+)["']/g)) {
    const ref = match[1].split(/[?#]/)[0];
    if (!ref || /^(?:https?:|mailto:|tel:|data:)/.test(ref)) continue;
    if (!fs.existsSync(path.resolve(dir, ref))) errors.push(file + ' missing local reference: ' + ref);
  }
  const ids = [...page.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
  for (const id of new Set(ids)) if (ids.filter(v => v === id).length > 1) errors.push(file + ' duplicate id: ' + id);
  for (const match of page.matchAll(/aria-(?:controls|labelledby)=["']([^"']+)["']/g)) {
    for (const id of match[1].split(/\s+/)) if (!ids.includes(id)) errors.push(file + ' missing element: ' + id);
  }
  const sections = [...page.matchAll(/<section\b[^>]*\bid=["']([^"']+)["']/g)].map(m => m[1]);
  if (sections.indexOf('portfolio') !== sections.indexOf('about') + 1) errors.push(file + ' portfolio must follow About');
  if (!page.includes('href="#portfolio"') || !page.includes('js/editorial-portfolio.js')) errors.push(file + ' missing portfolio entry');
}

for (const name of [...fs.readdirSync(path.join(root, 'js')).filter(n => n.endsWith('.js')).map(n => 'js/' + n), 'v1/script.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, name)], { encoding:'utf8' });
  if (result.status !== 0) errors.push(name + ': ' + result.stderr);
}
const tools = html.match(/<section id="tools"[\s\S]*?<\/section>/)?.[0] || '';
const toolCount = (tools.match(/class="tool-card\b/g) || []).length;
if (toolCount !== 8) errors.push('Expected eight collaborators, found ' + toolCount);

const projectIds = attr => [...portfolio.matchAll(new RegExp('data-portfolio-' + attr + '="([^"]+)"', 'g'))].map(m => m[1]);
const selectors = projectIds('select');
if (selectors.length < 5 || new Set(selectors).size !== selectors.length) errors.push('Missing or duplicate portfolio selectors');
for (const attr of ['page', 'note']) {
  if (projectIds(attr).join(',') !== selectors.join(',')) errors.push('Out-of-order or missing portfolio ' + attr);
}
for (const [index, id] of selectors.entries()) {
  const button = portfolio.match(new RegExp('<button [^>]*data-portfolio-select="' + id + '"[^>]*>'))?.[0] || '';
  if (!button.includes('aria-expanded="' + (index === 0) + '"') || !button.includes('aria-controls="portfolio-' + id + '"')) {
    errors.push('Invalid disclosure: ' + id);
  }
}
const repos = [...portfolio.matchAll(/href="https:\/\/github\.com\/yuzhang-ai\/([^"/?#]+)"/g)].map(m => m[1]);
for (const name of ['Style-Notion', 'blackhole-explorer', 'melovista', 'ai-daily', 'web-animation-skill',
  'codex-ui-designer-kit', 'rea-video-max', 'ai-video-transcriber', 'harness']) {
  if (repos.filter(repo => repo === name).length !== 1) errors.push('Missing or repeated project link: ' + name);
}
if (sync && differs && !errors.length) fs.writeFileSync(classicPath, updated, 'utf8');
console.log(JSON.stringify({ level:'static only', editions:2, toolCount, selectors, repos, errors }, null, 2));
process.exitCode = errors.length ? 1 : 0;
