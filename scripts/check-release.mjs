/**
 * `node scripts/check-release.mjs v0.2.0`: a tag may be released only when every package has its version and the
 * changelog has a dated entry for it. The release pipeline runs this first.
 */
import { globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** What stops `tag` from being released. Nothing, when it is ready. */
export function problems(tag, versions, changelog) {
  const version = /^v(\d+\.\d+\.\d+)$/.exec(tag ?? '')?.[1];
  if (!version) return [`"${tag ?? ''}" is not a release tag. One looks like v1.2.3.`];
  const found = Object.entries(versions)
    .filter(([, v]) => v !== version)
    .map(([file, v]) => `${file} says ${v}, not ${version}.`);
  const heading = changelog.split('\n').find((l) => l.split(' ')[0] === version);
  if (!heading) found.push(`CHANGELOG.rst has no entry for ${version}.`);
  else if (!/^\S+ \(\d{4}-\d{2}-\d{2}\)$/.test(heading))
    found.push(`CHANGELOG.rst has no date for ${version}: write "${version} (YYYY-MM-DD)".`);
  return found;
}

if (import.meta.main) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const packages = ['package.json', ...globSync('{apps,packages}/*/package.json', { cwd: root })];
  const versions = Object.fromEntries(packages.map((f) => [f, JSON.parse(read(f)).version]));
  const found = problems(process.argv[2], versions, read('CHANGELOG.rst'));
  for (const p of found) console.error(p);
  if (!found.length) console.log(`${process.argv[2]} is ready to release.`);
  process.exitCode = found.length ? 1 : 0;
}
