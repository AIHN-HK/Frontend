import { useId, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { radarCodes, radarVertices } from './radar.model';
import type { RadarValues } from './radar.model';
import styles from './RadarChart.module.css';

const full: RadarValues = { R: 100, I: 100, A: 100, S: 100, E: 100, C: 100 };
const labels = [[75, 12], [133, 43], [133, 108], [75, 138], [17, 108], [17, 43]] as const;

export function RadarChart({
  values,
  label = 'Biểu đồ mức yêu thích theo 6 nhóm RIASEC',
  showPartial = false,
}: {
  values: RadarValues;
  label?: string;
  showPartial?: boolean;
}) {
  const title = useId();
  const description = useId();
  const complete = radarCodes.every(code => values[code] !== null);
  const shape = useRef<SVGPolygonElement>(null);
  const points = complete ? radarVertices(values) : null;
  const observed = showPartial ? radarVertices(values).split(' ') : [];
  const hasAnswers = radarCodes.some(code => values[code] !== null);

  // Build a partial polygon connecting answered axes (with 0 at unanswered axes) for subtle ~20% fill
  const partialFillPoints =
    showPartial && !complete && hasAnswers
      ? radarVertices({
          R: values.R ?? 0,
          I: values.I ?? 0,
          A: values.A ?? 0,
          S: values.S ?? 0,
          E: values.E ?? 0,
          C: values.C ?? 0,
        })
      : null;

  useLayoutEffect(() => {
    const node = shape.current;
    if (!node || points === null) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      let tween: gsap.core.Tween | undefined;
      let started = false;
      const start = () => {
        if (started) return;
        started = true;
        tween = gsap.fromTo(
          node,
          { attr: { points: Array(6).fill('75,75').join(' ') } },
          { attr: { points }, duration: 0.45, ease: 'power2.out' },
        );
      };
      const observer = typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
              observer?.disconnect();
              start();
            }
          });
      if (observer) observer.observe(node);
      else start();
      return () => {
        observer?.disconnect();
        tween?.kill();
        node.setAttribute('points', points);
      };
    }, shape);
    return () => {
      media.revert();
      node.setAttribute('points', points);
    };
  }, [points]);

  return (
    <figure className={styles.radar}>
      <svg viewBox="0 0 150 150" role="img" aria-labelledby={title} aria-describedby={description}>
        <title id={title}>{label}</title>
        <desc id={description}>
          {radarCodes
            .map(code => `${code}: ${values[code] === null ? 'không có dữ liệu' : `${Math.round(values[code]!)}%`}`)
            .join('; ')}
          . Không phải xác suất thành công nghề nghiệp.
        </desc>
        <g fill="none" stroke="var(--line, #E3D8C6)">
          {[1, 0.75, 0.5, 0.25].map(scale => (
            <polygon key={scale} points={radarVertices(full, 50 * scale)} />
          ))}
          {radarCodes.map((code, index) => (
            <line
              key={code}
              x1="75"
              y1="75"
              x2={75 + Math.cos(-Math.PI / 2 + (index * Math.PI) / 3) * 50}
              y2={75 + Math.sin(-Math.PI / 2 + (index * Math.PI) / 3) * 50}
            />
          ))}
        </g>
        {partialFillPoints && (
          <polygon
            points={partialFillPoints}
            fill="var(--highlight-soft, rgba(233, 168, 32, 0.18))"
            stroke="var(--highlight, #E9A820)"
            strokeWidth="1.2"
            strokeOpacity="0.65"
          />
        )}
        {points && (
          <polygon
            ref={shape}
            data-radar-values=""
            points={points}
            fill="var(--highlight-soft, rgba(233, 168, 32, 0.18))"
            stroke="var(--accent, #2B3F8C)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {radarCodes.map((code, index) => {
          const traitColor = `var(--${code.toLowerCase()}, #2B3F8C)`;
          const point = observed[index];
          if (showPartial && values[code] !== null && point) {
            const [cx, cy] = point.split(',').map(Number);
            return (
              <g key={code} fill={traitColor} stroke={traitColor}>
                {!complete && <line x1="75" y1="75" x2={cx} y2={cy} strokeWidth="1.4" opacity="0.7" />}
                <circle data-radar-observed={code} cx={cx} cy={cy} r="2.6" strokeWidth="1" />
              </g>
            );
          }
          return null;
        })}
        {radarCodes.map((code, index) => (
          <text
            key={code}
            x={labels[index]![0]}
            y={labels[index]![1]}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={`var(--${code.toLowerCase()}, #1A2036)`}
            fontFamily="var(--font-family-mono)"
            fontSize="11"
            fontWeight="600"
          >
            {code}
          </text>
        ))}
      </svg>
      <figcaption>
        {complete
          ? 'Mức yêu thích theo từng nhóm (%)'
          : showPartial
            ? 'Trả lời thêm để xem hình dạng sở thích của bạn'
            : 'Chưa đủ dữ liệu để vẽ toàn bộ biểu đồ'}
      </figcaption>
    </figure>
  );
}
