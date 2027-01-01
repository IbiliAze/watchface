/**
 * Checks what the exporter writes against Google's own Watch Face Format schema, each file
 * against the version it says it is in, 1 or 2: every template, every kind of layer
 * and the live data, as dumped by packages/wff's tests.
 *
 *   pnpm validate-wff               the exporter's own output
 *   pnpm validate-wff a.xml b.xml   these files, such as an export's watchface.xml
 *
 * The first run fetches the schema from GitHub at the commit below and keeps it under node_modules/.cache. The schema is
 * XSD 1.1 and libxml2 reads 1.0, so `adapt` loosens the few parts it cannot read: this checks names, attributes,
 * nesting and value types, but not how often an element may appear. Google's validator checks everything, and needs Java:
 * https://github.com/google/watchface
 */
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateXML } from 'xmllint-wasm';

const REPO = 'https://github.com/google/watchface';
const COMMIT = '1cd0154fe8aaf2304506b0d10875c703b8df04cc';
const SCHEMA = 'third_party/wff/specification/documents';
const VERSIONS = ['1', '2'];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(root, 'node_modules/.cache', `wff-${COMMIT.slice(0, 12)}-v${VERSIONS.join('')}`);

/** Only the schemas of the versions we export, at one commit. It is moved into place when complete, so a stopped run leaves nothing half done. */
function fetchSchema() {
  if (existsSync(cache)) return;
  console.log(`Fetching the schema from ${REPO}`);
  const tmp = `${cache}.${process.pid}`;
  const git = (...args) => execFileSync('git', ['-C', tmp, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
  execFileSync('git', ['init', '--quiet', tmp]);
  try {
    git('sparse-checkout', 'set', '--no-cone', ...VERSIONS.map((v) => `/${SCHEMA}/${v}/`));
    git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', REPO, COMMIT);
    git('-c', 'advice.detachedHead=false', 'checkout', '--quiet', 'FETCH_HEAD');
    renameSync(tmp, cache);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** What libxml2 cannot read in Google's files, made readable. */
function adapt(name, xsd) {
  let s = xsd.replace(/<xs:all\b[^>]*>/g, '<xs:choice minOccurs="0" maxOccurs="unbounded">').replaceAll('</xs:all>', '</xs:choice>');
  // This one includes itself.
  if (name.endsWith('hsbFilterElement.xsd')) s = s.replace(/<xs:include\s+schemaLocation="[^"]*hsbFilterElement\.xsd"\s*\/>/g, '');
  if (name.endsWith('timeText.xsd')) s = s.replaceAll('\\:', ':').replaceAll('\\_', '_');
  return s;
}

function dumpExports() {
  const out = mkdtempSync(join(tmpdir(), 'wff-'));
  const vitest = join(root, 'packages/wff/node_modules/vitest/vitest.mjs');
  execFileSync(process.execPath, [vitest, 'run', 'src/serialize.test.ts', '--reporter=dot'], {
    cwd: join(root, 'packages/wff'),
    env: { ...process.env, WFF_OUT: out },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return globSync('*.xml', { cwd: out }).map((f) => join(out, f));
}

fetchSchema();
function readSchema(version) {
  const dir = join(cache, SCHEMA, version);
  const schemas = globSync('**/*.xsd', { cwd: dir }).map((f) => {
    const fileName = f.split(sep).join('/');
    return { fileName, contents: adapt(fileName, readFileSync(join(dir, f), 'utf8')) };
  });
  const main = schemas.find((s) => s.fileName === 'watchface.xsd');
  if (!main) throw new Error(`No watchface.xsd in ${dir}. Delete that folder and run again.`);
  return { schema: [main], preload: schemas.filter((s) => s !== main) };
}
const schemas = Object.fromEntries(VERSIONS.map((v) => [v, readSchema(v)]));
/** The exporter writes the version in the comment at the top. A file without one is taken to be in version 1. */
const versionOf = (xml) => /Watch Face Format v(\d+)/.exec(xml)?.[1] ?? '1';

const given = process.argv.slice(2).map((f) => resolve(process.env.INIT_CWD ?? process.cwd(), f));
const files = (given.length ? given : dumpExports()).sort();
if (!files.length) throw new Error('There is nothing to check.');

const results = await Promise.all(
  files.map(async (f) => {
    const contents = readFileSync(f, 'utf8');
    const version = versionOf(contents);
    if (!schemas[version]) throw new Error(`${basename(f)} is in version ${version}, which this does not check.`);
    return { version, ...(await validateXML({ xml: { fileName: basename(f), contents }, ...schemas[version] })) };
  }),
);
for (const [i, r] of results.entries()) {
  console.log(`${r.valid ? 'valid  ' : 'INVALID'} v${r.version} ${basename(files[i])}`);
  for (const e of r.errors) console.log(`        ${e.rawMessage}`);
}
const bad = results.filter((r) => !r.valid).length;
console.log(bad ? `\n${bad} of ${files.length} files break the schema.` : `\nAll ${files.length} files are valid.`);
process.exitCode = bad ? 1 : 0;
