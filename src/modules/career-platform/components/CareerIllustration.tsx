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

const PALETTES: Readonly<Record<RiasecCode, { bg: string; surface: string; accent: string; ink: string; soft: string }>> = {
  R: { bg: '#F7EEE7', surface: '#FFF9F4', accent: '#C4623C', ink: '#2F2621', soft: '#E8CBB9' },
  I: { bg: '#EBF0F7', surface: '#F8FAFD', accent: '#2D5488', ink: '#1E2A3A', soft: '#C5D4E8' },
  A: { bg: '#F5ECF2', surface: '#FDF9FC', accent: '#8E4A75', ink: '#33222D', soft: '#E2C6D8' },
  S: { bg: '#EAF3EF', surface: '#F7FBF9', accent: '#357862', ink: '#1F312B', soft: '#C1DFD4' },
  E: { bg: '#F9F1E4', surface: '#FFFBF3', accent: '#B87620', ink: '#352A1B', soft: '#E9D3B0' },
  C: { bg: '#ECEFF4', surface: '#F8FAFC', accent: '#485B73', ink: '#222A35', soft: '#CBD4E0' },
};

function hashId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getPrimaryCode(career: Career): RiasecCode {
  let best: RiasecCode = 'I';
  let max = -1;
  for (const code of codes) {
    const score = career.riasec[code];
    if (score > max) {
      max = score;
      best = code;
    }
  }
  return best;
}

function renderMotif(major: string, accent: string, ink: string, soft: string): ReactNode {
  switch (major) {
    case '11': // Management — organizational chart & crown/flag
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="172" y="64" width="56" height="32" rx="6" fill={accent} stroke={ink} />
          <path d="M200 96v22M140 118h120M140 118v18M200 118v18M260 118v18" />
          <rect x="118" y="136" width="44" height="28" rx="6" fill={soft} />
          <rect x="178" y="136" width="44" height="28" rx="6" fill={soft} />
          <rect x="238" y="136" width="44" height="28" rx="6" fill={soft} />
        </g>
      );
    case '13': // Business & Finance — chart & coin
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="128" y="70" width="144" height="98" rx="10" fill="#FFFFFF" />
          <path d="M148 144l28-26 24 16 38-40" stroke={accent} strokeWidth="3.5" />
          <path d="M226 94h12v12" stroke={accent} strokeWidth="3.5" />
          <circle cx="248" cy="144" r="18" fill={soft} />
          <path d="M248 136v16M243 141h10" />
        </g>
      );
    case '15': // Computer & Math — code window & terminal
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="118" y="66" width="164" height="108" rx="10" fill="#FFFFFF" />
          <path d="M118 90h164" />
          <circle cx="134" cy="78" r="3" fill={accent} stroke="none" />
          <circle cx="146" cy="78" r="3" fill={soft} stroke="none" />
          <path d="M158 118l-16 14 16 14M242 118l16 14-16 14M208 112l-16 40" stroke={accent} strokeWidth="3.2" />
        </g>
      );
    case '17': // Architecture & Engineering — blueprint & compass
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="124" y="68" width="152" height="104" rx="8" fill={soft} opacity="0.55" />
          <path d="M144 152L200 78l56 74H144z" fill="#FFFFFF" />
          <path d="M168 152v-30h64v30" stroke={accent} strokeWidth="3" />
          <circle cx="200" cy="102" r="7" fill={accent} stroke="none" />
        </g>
      );
    case '19': // Science — flask & atom
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M184 68h32M190 68v34l-32 56a10 10 0 0 0 9 15h66a10 10 0 0 0 9-15l-32-56V68" fill="#FFFFFF" />
          <path d="M170 138h60l12 20H158l12-20z" fill={soft} stroke="none" />
          <circle cx="192" cy="148" r="5" fill={accent} stroke="none" />
          <circle cx="212" cy="154" r="4" fill={accent} stroke="none" />
        </g>
      );
    case '21': // Community & Social Service — hands & heart/people
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="166" cy="96" r="16" fill={soft} />
          <circle cx="234" cy="96" r="16" fill={soft} />
          <path d="M138 156c0-18 12-30 28-30s28 12 28 30M206 156c0-18 12-30 28-30s28 12 28 30" fill="#FFFFFF" />
          <path d="M200 84c6-10 20-8 20 4 0 11-20 22-20 22s-20-11-20-22c0-12 14-14 20-4z" fill={accent} />
        </g>
      );
    case '23': // Legal — balance scale
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M200 66v98M166 164h68M146 90h108" />
          <path d="M146 90l-18 38h36l-18-38zM254 90l-18 38h36l-18-38z" fill={soft} />
          <circle cx="200" cy="66" r="6" fill={accent} />
        </g>
      );
    case '25': // Education — open book & cap
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M130 92c24-10 46-10 70 4 24-14 46-14 70-4v68c-24-10-46-10-70 4-24-14-46-14-70-4V92z" fill="#FFFFFF" />
          <path d="M200 96v68" />
          <path d="M150 112h30M150 128h26M220 112h30M220 128h26" stroke={accent} />
        </g>
      );
    case '27': // Arts, Design & Media — palette & pen nib
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="200" cy="120" r="50" fill="#FFFFFF" />
          <circle cx="180" cy="102" r="8" fill={accent} stroke="none" />
          <circle cx="210" cy="96" r="8" fill={soft} stroke="none" />
          <circle cx="224" cy="122" r="8" fill={accent} opacity="0.65" stroke="none" />
          <path d="M174 146l48-48 12 12-48 48-16 4 4-16z" fill={soft} />
        </g>
      );
    case '29': // Healthcare Practitioners — medical cross & pulse
    case '31':
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="142" y="72" width="116" height="96" rx="14" fill="#FFFFFF" />
          <path d="M188 92h24v16h16v24h-16v16h-24v-16h-16v-24h16V92z" fill={accent} />
          <path d="M154 152h22l8-12 10 20 8-14h44" stroke={ink} strokeWidth="2" />
        </g>
      );
    case '33': // Protective Service — shield
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M200 66l52 20v36c0 32-22 50-52 60-30-10-52-28-52-60V86l52-20z" fill="#FFFFFF" />
          <path d="M184 120l12 12 24-26" stroke={accent} strokeWidth="4" />
        </g>
      );
    case '35': // Food & Culinary — cloche & leaf
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M138 144a62 62 0 0 1 124 0H138z" fill="#FFFFFF" />
          <circle cx="200" cy="76" r="7" fill={accent} />
          <path d="M124 154h152" strokeWidth="3" />
        </g>
      );
    case '41': // Sales & Marketing — megaphone & tag
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M148 114l86-34v76l-86-34v-8z" fill="#FFFFFF" />
          <path d="M166 126l10 34h18l-8-30" fill={soft} />
          <path d="M250 100l14-8M254 118h16M250 136l14 8" stroke={accent} strokeWidth="3" />
        </g>
      );
    case '43': // Office & Admin — folder & checklist
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M132 82h48l14 14h74v72H132V82z" fill="#FFFFFF" />
          <path d="M156 122h88M156 142h64" stroke={accent} strokeWidth="3" />
        </g>
      );
    case '45': // Farming, Forestry — sprout & sun
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="242" cy="86" r="16" fill={soft} />
          <path d="M200 162V104M200 124c-24-4-36-20-34-38 20 0 34 14 34 38zM200 134c24-4 36-20 34-38-20 0-34 14-34 38z" fill={accent} />
          <path d="M144 162h112" />
        </g>
      );
    case '47': // Construction
    case '49': // Maintenance & Repair — wrench & gear
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="176" cy="126" r="28" fill="#FFFFFF" />
          <circle cx="176" cy="126" r="10" fill={soft} />
          <path d="M204 112l38-38a14 14 0 0 1 18 18l-38 38" fill={accent} />
        </g>
      );
    case '51': // Production
    case '53': // Transportation — truck / wheel & route
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="130" y="92" width="92" height="54" rx="6" fill="#FFFFFF" />
          <path d="M222 108h32l18 20v18h-50v-38z" fill={soft} />
          <circle cx="162" cy="150" r="12" fill={accent} />
          <circle cx="244" cy="150" r="12" fill={accent} />
        </g>
      );
    default: // Fallback editorial compass/badge for other groups (37, 39, UUID)
      return (
        <g stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="200" cy="120" r="46" fill="#FFFFFF" />
          <polygon points="200,84 212,120 200,156 188,120" fill={accent} />
          <circle cx="200" cy="120" r="6" fill="#FFFFFF" />
        </g>
      );
  }
}

export function CareerIllustration({ career, className }: { career: Career; className?: string }) {
  const code = getPrimaryCode(career);
  const palette = PALETTES[code];
  const hash = hashId(career.id);
  const variant = hash % 3;
  const major = career.id.slice(0, 2);

  return (
    <svg
      className={className}
      viewBox="0 0 400 240"
      role="img"
      aria-label={`Minh họa tạm thời cho nghề ${career.title}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="240" fill={palette.bg} />

      {variant === 0 && (
        <>
          <circle cx="332" cy="48" r="68" fill={palette.soft} opacity="0.55" />
          <circle cx="66" cy="204" r="54" fill={palette.surface} opacity="0.9" />
        </>
      )}
      {variant === 1 && (
        <>
          <rect x="268" y="-20" width="160" height="160" rx="32" transform="rotate(15 268 -20)" fill={palette.soft} opacity="0.5" />
          <circle cx="72" cy="56" r="36" fill={palette.surface} opacity="0.85" />
        </>
      )}
      {variant === 2 && (
        <>
          <path d="M0 190 Q120 140 240 190 T400 170 V240 H0 Z" fill={palette.surface} opacity="0.9" />
          <circle cx="320" cy="58" r="42" fill={palette.soft} opacity="0.55" />
        </>
      )}

      {renderMotif(major, palette.accent, palette.ink, palette.soft)}

      <g transform="translate(20 196)">
        <rect width="74" height="24" rx="4" fill={palette.surface} stroke={palette.soft} strokeWidth="1" />
        <text x="10" y="16" fontSize="11" fontWeight="600" fill={palette.accent} fontFamily="monospace">
          {code} · {major}
        </text>
      </g>
    </svg>
  );
}
