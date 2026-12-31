import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems } from './check-release.mjs';

const log = 'Changelog\n=========\n\n1.2.0 (unreleased)\n------------------\n\n1.1.0 (2026-12-31)\n------------------\n';

test('a tag that matches every package and a dated entry is ready', () => {
  assert.deepEqual(problems('v1.1.0', { 'package.json': '1.1.0' }, log), []);
});
test('it names each thing that is not ready', () => {
  assert.match(problems('v1.1.0', { a: '1.1.0', b: '1.0.0' }, log)[0], /^b says 1\.0\.0/);
  assert.match(problems('v1.2.0', { a: '1.2.0' }, log)[0], /no date/);
  assert.match(problems('v1.3.0', { a: '1.3.0' }, log)[0], /no entry/);
});
test('anything else is not a release tag', () => {
  for (const tag of ['1.1.0', 'v1.1', 'v1.1.0-rc1', undefined]) assert.match(problems(tag, {}, log)[0], /not a release tag/);
});
