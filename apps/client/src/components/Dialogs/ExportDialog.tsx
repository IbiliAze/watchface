import { fontById, layerVersion, NEEDS } from '@watchface/face';
import { INSTALL_GUIDE_URL } from '@watchface/wff';
import { Check, Download, FileDown, TriangleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportWatchFace, planExport } from '../../export/exportZip';
import { describeLit } from '../../hooks/useLit';
import { litPixels } from '../../render/lit';
import { useDesign } from '../../store/designStore';
import { exportDesignFile, slug } from '../../store/persistence';
import { Button } from '../common/controls';
import { Dialog } from '../common/Dialog';
import css from './Dialogs.module.css';

const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const doc = useDesign((s) => s.doc);
  const plan = useMemo(() => planExport(doc), [doc]);
  const lit = useMemo(() => {
    const l = litPixels(doc);
    return l && describeLit(l, doc);
  }, [doc]);
  const [progress, setProgress] = useState<{ p: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const megabytes = plan.jobs.reduce((a, j) => a + j.width * j.height * 4, 0) / 1024 / 1024;
  const visible = doc.layers.filter((l) => l.visible).length;
  const folder = slug(doc.name);
  const newer = [...new Set(doc.layers.filter((l) => l.visible && layerVersion(l) > 1).map((l) => `“${l.name}”`))];

  const checks = [
    {
      ok: visible > 0,
      text: visible ? `${many(visible, 'layer')} will show` : 'No layer is showing, so the face would be blank. Show or add one first.',
    },
    ...(newer.length
      ? [
          {
            ok: false,
            text: `Needs Wear OS ${NEEDS[plan.version].wearOs} or newer, because of ${newer.join(', ')}. Hide or delete ${newer.length > 1 ? 'them' : 'it'} for a face that also works on Wear OS 4.`,
          },
        ]
      : []),
    ...(plan.complicationCount ? [{ ok: true, text: `${many(plan.complicationCount, 'complication')}, of 8 allowed` }] : []),
    {
      ok: megabytes < 10,
      text:
        megabytes < 10
          ? `Pictures use ${megabytes.toFixed(1)} MB of the watch's memory`
          : `Pictures use ${megabytes.toFixed(1)} MB of the watch's memory. Under 10 MB is kinder to the battery: use fewer or smaller images.`,
    },
    ...(lit ? [{ ok: lit.level !== 'over', text: lit.text }] : []),
    { ok: true, text: plan.fonts.length ? `Includes ${plan.fonts.map((f) => fontById(f).label).join(', ')}` : 'Uses no fonts' },
    ...plan.warnings.map((text) => ({ ok: false, text })),
  ];

  const run = async () => {
    setError(null);
    setDone(null);
    try {
      setDone((await exportWatchFace(doc, (p, label) => setProgress({ p, label }))).filename);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  };

  return (
    <Dialog
      width={580}
      title={`Export ${doc.name || 'your face'}`}
      description={`You get an Android project for Wear OS ${NEEDS[plan.version].wearOs} and newer${plan.version === 1 ? ', which includes the Galaxy Watch4 and every Galaxy Watch since' : ''}. Build it on a computer with Java 21 and the Android SDK, then install it on your watch.`}
      onClose={onClose}
    >
      <ul className={css.checks}>
        {checks.map((c) => (
          <li key={c.text}>
            {c.ok ? (
              <Check size={16} className={css.ok} aria-label="Ready" />
            ) : (
              <TriangleAlert size={16} className={css.warn} aria-label="Warning" />
            )}
            {c.text}
          </li>
        ))}
      </ul>
      <h3 className={css.subhead}>After downloading</h3>
      <p className={css.next}>
        The{' '}
        <a href={INSTALL_GUIDE_URL} target="_blank" rel="noopener noreferrer">
          step-by-step guide
        </a>{' '}
        says what to install, how to connect your watch, and the commands for Windows, macOS and Linux. In short, on macOS or Linux:
      </p>
      <pre className={css.commands}>
        {`unzip ${folder}-wff.zip && cd ${folder}\nsh ./gradlew :watchface:assembleDebug\nadb install -r watchface/build/outputs/apk/debug/watchface-debug.apk`}
      </pre>
      <div className={css.foot}>
        <Button onClick={() => exportDesignFile(doc)}>
          <FileDown size={15} aria-hidden /> Save design file
        </Button>
        <Button kind="primary" onClick={run} disabled={!!progress || !visible}>
          <Download size={15} aria-hidden /> {progress ? progress.label : 'Download project'}
        </Button>
      </div>
      {progress && (
        <div className={css.progress}>
          <div style={{ width: `${progress.p * 100}%` }} />
        </div>
      )}
      <div role="status">
        {done && <p className={css.result}>Downloaded {done}. Next, follow the guide above to put it on your watch.</p>}
        {error && <p className={`${css.result} ${css.failed}`}>The export stopped: {error}. Your design is safe. Try again.</p>}
      </div>
    </Dialog>
  );
}
