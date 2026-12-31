import * as RSlider from '@radix-ui/react-slider';
import css from './BottomBar.module.css';

const DAY = 24 * 60;
export const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

const QUARTERS = Array.from({ length: 97 }, (_, i) => i);
const HOURS = [0, 6, 12, 18, 24];

/** The time shown on the watch, as minutes into the day. */
export function TimeTrack({ minutes, onChange }: { minutes: number; onChange: (minutes: number) => void }) {
  return (
    <RSlider.Root className={css.track} min={0} max={DAY - 1} value={[Math.floor(minutes)]} onValueChange={([v]) => onChange(v)}>
      <RSlider.Track>
        <svg className={css.marks} viewBox="0 0 96 44" preserveAspectRatio="none" aria-hidden>
          {QUARTERS.map((q) => (
            <line key={q} className={q % 4 ? css.quarter : undefined} x1={q} x2={q} y1={q % 24 === 0 ? 8 : q % 4 === 0 ? 14 : 20} y2={26} />
          ))}
        </svg>
        <span className={css.hours} aria-hidden>
          {HOURS.map((h) => (
            <span key={h} style={{ left: `${(h / 24) * 100}%` }}>
              {h}
            </span>
          ))}
        </span>
      </RSlider.Track>
      <RSlider.Thumb className={css.hand} aria-label="Time shown on the watch" aria-valuetext={clock(minutes)} />
    </RSlider.Root>
  );
}
