import type { SVGProps } from 'react';

/**
 * Crisp black-ink isometric line drawing of the handcrafted Holland leather compass
 * and stitched seam detailing, matching the CAD/ink aesthetic of "Eggs on toast".
 */
export function IsometricCompassArt({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 280 390"
      width="250"
      height="350"
      fill="none"
      aria-label="Bản vẽ nét đẳng trục La bàn Holland"
      role="img"
      className={className}
      {...props}
    >
      {/* Hanging loop */}
      <path
        d="M142 36C136 16 154 6 168 18C178 27 172 48 160 54"
        stroke="#202A40"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M148 48C144 26 158 18 166 26"
        stroke="#202A40"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />

      {/* Isometric pouch body */}
      <path
        d="M66 96L154 50L228 84L228 296L140 346L66 308Z"
        fill="#FFFFFF"
        stroke="#202A40"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M66 96L140 132L228 84"
        stroke="#202A40"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M140 132V346"
        stroke="#202A40"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Stitched front flap */}
      <path
        d="M140 132L228 84V212C212 224 202 214 188 228C174 242 158 232 140 248Z"
        fill="#FFFFFF"
        stroke="#202A40"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Dashed leather stitching */}
      <path
        d="M146 138L222 95V206C209 216 198 208 186 220C173 233 158 225 146 238Z"
        stroke="#202A40"
        strokeWidth="1.35"
        strokeDasharray="4.5 4.5"
        strokeLinejoin="round"
      />
      <path
        d="M73 105V302L133 334"
        stroke="#202A40"
        strokeWidth="1.35"
        strokeDasharray="4.5 4.5"
        strokeLinecap="round"
      />

      {/* Circular compass / RIASEC hexagon medallion on front */}
      <ellipse
        cx="184"
        cy="168"
        rx="28"
        ry="34"
        transform="rotate(-14 184 168)"
        fill="#FFFFFF"
        stroke="#202A40"
        strokeWidth="2"
      />
      <ellipse
        cx="184"
        cy="168"
        rx="21"
        ry="26"
        transform="rotate(-14 184 168)"
        stroke="#202A40"
        strokeWidth="1.3"
        strokeDasharray="3.5 3.5"
      />
      {/* Compass star / RIASEC needle */}
      <path
        d="M184 146L190 166L203 170L188 175L184 191L179 174L165 168L179 164Z"
        stroke="#0000FF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="184" cy="168" r="2.8" fill="#202A40" />

      {/* Elastic cord wrap */}
      <path
        d="M66 232L140 270L228 220"
        stroke="#202A40"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Brass snap button */}
      <circle cx="184" cy="222" r="4.5" fill="#FFFFFF" stroke="#202A40" strokeWidth="1.8" />
    </svg>
  );
}
