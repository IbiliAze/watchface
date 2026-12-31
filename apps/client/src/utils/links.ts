export const VERSION = __APP_VERSION__;
export const SOURCE_URL = 'https://github.com/IbiliAze/watchface';

export type IssueForm = 'bug_report' | 'feature_request' | 'question';

/** "Chrome 159 on macOS", from a user agent string. */
export function browserName(ua: string) {
  const found = [
    [/Edg\/(\d+)/, 'Edge'],
    [/OPR\/(\d+)/, 'Opera'],
    [/Firefox\/(\d+)/, 'Firefox'],
    [/Chrome\/(\d+)/, 'Chrome'],
    [/Version\/(\d+).*Safari/, 'Safari'],
  ].flatMap(([re, name]) => {
    const m = ua.match(re as RegExp);
    return m ? [`${name} ${m[1]}`] : [];
  })[0];
  const os = [
    [/iPhone|iPad/, 'iOS'],
    [/Android/, 'Android'],
    [/Mac OS X/, 'macOS'],
    [/Windows/, 'Windows'],
    [/Linux|CrOS/, 'Linux'],
  ].find(([re]) => (re as RegExp).test(ua))?.[1];
  return `${found ?? 'Unknown browser'}${os ? ` on ${os}` : ''}`;
}

/**
 * GitHub's new-issue page with one of `.github/ISSUE_TEMPLATE`'s forms. It carries the app's version and the browser's
 * name, which the person sees and can change before posting, and nothing about their design.
 */
export function issueUrl(form: IssueForm, ua = navigator.userAgent) {
  const q = new URLSearchParams({ template: `${form}.yml` });
  if (form === 'bug_report') {
    q.set('version', VERSION);
    q.set('browser', browserName(ua));
  }
  return `${SOURCE_URL}/issues/new?${q}`;
}
