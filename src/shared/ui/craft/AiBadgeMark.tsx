import type { SVGProps } from 'react';

/**
 * Playful electric-blue hand-drawn emblem used in the Floating Pill Header,
 * echoing the blue hand-drawn mark in the Three Little Bags nav pill.
 */
export function BrandDoodleIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 28 24"
      width="24"
      height="20"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M5.2 15.8C3.3 13.6 3.1 9.5 5.6 7.1C7.6 5.2 10.6 5.7 12.1 7.4C13.6 5.4 16.9 4.5 19.6 5.9C22.4 7.3 23.6 10.7 22.3 13.8C21.1 16.6 18.1 18.6 14.3 18.7C10.8 18.8 7.3 18.1 5.2 15.8Z"
        stroke="#0000FF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.6 10.6C9.9 10.2 10.5 10.2 10.8 10.6M15.8 10.4C16.1 10 16.7 10 17 10.4"
        stroke="#0000FF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M11.1 13.7C12.3 14.8 14.3 14.8 15.6 13.6"
        stroke="#0000FF"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M21.8 6.4L24.5 4.2M23.2 10.2L25.9 9.7"
        stroke="#0000FF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Spinning 6-color RIASEC craft rosette for the minimal footer.
 */
export function RiasecSpinnerEmblem({ size = 72 }: { size?: number }) {
  const petals = [
    { color: '#B5651D', angle: 0 },
    { color: '#2F6F8F', angle: 60 },
    { color: '#8E4A8E', angle: 120 },
    { color: '#3E8E6A', angle: 180 },
    { color: '#C2543A', angle: 240 },
    { color: '#202A40', angle: 300 },
  ];

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
    >
      {petals.map((petal) => (
        <g key={petal.angle} transform={`rotate(${petal.angle} 50 50)`}>
          <ellipse
            cx="50"
            cy="24"
            rx="10"
            ry="17"
            fill={petal.color}
            fillOpacity="0.9"
          />
        </g>
      ))}
      <circle cx="50" cy="50" r="10" fill="#FFFFFF" stroke="#202A40" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="3.5" fill="#0000FF" />
    </svg>
  );
}
