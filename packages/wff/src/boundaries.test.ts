import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const packages = join(import.meta.dirname, '../..');
const allowed: Record<string, RegExp> = {
  face: /^(zod|\.\/)/,
  wff: /^(@watchface\/face$|\.\/|\.\.\/package\.json$)/,
  tokens: /^\.\//,
};

it.each(Object.keys(allowed))('packages/%s imports only what it may, never the client, React or the DOM', (name) => {
  const src = join(packages, name, 'src');
  for (const file of readdirSync(src).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')))
    for (const [, from] of readFileSync(join(src, file), 'utf8').matchAll(/from '([^']+)'/g))
      expect(from, `${name}/${file}`).toMatch(allowed[name]);
});
