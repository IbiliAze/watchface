import { existsSync, readFileSync } from 'node:fs';
import { FONTS } from '@watchface/face';
import { INSTALL_GUIDE_URL } from '@watchface/wff';
import { expect, it } from 'vitest';
import { browserName, issueUrl, SOURCE_URL, type IssueForm } from './links';

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)';

it.each([
  [`${MAC} Chrome/159.0.0.0 Safari/537.36`, 'Chrome 159 on macOS'],
  [`${MAC} Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0`, 'Edge 159 on macOS'],
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    'Safari 26 on iOS',
  ],
  ['Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0', 'Firefox 150 on Linux'],
  ['curl/8', 'Unknown browser'],
])('names the browser in %s', (ua, name) => expect(browserName(ua)).toBe(name));

it('opens the bug form with the version and the browser, and nothing else', () => {
  const url = new URL(issueUrl('bug_report', `${MAC} Chrome/159.0.0.0`));
  expect(url.href.startsWith(`${SOURCE_URL}/issues/new?`)).toBe(true);
  expect([...url.searchParams.keys()]).toEqual(['template', 'version', 'browser']);
  expect(url.searchParams.get('template')).toBe('bug_report.yml');
});

it('opens the other forms with nothing filled in', () => {
  expect([...new URL(issueUrl('feature_request', 'x')).searchParams]).toEqual([['template', 'feature_request.yml']]);
});

it('has a form on GitHub for each link, with the fields it fills in', () => {
  for (const form of ['bug_report', 'feature_request', 'question'] satisfies IssueForm[]) {
    const { searchParams } = new URL(issueUrl(form, 'x'));
    const yml = readFileSync(`../../.github/ISSUE_TEMPLATE/${searchParams.get('template')}`, 'utf8');
    for (const key of searchParams.keys()) if (key !== 'template') expect(yml).toContain(`id: ${key}\n`);
  }
});

it('has the guide that the export and its README link to', () => {
  const at = `${SOURCE_URL}/blob/main/`;
  expect(INSTALL_GUIDE_URL.startsWith(at)).toBe(true);
  expect(existsSync(`../../${INSTALL_GUIDE_URL.slice(at.length)}`)).toBe(true);
});

it('serves every font an export can include, and its licence', () => {
  for (const { file, licence } of FONTS) {
    expect(existsSync(`public${file}`), file).toBe(true);
    expect(readFileSync(`public${licence}`, 'utf8')).toContain('SIL OPEN FONT LICENSE Version 1.1');
  }
});
