/**
 * The poster's illustration kit.
 *
 * Everything here is flat vector with a heavy black outline and a two- or
 * three-colour fill, drawn slightly off-square on purpose so the page reads as
 * printed rather than plotted. All of it is decorative: nothing takes pointer
 * events and nothing carries meaning a screen reader needs.
 */
const INK = '#111111';

type OrnamentProps = {
  className?: string;
  style?: React.CSSProperties;
};

/* ------------------------------------------------------------------ motifs */

/** Full-bleed motif band. Used to hand the page from one ground colour to the
 *  next instead of a horizontal rule. */
export function MotifRule({
  pattern = 'x-ink',
  className = '',
  height = '2.25rem',
}: {
  pattern?: 'x-ink' | 'x-paper' | 'x-sun' | 'diamond-ink' | 'leaf-paper' | 'dot-ink' | 'dot-paper';
  className?: string;
  height?: string;
}) {
  return <div aria-hidden className={`u-rule p-${pattern} ${className}`} style={{ height }} />;
}

/** Two hairlines with the motif band between them — a heavier transition. */
export function MotifBand({
  pattern = 'x-ink',
  tone = 'ink',
  className = '',
}: {
  pattern?: 'x-ink' | 'x-paper' | 'x-sun' | 'diamond-ink' | 'leaf-paper';
  tone?: 'ink' | 'paper';
  className?: string;
}) {
  const line = tone === 'ink' ? 'border-ink' : 'border-paper';
  return (
    <div aria-hidden className={`border-y-[3px] ${line} ${className}`}>
      <MotifRule pattern={pattern} height="1.9rem" />
    </div>
  );
}

/* ----------------------------------------------------------- illustrations */

export function PalmTree({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 160 220" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        {/* trunk */}
        <path d="M78 214c2-52 6-88 18-122" fill="none" stroke={INK} strokeWidth="9" />
        <path d="M78 214c2-52 6-88 18-122" fill="none" stroke="#A8C94A" strokeWidth="4" />
        {/* fronds */}
        <path d="M96 92C74 74 44 74 26 94c22-6 42-2 56 8z" fill="#08713F" />
        <path d="M96 92c-6-26-30-46-58-48 20 12 34 30 40 52z" fill="#005C35" />
        <path d="M96 92c20-22 50-26 64-8-22-2-40 4-50 16z" fill="#08713F" />
        <path d="M96 92c10-26 6-56-10-72 4 26 2 48-2 66z" fill="#A8C94A" />
        <path d="M96 92c22 4 42 20 46 44-16-18-32-30-48-34z" fill="#005C35" />
        {/* coconuts */}
        <circle cx="88" cy="100" r="7" fill="#FFD900" />
        <circle cx="104" cy="104" r="6" fill="#FFD900" />
        {/* ground */}
        <path d="M46 214h74" strokeWidth="5" />
      </g>
    </svg>
  );
}

export function SunDisc({ className = '', style }: OrnamentProps) {
  const rays = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden>
      <g stroke={INK} strokeWidth="4" strokeLinecap="round">
        {rays.map((deg) => (
          <line
            key={deg}
            x1="100"
            y1="18"
            x2="100"
            y2="34"
            transform={`rotate(${deg} 100 100)`}
            stroke={INK}
          />
        ))}
        <circle cx="100" cy="100" r="58" fill="#FFD900" />
        <circle cx="100" cy="100" r="42" fill="none" stroke={INK} strokeWidth="3" />
        <path d="M64 112c14-10 24 10 38 0s22 10 34 0" fill="none" stroke={INK} strokeWidth="3.5" />
      </g>
    </svg>
  );
}

export function Waves({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 480 90" className={className} style={style} aria-hidden fill="none">
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M0 ${26 + i * 22}q30 -16 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0`}
          stroke={INK}
          strokeWidth={4 - i * 0.6}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

export function GoaHouse({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 200 170" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
        <path d="M20 74 100 22l80 52z" fill="#FF007A" />
        <path d="M34 74h132v78H34z" fill="#FFF9E8" />
        <path d="M56 96h32v34H56z" fill="#FFD900" />
        <path d="M112 96h32v34h-32z" fill="#08713F" />
        <path d="M72 96v34M128 96v34" strokeWidth="3" />
        <path d="M20 152h160" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="58" r="7" fill="#FFD900" />
      </g>
    </svg>
  );
}

export function Leaf({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 120 160" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M60 10c34 26 34 92 0 140C26 102 26 36 60 10z" fill="#A8C94A" />
        <path d="M60 26v120" strokeWidth="3.5" />
        <path d="M60 54 34 44M60 54l26-10M60 86 32 74M60 86l28-12M60 116l-24-10M60 116l24-10" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function Flower({ className = '', style }: OrnamentProps) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
        {petals.map((deg) => (
          <ellipse
            key={deg}
            cx="60"
            cy="30"
            rx="17"
            ry="26"
            fill="#FF007A"
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
        <circle cx="60" cy="60" r="14" fill="#FFD900" />
      </g>
    </svg>
  );
}

export function Surfboard({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 70 260" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
        <path d="M35 6c26 44 26 168 0 248C9 174 9 50 35 6z" fill="#FFF9E8" />
        <path d="M35 6c26 44 26 168 0 248" fill="#FFD900" />
        <path d="M35 30v196" strokeWidth="3" />
        <path d="M12 96h46M12 150h46" strokeWidth="3" stroke="#FF007A" />
      </g>
    </svg>
  );
}

export function Boat({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 220 180" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d="M110 20v96" strokeWidth="4" />
        <path d="M114 28c30 12 44 34 48 62h-48z" fill="#FF007A" />
        <path d="M106 34C82 46 70 66 66 90h40z" fill="#FFD900" />
        <path d="M28 122h164l-26 40H54z" fill="#08713F" />
        <path d="M18 168q26 -14 52 0t52 0t52 0t28 0" fill="none" strokeWidth="3.5" />
      </g>
    </svg>
  );
}

/** Small filled star/burst used as a typographic pin. */
export function Burst({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden fill="none">
      <path
        d="M50 4 60 36l32-10-20 26 20 26-32-10-10 32-10-32-32 10 20-26-20-26 32 10z"
        fill="#FFD900"
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Printer's corner mark — used on the preview stage. */
export function RegisterMark({ className = '', style }: OrnamentProps) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden fill="none">
      <g stroke={INK} strokeWidth="2.5">
        <circle cx="20" cy="20" r="11" />
        <path d="M20 2v36M2 20h36" />
      </g>
    </svg>
  );
}
