import { useId } from 'react';
import type { PhotoAdjust } from '../types';
import { ADJUST_LIMITS, isDefaultAdjust, NO_ADJUST } from '../utils/photoAdjust';

interface Props {
  value: PhotoAdjust;
  onChange: (next: PhotoAdjust) => void;
}

/**
 * Framing, not photo editing.
 *
 * Three sliders and a reset. The detection already found the face, so these
 * only exist for the cases it cannot know about — a group shot, a hat, a
 * favourite crop — and the ranges are tight enough that no setting produces a
 * broken card.
 */
export default function PhotoAdjuster({ value, onChange }: Props) {
  const zoomId = useId();
  const xId = useId();
  const yId = useId();

  const rows = [
    {
      id: zoomId,
      label: 'Zoom',
      hint: `${value.zoom.toFixed(2)}×`,
      min: ADJUST_LIMITS.zoom.min,
      max: ADJUST_LIMITS.zoom.max,
      step: ADJUST_LIMITS.zoom.step,
      val: value.zoom,
      set: (n: number) => onChange({ ...value, zoom: n }),
    },
    {
      id: xId,
      label: 'Horizontal',
      hint: pct(value.x),
      min: ADJUST_LIMITS.pan.min,
      max: ADJUST_LIMITS.pan.max,
      step: ADJUST_LIMITS.pan.step,
      val: value.x,
      set: (n: number) => onChange({ ...value, x: n }),
    },
    {
      id: yId,
      label: 'Vertical',
      hint: pct(value.y),
      min: ADJUST_LIMITS.pan.min,
      max: ADJUST_LIMITS.pan.max,
      step: ADJUST_LIMITS.pan.step,
      val: value.y,
      set: (n: number) => onChange({ ...value, y: n }),
    },
  ];

  return (
    <div className="space-y-5">
      {rows.map((row) => (
        <div key={row.id}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor={row.id} className="u-label text-goa">
              {row.label}
            </label>
            <span className="font-mono text-[0.6rem] tracking-[0.14em] text-ink/60">{row.hint}</span>
          </div>
          <input
            id={row.id}
            type="range"
            className="u-range"
            min={row.min}
            max={row.max}
            step={row.step}
            value={row.val}
            onChange={(e) => row.set(Number(e.target.value))}
          />
        </div>
      ))}

      <button
        type="button"
        className="u-chip"
        onClick={() => onChange(NO_ADJUST)}
        disabled={isDefaultAdjust(value)}
        style={isDefaultAdjust(value) ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      >
        ↺ Reset framing
      </button>
    </div>
  );
}

function pct(v: number): string {
  const n = Math.round(v * 100);
  return n === 0 ? 'CENTRED' : `${n > 0 ? '+' : ''}${n}%`;
}
