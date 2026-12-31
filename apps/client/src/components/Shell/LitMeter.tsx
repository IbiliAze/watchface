import { describeLit, useLit } from '../../hooks/useLit';
import { useDesign } from '../../store/designStore';
import { Tip } from '../common/controls';
import css from './BottomBar.module.css';

/** How much of the screen stays lit while the watch rests, beside the button that previews it. */
export function LitMeter() {
  const doc = useDesign((s) => s.doc);
  const lit = useLit();
  if (!lit) return null;
  const { percent, level, text } = describeLit(lit, doc);
  return (
    <Tip label={`${text} An estimate.`}>
      <span className={css.lit} data-level={level} role="img" aria-label={text} tabIndex={0}>
        {percent}%
      </span>
    </Tip>
  );
}
