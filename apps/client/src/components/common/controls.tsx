import * as RSlider from '@radix-ui/react-slider';
import * as Tooltip from '@radix-ui/react-tooltip';
import { ChevronDown } from 'lucide-react';
import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import css from './controls.module.css';

type Side = 'top' | 'bottom' | 'left' | 'right';

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'quiet' };

/** Takes a ref, so a menu can hang from it. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ kind, className, ...rest }, ref) {
  return <button ref={ref} type="button" className={cx(css.button, kind && css[kind], className)} {...rest} />;
});

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={css.field}>
      <span className={css.fieldLabel}>{label}</span>
      <div className={css.fieldValue}>{children}</div>
    </div>
  );
}

export function Tip({ label, children, side = 'top' }: { label: string; children: ReactNode; side?: Side }) {
  return (
    <Tooltip.Root delayDuration={350}>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side={side} sideOffset={6} className={css.tip}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function IconButton({
  label,
  hint,
  onClick,
  pressed,
  disabled,
  children,
  small,
  className,
  side,
}: {
  label: string;
  /** Shown in the tooltip after the label: usually its key. */
  hint?: string;
  onClick?: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
  small?: boolean;
  className?: string;
  side?: Side;
}) {
  return (
    <Tip label={hint ? `${label} (${hint})` : label} side={side}>
      <button
        type="button"
        className={cx(css.iconButton, small && css.small, className)}
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          onClick?.();
        }}
      >
        {children}
      </button>
    </Tip>
  );
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => String(Math.round(v * 100) / 100),
  label,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  label: string;
}) {
  return (
    <>
      <RSlider.Root className={css.slider} min={min} max={max} step={step} value={[value]} onValueChange={([v]) => onChange(v)}>
        <RSlider.Track className={css.track}>
          <RSlider.Range className={css.range} />
        </RSlider.Track>
        <RSlider.Thumb className={css.thumb} aria-label={label} aria-valuetext={format(value)} />
      </RSlider.Root>
      <span className={css.sliderValue} aria-hidden>
        {format(value)}
      </span>
    </>
  );
}

/** A number to type, step with the arrow keys (Shift for ten steps), or drag sideways by its symbol. */
export function NumberField({
  label,
  symbol = label,
  suffix,
  value,
  onChange,
  step = 1,
  min = -Infinity,
  max = Infinity,
}: {
  label: string;
  symbol?: ReactNode;
  suffix?: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const decimals = Math.max(step < 1 ? 2 : 0, 1);
  const show = (v: number) => String(Number(v.toFixed(decimals)));
  const [text, setText] = useState(show(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(show(value));
  }, [value]);
  const fit = (v: number) => Math.min(max, Math.max(min, Number(v.toFixed(decimals))));
  const set = (v: number) => {
    onChange(fit(v));
    setText(show(fit(v)));
  };
  return (
    <div className={css.number}>
      <span
        className={css.scrub}
        aria-hidden
        onPointerDown={(e) => {
          const startX = e.clientX;
          const start = value;
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          const move = (ev: PointerEvent) => onChange(fit(start + Math.round((ev.clientX - startX) / 2) * step));
          const up = () => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
            el.removeEventListener('pointercancel', up);
          };
          el.addEventListener('pointermove', move);
          el.addEventListener('pointerup', up);
          el.addEventListener('pointercancel', up);
        }}
      >
        {symbol}
      </span>
      <input
        inputMode="decimal"
        value={text}
        aria-label={label}
        onFocus={(e) => {
          focused.current = true;
          e.target.select();
        }}
        onBlur={() => {
          focused.current = false;
          const v = parseFloat(text);
          if (Number.isFinite(v) && show(v) !== show(value)) set(v);
          else setText(show(value));
        }}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            set(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1));
          }
        }}
      />
      {suffix && (
        <span className={css.suffix} aria-hidden>
          {suffix}
        </span>
      )}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  wrap,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  wrap?: boolean;
}) {
  const move = (e: React.KeyboardEvent, by: number) => {
    e.preventDefault();
    const next = (options.findIndex((o) => o.id === value) + by + options.length) % options.length;
    onChange(options[next].id);
    (e.currentTarget.children[next] as HTMLElement).focus();
  };
  return (
    <div
      className={cx(css.segmented, wrap && css.wrap)}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(e, 1);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(e, -1);
      }}
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          tabIndex={o.id === value ? 0 : -1}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={css.switch}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <span className={css.select}>
      <select value={value} aria-label={label} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={13} aria-hidden />
    </span>
  );
}

export function TextInput({
  value,
  onChange,
  label,
  maxLength,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  maxLength?: number;
}) {
  return (
    <input className={css.textInput} value={value} maxLength={maxLength} aria-label={label} onChange={(e) => onChange(e.target.value)} />
  );
}
