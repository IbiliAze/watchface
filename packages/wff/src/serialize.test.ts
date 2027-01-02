import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createDoc,
  createLayer,
  handAngles,
  LAYER_LABELS,
  parseDoc,
  SOURCES,
  TEMPLATES,
  type DataLayer,
  type DataSource,
  type Layer,
  type LayerKind,
} from '@watchface/face';
import { argb, buildWatchFace, handBox, weatherExpression, weightName } from './serialize';
import { INSTALL_GUIDE_URL, projectFiles, versionCodeAt } from './project';

/** Deterministic stand-in for canvas text measurement. */
const measure = (text: string, _f: string, size: number) => text.length * size * 0.6;

const OUT = process.env.WFF_OUT;
const dump = (name: string, xml: string) => {
  if (!OUT) return;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `${name}.xml`), xml);
};

describe('colour + naming helpers', () => {
  it('converts CSS hex to WFF ARGB', () => {
    expect(argb('#7c9cff')).toBe('#FF7C9CFF');
    expect(argb('#ffffff22')).toBe('#22FFFFFF');
  });
  it('maps weights to WFF enums', () => {
    expect(weightName(400)).toBe('NORMAL');
    expect(weightName(600)).toBe('SEMI_BOLD');
    expect(weightName(550)).toBe('SEMI_BOLD');
  });
  it('gives a later export a higher version, within what Google Play takes', () => {
    const now = versionCodeAt(new Date('2026-12-31T10:00:00Z'));
    expect(versionCodeAt(new Date('2026-12-31T10:01:00Z'))).toBe(now + 1);
    expect(versionCodeAt(new Date('2100-01-01T00:00:00Z'))).toBeLessThan(2_100_000_000);
  });
});

describe('hand math', () => {
  it('puts hands at 10:08:30 correctly', () => {
    const a = handAngles(new Date(2026, 0, 1, 10, 8, 30), 1);
    expect(a.second).toBe(180);
    expect(a.minute).toBeCloseTo(51);
    expect(a.hour).toBeCloseTo(304.25);
  });
  it('sizes the hand PNG around its pivot', () => {
    const b = handBox({ shape: 'baton', color: '#fff', length: 100, width: 10, tail: 20 });
    expect(b.pivotFromTop).toBe(110);
    expect(b.height).toBe(140);
    expect(b.width).toBe(30);
  });
});

describe('document schema', () => {
  it('round-trips every template through zod', () => {
    for (const t of TEMPLATES) {
      const d = t.build();
      expect(parseDoc(JSON.parse(JSON.stringify(d)))).toEqual(d);
    }
  });
  it('rejects malformed colours', () => {
    const d = createDoc();
    (d.layers[1] as Extract<Layer, { kind: 'indices' }>).color = 'red';
    expect(() => parseDoc(d)).toThrow();
  });
});

describe('WFF serializer', () => {
  it('serializes every template', () => {
    for (const t of TEMPLATES) {
      const b = buildWatchFace(t.build(), measure);
      expect(b.xml).toMatch(/^<\?xml/);
      expect(b.xml).toContain('<Scene');
      expect(b.jobs[0].type).toBe('preview');
      dump(`template-${t.id}`, b.xml);
    }
  });

  it('serializes every layer kind', () => {
    const kinds = Object.keys(LAYER_LABELS) as LayerKind[];
    const layers = kinds.map((k) => {
      const l = createLayer(k);
      if (l.kind === 'image') l.src = 'data:image/png;base64,AAAA';
      return l;
    });
    const doc = createDoc('Everything', layers);
    const b = buildWatchFace(doc, measure);
    dump('all-kinds', b.xml);
    expect(b.xml).toContain('<AnalogClock');
    expect(b.xml).toContain('<DigitalClock');
    expect(b.xml).toContain('<ComplicationSlot');
    expect(b.xml).toContain('<Parameter expression="[DAY_OF_WEEK_S]"/>');
    expect(b.complicationCount).toBe(1);
  });

  it('binds accent colours through a tinted ColorConfiguration', () => {
    const doc = TEMPLATES[0].build();
    const b = buildWatchFace(doc, measure);
    expect(b.xml).toContain('<ColorConfiguration id="themeColor"');
    expect(b.xml).toContain('tintColor="[CONFIGURATION.themeColor]"');
    expect(b.strings.theme_color_0).toBe('Accent 1');
    expect(b.jobs.some((j) => j.type === 'hand' && j.accentMode === 'only')).toBe(true);
  });

  it('omits the colour configuration when no rendered colour uses the accent', () => {
    const b = buildWatchFace(TEMPLATES.find((t) => t.id === 'classic')!.build(), measure);
    expect(b.xml).not.toContain('<UserConfigurations>');
    expect(b.xml).not.toContain('tintColor');
  });

  it('applies rotation, scale, opacity and AOD visibility on the layer group', () => {
    const l = { ...createLayer('text'), x: 100, y: 300, rotation: 30, scale: 1.5, opacity: 0.5, ambientVisible: false } as Layer;
    const b = buildWatchFace(createDoc('T', [l]), measure);
    expect(b.xml).toMatch(
      /<Group name="layer_0" x="0" y="0" width="450" height="450" pivotX="0.22" pivotY="0.67" angle="30" scaleX="1.5" scaleY="1.5" alpha="128">/,
    );
    expect(b.xml).toContain('<Variant mode="AMBIENT" target="alpha" value="0"/>');
  });

  it('caps complications at 8', () => {
    const layers = Array.from({ length: 10 }, () => createLayer('complication'));
    const b = buildWatchFace(createDoc('C', layers), measure);
    expect(b.complicationCount).toBe(8);
    expect(b.warnings.length).toBe(2);
  });

  it('exports each live value in every view it has', () => {
    const views = (Object.keys(SOURCES) as DataSource[]).flatMap((source) => SOURCES[source].views.map((view) => ({ source, view })));
    const face = (shown: typeof views) =>
      buildWatchFace(
        createDoc(
          'Data',
          shown.map((v) => ({ ...createLayer('data'), ...v }) as Layer),
        ),
        measure,
      );
    // Apart, so that the schema check holds the older ones to version 1.
    const b = face(views.filter((v) => !SOURCES[v.source].version));
    dump('live-data', b.xml);
    expect(b.version).toBe(1);
    const newer = face(views.filter((v) => SOURCES[v.source].version));
    dump('live-data-2', newer.xml);
    expect(newer.version).toBe(2);
    for (const value of [
      'STEP_COUNT',
      'STEP_GOAL',
      'BATTERY_PERCENT',
      'UNREAD_NOTIFICATION_COUNT',
      'MOON_PHASE_TYPE_STRING',
      'AMPM_STRING',
    ])
      expect(b.xml).toContain(`expression="[${value}]"`);
    expect(b.xml).toContain('<Template>%s%%<Parameter expression="[BATTERY_PERCENT]"/></Template>');
    expect(b.xml).not.toContain('HEART_RATE');
    expect(b.complicationCount).toBe(0);
  });

  it('fills rings and bars from the live value, and guards a missing step goal', () => {
    const ring = (over: Partial<DataLayer>) => buildWatchFace(createDoc('R', [{ ...createLayer('data'), ...over } as Layer]), measure).xml;
    expect(ring({})).toContain(
      '<Transform target="endAngle" value="[STEP_GOAL] &gt; 0 ? clamp(359.9 * [STEP_COUNT] / [STEP_GOAL], 0, 359.9) : 0"/>',
    );
    expect(ring({})).toContain('>STEPS</Font>');
    expect(ring({ showValue: false })).not.toContain('<PartText');
    expect(ring({ view: 'bar', source: 'battery', width: 200 })).toContain(
      '<Transform target="width" value="clamp(200 * [BATTERY_PERCENT] / 100, 0, 200)"/>',
    );
  });

  it('shows the moon with one picture for each lit phase', () => {
    const moon = { ...createLayer('data'), source: 'moon', view: 'picture', color: '#ffeecc' } as Layer;
    const b = buildWatchFace(createDoc('M', [moon]), measure);
    expect(b.jobs.filter((j) => j.type === 'moon')).toHaveLength(7);
    expect(b.xml).toContain('<Expression name="phase_4">[MOON_PHASE_TYPE] == 4</Expression>');
    expect(b.xml).toMatch(/<Compare expression="phase_4"><PartImage[^>]*><Image resource="layer_0_moon_4"\/>/);
    const tinted = buildWatchFace(createDoc('M', [{ ...moon, color: 'accent' } as Layer]), measure);
    expect(tinted.jobs.find((j) => j.type === 'moon')).toMatchObject({ accentMode: 'only' });
  });

  describe('weather and heart rate, in version 2', () => {
    const face = (...layers: object[]) =>
      buildWatchFace(
        createDoc(
          'W',
          layers.map((l) => ({ ...createLayer('data'), ...l }) as Layer),
        ),
        measure,
      );

    it('writes version 2 only for a face that shows them', () => {
      expect(face({}).version).toBe(1);
      expect(face({}).xml).toContain('Watch Face Format v1 ');
      const b = face({ source: 'temperature', view: 'text' });
      expect(b.version).toBe(2);
      expect(b.xml).toContain('Watch Face Format v2 ');
      expect(face({ source: 'temperature', view: 'text', visible: false }).version).toBe(1);
    });
    it('asks whether there is weather before it reads any, and has something to show without', () => {
      const b = face({ source: 'temperature', view: 'text' }, { source: 'weather', view: 'text' }, { source: 'weather', view: 'picture' });
      dump('weather', b.xml);
      expect(b.xml.match(/>\[WEATHER\.IS_AVAILABLE\]<\/Expression>/g)).toHaveLength(3);
      expect(b.xml).toContain('<Template>%s°<Parameter expression="[WEATHER.TEMPERATURE]"/></Template>');
      expect(b.xml).toContain('<Template>%s<Parameter expression="[WEATHER.CONDITION_NAME]"/></Template>');
      // Once for each text, and for the picture both without weather and with weather it does not know.
      expect(b.xml.match(/>--<\/Font>/g)).toHaveLength(4);
    });
    it('has one picture for each kind of weather, in names Android accepts', () => {
      const b = face({ source: 'weather', view: 'picture', color: 'accent' });
      const pictures = b.jobs.filter((j) => j.type === 'weather');
      expect(pictures).toHaveLength(15);
      for (const j of pictures) {
        expect(j).toMatchObject({ accentMode: 'only', width: 96 });
        expect(j.name).toMatch(/^[a-z0-9_]+$/);
        expect(b.xml).toContain(`<Image resource="${j.name}"/>`);
      }
      const plain = face({ source: 'weather', view: 'picture', color: '#ffffff' });
      expect(plain.jobs.find((j) => j.type === 'weather')).toMatchObject({ accentMode: 'normal' });
      expect(plain.xml).not.toContain('tintColor');
    });
    it('tells day from night where the picture differs', () => {
      expect(weatherExpression('sun')).toBe('[WEATHER.IS_DAY] && ([WEATHER.CONDITION] == 1 || [WEATHER.CONDITION] == 8)');
      expect(weatherExpression('moonCloud')).toBe('![WEATHER.IS_DAY] && ([WEATHER.CONDITION] == 14)');
      expect(weatherExpression('fog')).toBe('([WEATHER.CONDITION] == 3 || [WEATHER.CONDITION] == 13)');
    });
    it('leaves the heart rate to the watch, as a complication', () => {
      const b = buildWatchFace(createDoc('H', [{ ...createLayer('complication'), provider: 'heartRate' } as Layer]), measure);
      dump('heart-rate', b.xml);
      expect(b.version).toBe(2);
      expect(b.xml).toContain('defaultSystemProvider="HEART_RATE" defaultSystemProviderType="SHORT_TEXT"');
    });
  });

  it('escapes user text', () => {
    const l = { ...createLayer('text'), text: '<b>&"' } as Layer;
    const b = buildWatchFace(createDoc('T', [l]), measure);
    expect(b.xml).toContain('&lt;b&gt;&amp;&quot;');
  });

  it('hides the second hand in ambient and sweeps when asked', () => {
    const b = buildWatchFace(createDoc('H', [createLayer('analogHands')]), measure);
    expect(b.xml).toMatch(/<SecondHand[^>]*>\s*<Variant mode="AMBIENT" target="alpha" value="0"\/>\s*<Sweep frequency="15"\/>/);
  });

  describe('the options of each layer', () => {
    const PNG = 'data:image/png;base64,AAAA';
    const build = (kind: LayerKind, over: object) => buildWatchFace(createDoc('O', [{ ...createLayer(kind), ...over } as Layer]), measure);

    it('leaves out what is hidden or empty', () => {
      expect(build('text', { visible: false }).xml).not.toContain('<Group');
      expect(build('image', { src: '' }).jobs).toHaveLength(1);
    });
    it('exports a picture background as a picture', () => {
      const b = build('background', { fill: { type: 'image', src: PNG } });
      expect(b.xml).toContain('<Image resource="layer_0"/>');
      expect(b.jobs).toContainEqual(expect.objectContaining({ type: 'layer', width: 450, height: 450 }));
    });
    it('draws every shape', () => {
      expect(build('shape', { shape: 'circle', color: '#ff000080' }).xml).toContain('<Fill color="#80FF0000"/></Ellipse>');
      expect(build('shape', { shape: 'arc' }).xml).toContain('startAngle="-60" endAngle="60"');
      expect(build('shape', { shape: 'rect', cornerRadius: 12 }).xml).toContain('<RoundRectangle');
      expect(build('shape', { shape: 'rect', cornerRadius: 0 }).xml).toContain('<Rectangle');
    });
    it('draws a circle and a rectangle as outlines', () => {
      const outline = { outline: true, width: 100, height: 60, strokeWidth: 10, color: '#ff0000' };
      const circle = build('shape', { ...outline, shape: 'circle' }).xml;
      const round = build('shape', { ...outline, shape: 'rect', cornerRadius: 12 }).xml;
      const square = build('shape', { ...outline, shape: 'rect', cornerRadius: 0 }).xml;
      dump('outline-circle', circle);
      dump('outline-round', round);
      dump('outline-square', square);
      const line = '<Stroke color="#FFFF0000" thickness="10"/>';
      expect(circle).toContain(`<Ellipse x="5" y="5" width="90" height="50">${line}</Ellipse>`);
      expect(round).toContain(`<RoundRectangle x="5" y="5" width="90" height="50" cornerRadiusX="7" cornerRadiusY="7">${line}`);
      expect(square).toContain(`<Rectangle x="5" y="5" width="90" height="50">${line}</Rectangle>`);
      for (const xml of [circle, round, square]) expect(xml).not.toContain('<Fill color="#FFFF0000"/>');
    });
    it('never writes a ring smaller than nothing', () => {
      expect(build('shape', { shape: 'ring', width: 30, height: 30, strokeWidth: 40 }).xml).toContain('width="1" height="1"><Stroke');
    });
    it('writes 12-hour time with seconds', () => {
      expect(build('digitalTime', { hour24: false, showSeconds: true }).xml).toContain('format="hh:mm:ss" hourFormat="12"');
    });
    it('exports hands without a second hand or a cap, and tints only accent ones', () => {
      const { hour, second } = createLayer('analogHands') as Extract<Layer, { kind: 'analogHands' }>;
      const b = build('analogHands', { hour: { ...hour, color: 'accent' }, second: { ...second, enabled: false }, capSize: 0 });
      expect(b.xml).not.toContain('<SecondHand');
      expect(b.xml).not.toContain('<PartDraw');
      expect(b.xml).toMatch(/<HourHand[^>]*tintColor/);
      expect(b.xml).not.toMatch(/<MinuteHand[^>]*tintColor/);
    });
    it('gives a hand with the accent on one side two pictures, and tints only that one', () => {
      const { hour, minute, second } = createLayer('analogHands') as Extract<Layer, { kind: 'analogHands' }>;
      const b = build('analogHands', {
        hour: { ...hour, tailColor: 'accent' },
        minute: { ...minute, tailColor: '#ff0000' },
        second: { ...second, color: '#ffffff', tailColor: 'accent' },
        capSize: 0,
      });
      dump('two-colour-hands', b.xml);
      const pictures = b.jobs.flatMap((j) => (j.type === 'hand' ? [[j.name, j.accentMode]] : []));
      expect(pictures).toEqual([
        ['layer_0_hour', 'hide'],
        ['layer_0_hour_accent', 'only'],
        ['layer_0_minute', 'normal'],
        ['layer_0_second', 'hide'],
        ['layer_0_second_accent', 'only'],
      ]);
      expect(b.xml.match(/<HourHand[^>]*>/g)!.map((t) => t.includes('tintColor'))).toEqual([false, true]);
      // Both halves of the second hand rest and move together.
      expect(b.xml.match(/<SecondHand[^>]*>\s*<Variant[^>]*>\s*<Sweep frequency="15"\/>/g)).toHaveLength(2);
      expect(b.xml).toContain('<UserConfigurations>');
    });
    it('ticks, ticks finely or sweeps', () => {
      const ticking = build('analogHands', { sweep: false }).xml;
      dump('ticking', ticking);
      expect(ticking).toContain('<Tick strength="0" duration="0.1"/>');
      expect(ticking).not.toContain('<Sweep');
      const fine = build('analogHands', { sweepRate: 5 }).xml;
      dump('fine-ticking', fine);
      expect(fine).toContain('<Sweep frequency="5"/>');
    });
    it('makes the picture of a hand wide enough for its head', () => {
      const arrow = { shape: 'arrow', color: '#fff', length: 100, width: 20, tail: 20 } as const;
      expect(handBox(arrow).width).toBe(56);
    });
    it('turns, scales, fades and rests a complication on its slot', () => {
      const { xml } = build('complication', { rotation: 10, scale: 1.2, opacity: 0.5, ambientVisible: false, textColor: '#ffffff80' });
      expect(xml).toMatch(/<ComplicationSlot[^>]*angle="10" scaleX="1.2" scaleY="1.2" alpha="128"/);
      expect(xml).toContain('mode="AMBIENT"');
      // The title is 70% of a colour that is itself half see-through.
      expect(xml).toContain('color="#5AFFFFFF"');
    });
    it('writes a date as its number alone', () => {
      const { xml } = build('date', { format: 'd' });
      dump('date-number', xml);
      expect(xml).toContain('<Template>%d<Parameter expression="[DAY]"/></Template>');
    });
    it('leaves out a complication’s title and centres its value', () => {
      const { xml } = build('complication', { size: 100, showTitle: false });
      dump('no-title', xml);
      expect(xml).not.toContain('COMPLICATION.TITLE');
      // 24 high at the centre of 100, in a box 1.4 times that.
      expect(xml).toContain('<PartText x="0" y="33" width="100" height="34">');
      expect(build('complication', {}).xml).toContain('COMPLICATION.TITLE');
    });
    it('names a face that has no name', () => {
      expect(buildWatchFace(createDoc('', []), measure).strings.app_name).toBe('Watch face');
      expect(weightName(5000)).toBe('NORMAL');
    });
  });

  it('generates the Android project files', () => {
    const files = projectFiles({
      name: 'Meridian',
      packageId: 'cloud.watchface.f0123456789',
      versionCode: 42,
      formatVersion: 1,
      strings: { app_name: 'Meridian & Co' },
      editable: true,
    });
    expect(files['watchface/build.gradle.kts']).toContain('applicationId = "cloud.watchface.f0123456789"');
    expect(files['watchface/build.gradle.kts']).toContain('versionCode = 42');
    expect(files['watchface/src/main/AndroidManifest.xml']).toContain('android:hasCode="false"');
    expect(files['watchface/src/main/AndroidManifest.xml']).toContain('android:value="1"');
    expect(files['watchface/src/main/res/values/strings.xml']).toContain('Meridian &amp; Co');
    expect(files['watchface/src/main/res/xml/watch_face_info.xml']).toContain('<Editable value="true" />');
    expect(files['watchface/build.gradle.kts']).toContain('minSdk = 33');
    expect(files['README.md']).toContain('Wear OS 4 or newer');
    expect(files['README.md']).toContain(INSTALL_GUIDE_URL);
    expect(files['README.md']).toContain('sh ./gradlew :watchface:assembleDebug');
    expect(files['README.md']).toContain('.\\gradlew.bat :watchface:assembleDebug');
    // zsh, which macOS opens, passes a comment after a command on to the command.
    for (const [, block] of files['README.md'].matchAll(/```\w+\n([\s\S]*?)```/g)) expect(block).not.toContain('#');
    const fixed = projectFiles({
      name: 'A',
      packageId: 'cloud.watchface.f0123456789',
      versionCode: 1,
      formatVersion: 2,
      strings: {},
      editable: false,
    });
    expect(fixed['watchface/src/main/AndroidManifest.xml']).toContain('android:value="2"');
    expect(fixed['watchface/build.gradle.kts']).toContain('minSdk = 34');
    expect(fixed['README.md']).toContain('Wear OS 5 or newer');
    expect(fixed['README.md']).toContain('wff-validator.jar 2 ');
    expect(fixed['watchface/src/main/res/xml/watch_face_info.xml']).toContain('<Editable value="false" />');
  });
});
