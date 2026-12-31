import { createDoc } from '@watchface/face';
import { expect, it } from 'vitest';
import { describeLit } from './useLit';

const doc = createDoc();
const most = { id: 'a', name: 'Rings' };

it('warns near the limit and names the brightest layer past it', () => {
  expect(describeLit({ percent: 6.2, most }, doc)).toMatchObject({ percent: 6, level: 'fine' });
  expect(describeLit({ percent: 12.4, most }, doc).level).toBe('near');
  expect(describeLit({ percent: 15.4, most }, doc)).toMatchObject({ percent: 15, level: 'near' });
  const over = describeLit({ percent: 23, most }, doc);
  expect(over.level).toBe('over');
  expect(over.text).toBe('Always-On lights about 23% of the screen, most of it “Rings”. Watches allow 15%.');
});
