import { useId } from 'react';
import type { ReactNode } from 'react';
import { codes } from '../model/contracts';
import type { Career } from '../model/contracts';

/**
 * DEMO ONLY — Minh họa SVG tạm thời cho các nghề chưa có ảnh thật (~900 nghề).
 *
 * TODO(production): Khi triển khai sản phẩm thật, phải thay thế phần minh họa SVG
 * tự động này bằng ảnh thật được upload cho từng nghề qua Admin / API hoặc bộ
 * ảnh đã được cấp phép rõ ràng, không dùng SVG sinh tự động làm ảnh đại diện
 * chính thức trên production.
 */

type RiasecCode = (typeof codes)[number];

type Palette = {
  paperTop: string;
  paperBottom: string;
  accent: string;
  accentSoft: string;
  ink: string;
  line: string;
  highlight: string;
};

const PALETTES: Readonly<Record<RiasecCode, Palette>> = {
  R: {
    paperTop: '#F9F2E7',
    paperBottom: '#EFE2CE',
    accent: '#B5651D',
    accentSoft: 'rgba(181, 101, 29, 0.14)',
    ink: '#1A2036',
    line: '#D9CBB4',
    highlight: '#E9A820',
  },
  I: {
    paperTop: '#F4F6FA',
    paperBottom: '#E6ECF5',
    accent: '#2B3F8C',
    accentSoft: 'rgba(43, 63, 140, 0.13)',
    ink: '#1A2036',
    line: '#CFD8E8',
    highlight: '#2F6F8F',
  },
  A: {
    paperTop: '#F9F2F6',
    paperBottom: '#EFE1EA',
    accent: '#8E4A8E',
    accentSoft: 'rgba(142, 74, 142, 0.13)',
    ink: '#1A2036',
    line: '#DECBE0',
    highlight: '#D9552B',
  },
  S: {
    paperTop: '#F2F7F4',
    paperBottom: '#E3EEE8',
    accent: '#2E7858',
    accentSoft: 'rgba(46, 120, 88, 0.13)',
    ink: '#1A2036',
    line: '#C9DED3',
    highlight: '#E9A820',
  },
  E: {
    paperTop: '#FAF4E8',
    paperBottom: '#F1E5CE',
    accent: '#C2543A',
    accentSoft: 'rgba(194, 84, 58, 0.14)',
    ink: '#1A2036',
    line: '#E2D2BA',
    highlight: '#E9A820',
  },
  C: {
    paperTop: '#F4F4F1',
    paperBottom: '#E7E7E0',
    accent: '#4A5068',
    accentSoft: 'rgba(74, 80, 104, 0.14)',
    ink: '#1A2036',
    line: '#D4D3CA',
    highlight: '#2B3F8C',
  },
};

function hashId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getRankedCodes(career: Career): RiasecCode[] {
  return [...codes].sort((a, b) => career.riasec[b] - career.riasec[a]);
}

function renderMotif(major: string, p: Palette): ReactNode {
  switch (major) {
    case '11': // Management — crisp architectural hierarchy
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="174" y="46" width="56" height="24" fill={p.highlight} opacity="0.35" stroke="none" />
          <rect x="170" y="42" width="56" height="24" fill={p.accent} />
          <line x1="184" y1="54" x2="212" y2="54" stroke="#FFFDF9" strokeWidth="1.6" />
          <path d="M198 66v18M138 84h120M138 84v14M198 84v14M258 84v14" />
          <rect x="116" y="98" width="44" height="22" fill="#FFFDF9" />
          <rect x="176" y="98" width="44" height="22" fill="#FFFDF9" />
          <rect x="236" y="98" width="44" height="22" fill="#FFFDF9" />
          <line x1="126" y1="109" x2="150" y2="109" stroke={p.accent} />
          <line x1="186" y1="109" x2="210" y2="109" stroke={p.accent} />
          <line x1="246" y1="109" x2="270" y2="109" stroke={p.accent} />
        </g>
      );
    case '13': // Business & Finance — editorial ledger & growth line
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="134" y="44" width="136" height="86" fill={p.accentSoft} stroke="none" />
          <rect x="128" y="38" width="136" height="86" fill="#FFFDF9" />
          <line x1="142" y1="106" x2="250" y2="106" stroke={p.line} />
          <line x1="142" y1="84" x2="250" y2="84" stroke={p.line} strokeDasharray="3 3" />
          <line x1="142" y1="62" x2="250" y2="62" stroke={p.line} strokeDasharray="3 3" />
          <polyline points="144,102 174,80 202,90 242,52" stroke={p.accent} strokeWidth="2.4" />
          <polyline points="232,52 242,52 242,62" stroke={p.accent} strokeWidth="2.4" />
          <circle cx="244" cy="108" r="14" fill={p.highlight} opacity="0.9" />
        </g>
      );
    case '15': // Computer & Math — sharp terminal & code glyphs
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="126" y="44" width="154" height="88" fill={p.accentSoft} stroke="none" />
          <rect x="120" y="38" width="154" height="88" fill="#FFFDF9" />
          <line x1="120" y1="56" x2="274" y2="56" />
          <rect x="130" y="45" width="5" height="5" fill={p.accent} stroke="none" />
          <rect x="140" y="45" width="5" height="5" fill={p.highlight} stroke="none" />
          <path d="M164 78l-16 14 16 14M230 78l16 14-16 14M204 72l-14 38" stroke={p.accent} strokeWidth="2.2" />
        </g>
      );
    case '17': // Architecture & Engineering — drafting triangle & elevation
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="130" y="40" width="144" height="88" fill="#FFFDF9" />
          <polygon points="146,114 202,50 258,114" fill={p.accentSoft} />
          <rect x="180" y="88" width="44" height="26" fill="#FFFDF9" stroke={p.accent} />
          <circle cx="202" cy="70" r="5" fill={p.highlight} stroke={p.ink} />
        </g>
      );
    case '19': // Science — laboratory vessel & orbital rings
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="200" cy="84" r="42" stroke={p.line} strokeDasharray="4 4" />
          <path d="M186 42h28M192 42v26l-28 48a6 6 0 0 0 5 9h62a6 6 0 0 0 5-9l-28-48V42" fill="#FFFDF9" />
          <path d="M174 102h52l10 17H164l10-17z" fill={p.accentSoft} stroke="none" />
          <circle cx="192" cy="110" r="4" fill={p.accent} stroke="none" />
          <circle cx="212" cy="114" r="3" fill={p.highlight} stroke="none" />
        </g>
      );
    case '21': // Community & Social Service — connected nodes & warmth
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="164" cy="68" r="14" fill="#FFFDF9" />
          <circle cx="236" cy="68" r="14" fill="#FFFDF9" />
          <path d="M138 118c0-16 11-26 26-26s26 10 26 26M210 118c0-16 11-26 26-26s26 10 26 26" fill="#FFFDF9" />
          <circle cx="200" cy="76" r="11" fill={p.accent} stroke="#FFFDF9" strokeWidth="2" />
        </g>
      );
    case '23': // Legal — architectural balance scale
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M200 40v84M164 124h72M148 58h104" />
          <polygon points="148,58 132,94 164,94" fill="#FFFDF9" />
          <polygon points="252,58 236,94 268,94" fill={p.accentSoft} />
          <rect x="195" y="36" width="10" height="10" fill={p.accent} />
        </g>
      );
    case '25': // Education — folio spread
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M132 54c22-8 44-8 68 4 24-12 46-12 68-4v66c-22-8-44-8-68 4-24-12-46-12-68-4V54z" fill="#FFFDF9" />
          <line x1="200" y1="58" x2="200" y2="124" />
          <line x1="148" y1="74" x2="184" y2="74" stroke={p.accent} strokeWidth="2" />
          <line x1="148" y1="88" x2="180" y2="88" stroke={p.line} />
          <line x1="216" y1="74" x2="252" y2="74" stroke={p.accent} strokeWidth="2" />
          <line x1="216" y1="88" x2="248" y2="88" stroke={p.line} />
        </g>
      );
    case '27': // Arts, Design & Media — geometric composition & nib
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="136" y="42" width="128" height="84" fill="#FFFDF9" />
          <circle cx="176" cy="76" r="22" fill={p.accentSoft} stroke={p.accent} />
          <rect x="198" y="64" width="44" height="44" fill={p.highlight} opacity="0.4" stroke={p.ink} />
          <line x1="156" y1="110" x2="244" y2="54" stroke={p.ink} strokeWidth="2" />
        </g>
      );
    case '29': // Healthcare Practitioners
    case '31':
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="148" y="40" width="108" height="86" fill={p.accentSoft} stroke="none" />
          <rect x="142" y="34" width="108" height="86" fill="#FFFDF9" />
          <path d="M188 50h16v14h14v16h-14v14h-16V80h-14V64h14V50z" fill={p.accent} stroke="none" />
          <polyline points="154,106 176,106 184,96 194,114 202,102 238,102" stroke={p.ink} />
        </g>
      );
    case '33': // Protective Service — geometric shield
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M200 38l48 16v30c0 26-20 40-48 48-28-8-48-22-48-48V54l48-16z" fill="#FFFDF9" />
          <polyline points="184,84 196,96 218,72" stroke={p.accent} strokeWidth="2.6" />
        </g>
      );
    case '35': // Food & Culinary — dome & plate
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M144 106a56 56 0 0 1 112 0H144z" fill="#FFFDF9" />
          <circle cx="200" cy="46" r="5" fill={p.accent} />
          <line x1="128" y1="116" x2="272" y2="116" strokeWidth="2" />
        </g>
      );
    case '41': // Sales & Marketing — broadcast & signal
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <polygon points="146,80 226,48 226,112 146,88" fill="#FFFDF9" />
          <polygon points="164,90 174,120 190,120 182,94" fill={p.accentSoft} />
          <path d="M242 66l16-8M246 82h18M242 98l16 8" stroke={p.accent} strokeWidth="2.2" />
        </g>
      );
    case '43': // Office & Admin — index dossier
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <path d="M134 46h46l12 12h74v64H134V46z" fill="#FFFDF9" />
          <line x1="154" y1="78" x2="246" y2="78" stroke={p.accent} strokeWidth="2.2" />
          <line x1="154" y1="96" x2="220" y2="96" stroke={p.line} strokeWidth="2" />
        </g>
      );
    case '45': // Farming, Forestry — botanical leaves & horizon
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="242" cy="54" r="14" fill={p.highlight} opacity="0.65" />
          <path d="M200 120V74M200 92c-22-4-32-18-30-34 18 0 30 12 30 34zM200 100c22-4 32-18 30-34-18 0-30 12-30 34z" fill={p.accent} />
          <line x1="140" y1="120" x2="260" y2="120" />
        </g>
      );
    case '47': // Construction
    case '49': // Maintenance & Repair — precision gear & caliper
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <circle cx="176" cy="90" r="26" fill="#FFFDF9" />
          <circle cx="176" cy="90" r="9" fill={p.accentSoft} />
          <path d="M204 76l34-34 14 14-34 34" fill={p.accent} />
        </g>
      );
    case '51': // Production
    case '53': // Transportation — freight module
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <rect x="132" y="56" width="88" height="50" fill="#FFFDF9" />
          <polygon points="220,70 250,70 268,88 268,106 220,106" fill={p.accentSoft} />
          <circle cx="164" cy="112" r="10" fill={p.accent} />
          <circle cx="244" cy="112" r="10" fill={p.accent} />
        </g>
      );
    default: // Editorial compass
      return (
        <g stroke={p.ink} strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" fill="none">
          <circle cx="200" cy="82" r="38" fill="#FFFDF9" />
          <polygon points="200,52 210,82 200,112 190,82" fill={p.accent} />
          <circle cx="200" cy="82" r="5" fill="#FFFDF9" />
        </g>
      );
  }
}

export function CareerIllustration({ career, className }: { career: Career; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const ranked = getRankedCodes(career);
  const primary = ranked[0] ?? 'I';
  const secondary = ranked[1] ?? primary;
  const p = PALETTES[primary];
  const secondaryAccent = PALETTES[secondary].accent;
  const hash = hashId(career.id);
  const layout = hash % 4;
  const major = career.id.slice(0, 2);
  const topCode = ranked.slice(0, 2).join('·');

  const gradId = `cg-${uid}`;
  const gridId = `cd-${uid}`;
  const barMaxHeight = 24;

  return (
    <svg
      className={className}
      viewBox="0 0 400 225"
      role="img"
      aria-label={`Minh họa tạm thời cho nghề ${career.title}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.paperTop} />
          <stop offset="100%" stopColor={p.paperBottom} />
        </linearGradient>
        <pattern id={gridId} width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill={p.ink} opacity="0.11" />
        </pattern>
      </defs>

      <rect width="400" height="225" fill={`url(#${gradId})`} />

      {/* Layout variation per career ID so neighboring cards never look identical */}
      {layout === 0 && (
        <>
          <rect x="240" y="0" width="160" height="225" fill={`url(#${gridId})`} />
          <line x1="240" y1="0" x2="240" y2="225" stroke={p.line} strokeWidth="1" />
          <rect x="0" y="0" width="5" height="225" fill={p.accent} />
        </>
      )}
      {layout === 1 && (
        <>
          <rect x="0" y="0" width="150" height="225" fill={`url(#${gridId})`} />
          <line x1="0" y1="156" x2="400" y2="156" stroke={p.line} strokeWidth="1" />
          <rect x="395" y="0" width="5" height="225" fill={secondaryAccent} />
        </>
      )}
      {layout === 2 && (
        <>
          <rect x="16" y="14" width="368" height="197" fill="none" stroke={p.line} strokeWidth="1" />
          <rect x="276" y="14" width="108" height="108" fill={`url(#${gridId})`} />
          <rect x="16" y="14" width="44" height="4" fill={p.accent} />
        </>
      )}
      {layout === 3 && (
        <>
          <rect x="14" y="14" width="112" height="197" fill={`url(#${gridId})`} />
          <line x1="14" y1="14" x2="386" y2="14" stroke={p.line} strokeWidth="1" />
          <line x1="14" y1="211" x2="386" y2="211" stroke={p.line} strokeWidth="1" />
          <rect x="342" y="14" width="44" height="4" fill={secondaryAccent} />
        </>
      )}

      {/* Subtle architectural guide crosshair */}
      <line x1="200" y1="14" x2="200" y2="148" stroke={p.line} strokeWidth="0.8" strokeDasharray="2 4" />
      <line x1="48" y1="84" x2="352" y2="84" stroke={p.line} strokeWidth="0.8" strokeDasharray="2 4" />

      {renderMotif(major, p)}

      {/* Bottom editorial metadata bar: TopCode + O*NET code + real 6-bar RIASEC profile */}
      <g transform="translate(18 168)">
        <rect width="128" height="36" fill="#FFFDF9" stroke={p.line} strokeWidth="1" />
        <rect width="4" height="36" fill={p.accent} />
        <text
          x="13"
          y="15"
          fontSize="9.5"
          fontWeight="600"
          fill={p.accent}
          fontFamily="'IBM Plex Mono', ui-monospace, monospace"
          letterSpacing="0.06em"
        >
          HOLLAND {topCode}
        </text>
        <text
          x="13"
          y="28"
          fontSize="10"
          fontWeight="500"
          fill={p.ink}
          fontFamily="'IBM Plex Mono', ui-monospace, monospace"
        >
          {career.id}
        </text>
      </g>

      <g transform="translate(274 166)" aria-hidden="true">
        <rect width="108" height="38" fill="#FFFDF9" stroke={p.line} strokeWidth="1" />
        {codes.map((c, idx) => {
          const val = Math.max(0.15, Math.min(1, career.riasec[c] / 7));
          const h = Math.round(val * barMaxHeight);
          const x = 10 + idx * 15;
          const isTop = c === primary;
          return (
            <g key={c}>
              <rect
                x={x}
                y={28 - h}
                width="9"
                height={h}
                fill={isTop ? p.accent : c === secondary ? secondaryAccent : p.line}
              />
              <text
                x={x + 4.5}
                y={35}
                textAnchor="middle"
                fontSize="6.5"
                fill={p.ink}
                fontFamily="'IBM Plex Mono', ui-monospace, monospace"
              >
                {c}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
