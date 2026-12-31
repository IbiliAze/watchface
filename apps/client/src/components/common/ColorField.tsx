import * as Popover from '@radix-ui/react-popover';
import { ACCENT } from '@watchface/face';
import { useEffect, useState } from 'react';
import { useDesign } from '../../store/designStore';
import { useUI } from '../../store/uiStore';
import { Button, Slider } from './controls';
import css from './controls.module.css';

const PRESETS = [
  '#ffffff',
  '#e9e9ef',
  '#9a9cab',
  '#3a3c48',
  '#000000',
  '#ff5c5c',
  '#ff7a59',
  '#f5c84c',
  '#c9f25c',
  '#4ce0b3',
  '#3fc3ff',
  '#7c9cff',
  '#a77bff',
  '#ff5c8a',
  '#b3261e',
  '#d9b779',
];

/**
 * Colour picker. Besides fixed colours it offers the "Accent" binding: those
 * colours follow the user-selectable theme colour on the watch.
 */
export function ColorField({
  value,
  onChange,
  allowAccent = true,
  allowAlpha = true,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  allowAccent?: boolean;
  allowAlpha?: boolean;
  label: string;
}) {
  const accents = useDesign((s) => s.doc.accents);
  const accentIndex = useUI((s) => s.accentIndex);
  const isAccent = value === ACCENT;
  const shown = isAccent ? (accents[accentIndex] ?? accents[0]) : value;
  const hex6 = shown.slice(0, 7);
  const alpha = shown.length === 9 ? parseInt(shown.slice(7), 16) / 255 : 1;
  const [draft, setDraft] = useState(shown);
  useEffect(() => setDraft(isAccent ? 'accent' : value), [value, isAccent]);

  const withAlpha = (h: string, a: number) =>
    a >= 0.999
      ? h
      : `${h}${Math.round(a * 255)
          .toString(16)
          .padStart(2, '0')}`;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className={css.colorButton} aria-label={`${label} colour`}>
          <span className={css.swatch} style={{ background: shown }} />
          {isAccent ? 'Accent' : value.toUpperCase()}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} side="left" align="start" className={css.popover} collisionPadding={12}>
          <div className={css.colorPop}>
            {allowAccent && (
              <Button aria-pressed={isAccent} onClick={() => onChange(ACCENT)}>
                <span
                  className={css.swatch}
                  style={{ background: `conic-gradient(${accents.join(',')},${accents[0]})`, width: 16, height: 16 }}
                />
                {isAccent ? 'Using the accent colour' : 'Use the accent colour'}
              </Button>
            )}
            <div className={css.swatches}>
              {PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={css.swatch}
                  aria-label={c}
                  aria-pressed={!isAccent && hex6.toLowerCase() === c}
                  style={{ background: c }}
                  onClick={() => onChange(withAlpha(c, alpha))}
                />
              ))}
            </div>
            <div className={css.row}>
              <input
                type="color"
                className={css.nativeColor}
                value={hex6}
                aria-label="Custom colour"
                onChange={(e) => onChange(withAlpha(e.target.value, alpha))}
              />
              <input
                className={css.textInput}
                value={draft}
                spellCheck={false}
                aria-label="Hex colour"
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  const v = draft.trim().toLowerCase();
                  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(v)) onChange(v);
                  else if (v === 'accent' && allowAccent) onChange(ACCENT);
                  else setDraft(isAccent ? 'accent' : value);
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            </div>
            {allowAlpha && !isAccent && (
              <div className={css.row}>
                <span className={css.fieldLabel}>Opacity</span>
                <Slider
                  label="Colour opacity"
                  value={Math.round(alpha * 100)}
                  min={0}
                  max={100}
                  onChange={(v) => onChange(withAlpha(hex6, v / 100))}
                  format={(v) => `${v}%`}
                />
              </div>
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
