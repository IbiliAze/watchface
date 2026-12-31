import { Layers3, Moon, Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { KEYS } from '../../shortcuts/table';
import { useUI } from '../../store/uiStore';
import { IconButton, Tip } from '../common/controls';
import css from './BottomBar.module.css';
import { LitMeter } from './LitMeter';
import { SampleData } from './SampleData';
import { clock, TimeTrack } from './TimeTrack';

/** An hour on the watch takes two and a half seconds. */
const PLAY_SPEED = 1440;

function useShownTime() {
  const previewTime = useUI((s) => s.previewTime);
  const playing = useUI((s) => s.timelapse);
  const [, tick] = useState(0);
  useEffect(() => {
    if (previewTime != null) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [previewTime]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      useUI.setState((s) => ({ previewTime: (s.previewTime ?? Date.now()) + (now - last) * PLAY_SPEED }));
      last = now;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return new Date(previewTime ?? Date.now());
}

export function BottomBar({ phone }: { phone: boolean }) {
  const { ambient, exploded, timelapse, previewTime, set } = useUI();
  const shown = useShownTime();
  const minutes = shown.getHours() * 60 + shown.getMinutes() + shown.getSeconds() / 60;
  return (
    <div className={css.bar}>
      <IconButton label={timelapse ? 'Pause' : 'Play the day'} onClick={() => set({ timelapse: !timelapse, previewTime: shown.getTime() })}>
        {timelapse ? <Pause size={16} /> : <Play size={16} />}
      </IconButton>
      <Tip label={previewTime == null ? 'The time now' : 'Go back to the time now'}>
        <button
          type="button"
          className={css.time}
          data-live={previewTime == null}
          onClick={() => set({ previewTime: null, timelapse: false })}
        >
          {clock(minutes)}
        </button>
      </Tip>
      <TimeTrack
        minutes={minutes}
        onChange={(m) => set({ previewTime: new Date(shown).setHours(Math.floor(m / 60), m % 60, shown.getSeconds()), timelapse: false })}
      />
      <span className={css.divider} />
      <SampleData phone={phone} />
      {!phone && (
        <IconButton
          label="Always-On preview"
          hint={KEYS.ambient}
          pressed={ambient}
          onClick={() => set({ ambient: !ambient, exploded: false })}
        >
          <Moon size={16} />
        </IconButton>
      )}
      {!phone && <LitMeter />}
      <IconButton
        label="Pull the layers apart"
        hint={KEYS.exploded}
        pressed={exploded}
        onClick={() => set({ exploded: !exploded, ambient: false })}
      >
        <Layers3 size={16} />
      </IconButton>
      <IconButton label="Face the front" hint={KEYS.resetView} onClick={() => useUI.setState((s) => ({ cameraReset: s.cameraReset + 1 }))}>
        <RotateCcw size={15} />
      </IconButton>
    </div>
  );
}
