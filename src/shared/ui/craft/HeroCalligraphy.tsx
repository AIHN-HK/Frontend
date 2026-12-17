/**
 * Hand-lettered calligraphy lockup for the Hero, echoing the exact visual hierarchy
 * of "Three little bags" + twin hand-drawn knots flanking the creator line.
 */
export function HeroCalligraphy() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
      <h1
        style={{
          margin: 0,
          textAlign: 'center',
          fontFamily: "'Playpen Sans', 'Caveat', 'Gabarito', cursive",
          fontSize: 'clamp(2.35rem, 4.4vw, 3.65rem)',
          fontWeight: 700,
          lineHeight: 1.12,
          letterSpacing: '-0.02em',
          color: '#111622',
        }}
      >
        <span style={{ display: 'block' }}>Hiểu mình trước,</span>
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
          <span>chọn nghề sau</span>
          <svg
            viewBox="0 0 280 18"
            width="230"
            height="15"
            fill="none"
            aria-hidden="true"
            style={{ marginTop: '4px', overflow: 'visible' }}
          >
            <path
              d="M4 11C58 4 128 3 196 8C228 10 256 7 276 5"
              stroke="#0000FF"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </h1>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '14px',
          marginTop: '2px',
        }}
      >
        <svg viewBox="0 0 56 44" width="46" height="36" fill="none" aria-hidden="true">
          <path
            d="M48 25C36 25 32 14 23 15C15 16 14 28 23 30C31 32 34 21 25 14C17 8 7 14 8 23C9 31 18 35 28 31C35 28 40 25 48 25Z"
            stroke="#111622"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 15L5 11M11 29L6 34"
            stroke="#111622"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>

        <span
          style={{
            fontFamily: "'Gabarito', 'Be Vietnam Pro', sans-serif",
            fontSize: '1.15rem',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: '#202A40',
          }}
        >
          AIHN Career
        </span>

        <svg viewBox="0 0 56 44" width="46" height="36" fill="none" aria-hidden="true">
          <path
            d="M8 25C20 25 24 14 33 15C41 16 42 28 33 30C25 32 22 21 31 14C39 8 49 14 48 23C47 31 38 35 28 31C21 28 16 25 8 25Z"
            stroke="#111622"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M45 15L51 11M45 29L50 34"
            stroke="#111622"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
