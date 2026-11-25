import styles from '../pages/HomePage.module.css';

export function TravellingPencil() {
  return (
    <div id="traveller" className={styles.traveller} aria-hidden="true">
      <svg viewBox="0 0 42 350" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#0D131E" strokeWidth="0.7">
          {/* End finial */}
          <path d="M9 12 C9 4, 33 4, 33 12 L34 26 H8 Z" fill="#141C2B" />
          {/* Top brass ring */}
          <rect x="7.5" y="25" width="27" height="5" fill="#D4B06A" />

          {/* Main fountain pen barrel */}
          <path d="M8 30 H34 L33 236 H9 Z" fill="#1B2538" />
          <path d="M8 30 H16 L16.5 236 H9 Z" fill="#141C2B" />
          <path d="M16 30 H25 L24.5 236 H16.5 Z" fill="#25324B" />
          <path d="M25 30 H34 L33 236 H24.5 Z" fill="#182133" />

          {/* Pocket clip */}
          <path d="M32 28 H36.5 V116 C36.5 121, 33 123, 33 118 V32 H32 Z" fill="#DFBE7B" stroke="#7A5E28" />
          <circle cx="34.5" cy="117" r="2.2" fill="#E8CA8C" stroke="#7A5E28" />

          {/* Center brass bands */}
          <rect x="8.5" y="236" width="25" height="6" fill="#D4B06A" />
          <rect x="9" y="242" width="24" height="3" fill="#9A7938" />

          {/* Tapered grip section */}
          <path d="M9.5 245 H32.5 L29.5 288 H12.5 Z" fill="#141C2B" />
          <path d="M14 245 H22 L21.5 288 H15 Z" fill="#222E44" stroke="none" />
          <rect x="12" y="287" width="18" height="4" fill="#D4B06A" />

          {/* Fountain pen nib */}
          <path d="M13 291 H29 L31 306 L21 347 L11 306 Z" fill="#E2C37E" stroke="#6E5422" />
          <path d="M13 291 H21 V347 L11 306 Z" fill="#D1AE65" stroke="none" />
          {/* Nib slit & breather hole */}
          <line x1="21" y1="312" x2="21" y2="347" stroke="#141C2B" strokeWidth="0.9" />
          <circle cx="21" cy="312" r="2.1" fill="#141C2B" stroke="none" />
          {/* Ink tip accent */}
          <path d="M19.8 342 L21 347 L22.2 342 Z" fill="#2C4A8F" stroke="none" />
        </g>
        <text
          transform="translate(23 145) rotate(-90)"
          fill="#D4B06A"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="8.5"
          letterSpacing="2"
        >
          AIHN · INK
        </text>
      </svg>
    </div>
  );
}
