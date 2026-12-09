import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { paths } from "@/routes/paths";
import { LottieIllustration } from "@/shared/ui/lottie/LottieIllustration";
import styles from "./RoadmapCelebration.module.css";

const PALETTE = [
  "#1A2036",
  "#B86B2B",
  "#2E6E8E",
  "#7A4F8C",
  "#2F7D57",
  "#C85A32",
  "#D49A3A",
];

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  birthMs: number;
  lifeMs: number;
};

const BURSTS = [
  { delayMs: 0, xRatio: 0.28, yRatio: 0.34 },
  { delayMs: 320, xRatio: 0.72, yRatio: 0.3 },
  { delayMs: 680, xRatio: 0.5, yRatio: 0.24 },
] as const;

const TOTAL_DURATION_MS = 2400;

export function RoadmapFireworks({ burstKey }: { burstKey: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (burstKey <= 0 || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particles: Particle[] = [];
    for (const burst of BURSTS) {
      const originX = width * burst.xRatio;
      const originY = height * burst.yRatio;
      const count = 34;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + ((i % 3) - 1) * 0.08;
        const speed = 2.2 + ((i * 7) % 10) * 0.38;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          size: 2.5 + (i % 3),
          color: PALETTE[(i + burst.delayMs) % PALETTE.length]!,
          birthMs: burst.delayMs,
          lifeMs: 1150 + (i % 4) * 140,
        });
      }
    }

    let frameId = 0;
    let startTime: number | null = null;
    let lastTime: number | null = null;

    const render = (now: number) => {
      if (startTime === null) startTime = now;
      if (lastTime === null) lastTime = now;
      const elapsed = now - startTime;
      const dt = Math.min((now - lastTime) / 16.67, 2.5);
      lastTime = now;

      context.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (elapsed < p.birthMs) continue;
        const age = elapsed - p.birthMs;
        if (age >= p.lifeMs) continue;
        p.vx *= Math.pow(0.982, dt);
        p.vy = p.vy * Math.pow(0.982, dt) + 0.065 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.max(0, 1 - age / p.lifeMs);
        context.globalAlpha = alpha;
        context.fillStyle = p.color;
        context.beginPath();
        context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      if (elapsed < TOTAL_DURATION_MS) {
        frameId = window.requestAnimationFrame(render);
      } else {
        context.clearRect(0, 0, width, height);
      }
    };

    frameId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frameId);
      context.clearRect(0, 0, width, height);
    };
  }, [burstKey]);

  if (burstKey <= 0) return null;
  return (
    <canvas
      ref={canvasRef}
      className={styles.fireworks}
      data-roadmap-fireworks={burstKey}
      aria-hidden="true"
    />
  );
}

export function RoadmapCompletionCard({
  title,
  completed,
  total,
}: {
  title: string;
  completed: number;
  total: number;
}) {
  return (
    <section
      className={styles.card}
      aria-label={`Hoàn thành lộ trình ${title}`}
      role="status"
    >
      <div className={styles.header}>
        <LottieIllustration kind="complete" size={48} />
        <div>
          <p className={styles.eyebrow}>
            Hoàn thành 100% lộ trình · {completed}/{total} nhiệm vụ
          </p>
          <h3 className={styles.title}>
            Chúc mừng! Bạn đã hoàn thành lộ trình {title}
          </h3>
        </div>
      </div>
      <p className={styles.copy}>
        Toàn bộ minh chứng đã được lưu. Bạn có thể nhờ Hỏi AIHN nhận xét kết quả rèn luyện, khám phá thêm nghề phù hợp khác, hoặc làm lại trắc nghiệm Holland để kiểm tra sự thay đổi sở thích.
      </p>
      <div className={styles.actions}>
        <Link className={`btn btn-primary ${styles.primaryAction}`} to={paths.advisor}>
          Nhờ Hỏi AIHN nhận xét
        </Link>
        <Link className={`btn btn-secondary ${styles.secondaryAction}`} to={paths.recommendations}>
          Khám phá nghề khác
        </Link>
        <Link className={`btn btn-secondary ${styles.secondaryAction}`} to={paths.assessment}>
          Làm lại trắc nghiệm
        </Link>
      </div>
    </section>
  );
}
