/** Browser side of the export: rasterize PNG resources and zip the Android project. */
import JSZip from 'jszip';
import { DEFAULT_SAMPLE, fontById, type AnalogHandsLayer, type Layer, type WatchFaceDoc } from '@watchface/face';
import { loadFonts } from '../utils/fonts';
import { measureText } from '../render/bounds';
import { drawHand, drawLayer, drawMoonLight, drawWeather, renderFace, resolveColor } from '../render/faceRenderer';
import { getImage } from '../render/assets';
import { downloadBlob, slug } from '../store/persistence';
import { buildWatchFace, projectFiles, versionCodeAt, type RasterJob, type WffBuild } from '@watchface/wff';

export function planExport(doc: WatchFaceDoc): WffBuild {
  return buildWatchFace(doc, measureText);
}

const PREVIEW_DATE = new Date(2026, 8, 28, 10, 8, 32);

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

const toBlob = (c: HTMLCanvasElement) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG encode failed'))), 'image/png'));

/** Layer content without its own transform: the WFF Group applies rotation/scale/alpha. */
const untransformed = (l: Layer): Layer => ({ ...l, rotation: 0, scale: 1, opacity: 1 });

async function renderJob(doc: WatchFaceDoc, job: RasterJob): Promise<Blob> {
  const { c, ctx } = canvas(job.width, job.height);
  const accent = doc.accents[0];
  if (job.type === 'preview') {
    renderFace(ctx, doc, PREVIEW_DATE, { accent });
    return toBlob(c);
  }
  const layer = doc.layers.find((l) => l.id === job.layerId);
  if (!layer) throw new Error(`Missing layer for ${job.name}`);
  const env = { ambient: false, accent, date: PREVIEW_DATE, shadows: true, sample: DEFAULT_SAMPLE };
  if (job.type === 'hand') {
    const hands = layer as AnalogHandsLayer;
    ctx.translate(job.width / 2, job.pivotFromTop);
    drawHand(ctx, hands[job.hand], 0, { ...env, accentMode: job.accentMode });
  } else if (job.type === 'moon') {
    const { color } = layer as Extract<Layer, { kind: 'data' }>;
    ctx.translate(job.width / 2, job.height / 2);
    drawMoonLight(ctx, job.phase, job.width / 2, resolveColor(color, { accent, accentMode: job.accentMode }));
  } else if (job.type === 'weather') {
    const { color } = layer as Extract<Layer, { kind: 'data' }>;
    ctx.translate(job.width / 2, job.height / 2);
    drawWeather(ctx, job.icon, job.width, resolveColor(color, { accent, accentMode: job.accentMode }));
  } else if (job.type === 'image') {
    const img = getImage((layer as Extract<Layer, { kind: 'image' }>).src);
    if (img) ctx.drawImage(img, 0, 0, job.width, job.height);
  } else {
    drawLayer(ctx, untransformed(layer), { ...env, accentMode: job.accentMode });
  }
  return toBlob(c);
}

/** One of the site's own files. */
async function siteFile(path: string) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`Missing file ${path}`);
  return r.arrayBuffer();
}

export interface ExportResult {
  filename: string;
  build: WffBuild;
}

/** Builds the zipped Android project and triggers a download. */
export async function exportWatchFace(doc: WatchFaceDoc, onProgress?: (p: number, label: string) => void): Promise<ExportResult> {
  await loadFonts();
  const build = planExport(doc);
  const root = slug(doc.name);
  const zip = new JSZip();
  const dir = zip.folder(root)!;
  const res = 'watchface/src/main/res';

  onProgress?.(0.05, 'Writing watchface.xml');
  dir.file(`${res}/raw/watchface.xml`, build.xml);
  const editable = doc.layers.some((l) => l.kind === 'complication') || build.xml.includes('<UserConfigurations>');
  const project = projectFiles({
    name: doc.name || 'Watch face',
    packageId: doc.packageId,
    versionCode: versionCodeAt(new Date()),
    formatVersion: build.version,
    strings: build.strings,
    editable,
  });
  for (const [path, text] of Object.entries(project)) {
    dir.file(path, text);
  }

  // Images can still be decoding if the design was just loaded.
  await Promise.all(
    doc.layers
      .map((l) => (l.kind === 'image' ? l.src : l.kind === 'background' && l.fill.type === 'image' ? l.fill.src : ''))
      .filter(Boolean)
      .map(
        (src) =>
          new Promise<void>((resolve) => {
            if (getImage(src)) return resolve();
            const img = new Image();
            img.onload = img.onerror = () => resolve();
            img.src = src;
          }),
      ),
  );

  for (let i = 0; i < build.jobs.length; i++) {
    const job = build.jobs[i];
    onProgress?.(0.1 + (i / build.jobs.length) * 0.6, `Rendering ${job.name}.png`);
    dir.file(`${res}/drawable-nodpi/${job.name}.png`, await renderJob(doc, job));
  }

  onProgress?.(0.75, 'Bundling fonts');
  for (const id of build.fonts) {
    const { file, licence } = fontById(id);
    dir.file(`${res}/font/${id}.ttf`, await siteFile(file));
    dir.file(`licences/${licence.split('/').pop()}`, await siteFile(licence));
  }

  onProgress?.(0.85, 'Adding Gradle wrapper');
  const wrapper: [string, boolean][] = [
    ['gradlew', true],
    ['gradlew.bat', false],
    ['gradle/wrapper/gradle-wrapper.jar', false],
    ['gradle/wrapper/gradle-wrapper.properties', false],
  ];
  for (const [path, exec] of wrapper) {
    dir.file(path, await siteFile(`/wff-template/${path}`), exec ? { unixPermissions: 0o755 } : undefined);
  }
  dir.file('design.wfd.json', JSON.stringify(doc, null, 2));

  onProgress?.(0.92, 'Compressing');
  const blob = await zip.generateAsync({ type: 'blob', platform: 'UNIX', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  const filename = `${root}-wff.zip`;
  downloadBlob(blob, filename);
  onProgress?.(1, 'Done');
  return { filename, build };
}
