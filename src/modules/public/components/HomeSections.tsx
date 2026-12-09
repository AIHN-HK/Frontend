import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { useSession } from '@/shared/session/session';
import heroImg from '@/assets/aihn/hero-students-study.jpg';
import studyImg from '@/assets/aihn/method-career-choices.jpg';
import codeImg from '@/assets/aihn/career-software-code.jpg';
import designImg from '@/assets/aihn/career-ux-whiteboard.jpg';
import dataImg from '@/assets/aihn/technical-blueprint-design.jpg';
import styles from '../pages/HomePage.module.css';

const RIASEC_GROUPS = [
  { key: 'R', name: 'Thực tế', color: 'var(--r)', score: 42 },
  { key: 'I', name: 'Nghiên cứu', color: 'var(--i)', score: 92 },
  { key: 'A', name: 'Nghệ thuật', color: 'var(--a)', score: 84 },
  { key: 'S', name: 'Xã hội', color: 'var(--s)', score: 73 },
  { key: 'E', name: 'Quản lý', color: 'var(--e)', score: 56 },
  { key: 'C', name: 'Nghiệp vụ', color: 'var(--c)', score: 31 },
];

const GALLERY_CAREERS = [
  {
    id: 'software-engineer',
    dim: 'I',
    group: 'I · NGHIÊN CỨU',
    title: 'Kỹ sư phần mềm',
    desc: 'Xây dựng phần mềm và giải quyết vấn đề bằng công nghệ.',
    img: codeImg,
  },
  {
    id: 'ux-designer',
    dim: 'A',
    group: 'A · NGHỆ THUẬT',
    title: 'Thiết kế trải nghiệm',
    desc: 'Tìm hiểu người dùng và tạo trải nghiệm dễ sử dụng.',
    img: designImg,
  },
  {
    id: 'data-analyst',
    dim: 'C',
    group: 'I / C · DỮ LIỆU',
    title: 'Phân tích dữ liệu',
    desc: 'Khám phá quy luật và hỗ trợ quyết định từ dữ liệu.',
    img: dataImg,
  },
] as const;

const RADAR_DEFAULT = 'M150 90L225 91L207 168L150 209L112 157L112 113Z';
const RADAR_YES = 'M150 90L237 85L207 168L150 209L112 157L112 113Z';
const RADAR_NO = 'M150 90L173 122L207 168L150 209L112 157L112 113Z';

export function HomeHero() {
  const { status } = useSession();
  const isAuthenticated = status === 'authenticated';
  const primaryTo = isAuthenticated ? paths.dashboard : paths.assessment;
  const primaryLabel = isAuthenticated ? 'Về trang của tôi →' : 'Bắt đầu trắc nghiệm ↗';

  return (
    <section className={styles['editorial-hero']} data-travel="0">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>01 — Sổ tay hướng nghiệp / THPT</div>
          <h1>
            Hiểu mình trước,
            <br />
            <em className={styles['ink-emphasis']}>
              khi chọn đường.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="hero-ink" className={styles['ed-line']} d="M2 8 Q118 1 238 7" />
              </svg>
            </em>
          </h1>
          <p>Nhìn lại điều bạn thích, khám phá thế giới nghề nghiệp và tìm một bước để bắt đầu.</p>
          <div className={styles['ed-actions']}>
            <Link className={`${styles.btn} ${styles['btn-hero']}`} to={primaryTo}>
              {primaryLabel}
            </Link>
            <a className={styles.textlink} href="#method">
              AIHN hoạt động thế nào? ↓
            </a>
          </div>
          <p className={styles['hero-trust']}>
            Dựa trên mô hình Holland RIASEC · 36 câu (~3–5 phút) · Miễn phí, không cần tài khoản
          </p>
        </div>
        <div className={styles['hero-img']}>
          <div className={styles.photo}>
            <img src={heroImg} alt="Học sinh THPT cùng học tập và tìm hiểu định hướng nghề nghiệp" />
          </div>
          <div className={styles['photo-caption']}>
            <span>FIG. 01 — HỌC HỎI &amp; KHÁM PHÁ</span>
            <span>ẢNH MINH HỌA</span>
          </div>
        </div>
      </div>
      <div className={styles['ed-strip']}>
        <div>
          <strong>HOLLAND / RIASEC</strong>
          <span>36 câu Có / Không (~3–5 phút)</span>
        </div>
        <div>
          <strong>KHÁM PHÁ NGHỀ</strong>
          <span>Đối chiếu sở thích &amp; kỹ năng</span>
        </div>
        <div>
          <strong>LỘ TRÌNH CÁ NHÂN</strong>
          <span>Chia bước học vừa sức cho THPT</span>
        </div>
      </div>
    </section>
  );
}

export function HomeMethod() {
  const rows = [
    { num: '01', title: 'Hiểu mình', desc: 'Nhận ra những hoạt động và cách làm việc bạn yêu thích.', to: paths.assessment },
    { num: '02', title: 'Hiểu nghề', desc: 'Tìm hiểu những nghề gần với sở thích và kỹ năng của bạn.', to: paths.careers },
    { num: '03', title: 'Thử từng bước', desc: 'Chọn điều cần học và xây dựng lộ trình vừa sức.', to: paths.roadmap },
  ];

  return (
    <section className={styles['ed-section']} id="method" data-travel="1">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>02 / PHƯƠNG PHÁP</div>
          <h2>
            Chọn nghề cũng
            <br />
            cần{' '}
            <em className={styles['ink-emphasis']}>
              hiểu lý do.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="method-ink" className={styles['ed-line']} d="M2 8 Q115 1 238 7" />
              </svg>
            </em>
          </h2>
          <div className={styles['ed-photo']}>
            <div className={styles.photo}>
              <img src={studyImg} alt="Học sinh học tập cùng nhau" loading="lazy" decoding="async" />
            </div>
          </div>
        </div>
        <div className={styles['ed-rows']}>
          {rows.map(row => (
            <Link key={row.num} to={row.to} className={styles['ed-row']}>
              <span className={styles.num}>{row.num}</span>
              <div>
                <h3>{row.title}</h3>
                <p>{row.desc}</p>
              </div>
              <span>↗</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeDemoQuiz() {
  const [choice, setChoice] = useState<boolean | null>(null);
  const radarRef = useRef<SVGPathElement>(null);

  const handleSelect = (yes: boolean, buttonEl: HTMLButtonElement) => {
    setChoice(yes);
    const path = radarRef.current;
    if (path) {
      path.setAttribute('d', yes ? RADAR_YES : RADAR_NO);
      path.dataset.interacted = 'true';
      const len = path.getTotalLength();
      path.getAnimations().forEach(a => a.cancel());
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = '0';
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' });
      }
    }
    const inkPath = buttonEl.querySelector<SVGPathElement>(`.${styles['answer-ink']}`);
    if (inkPath) {
      const len = inkPath.getTotalLength();
      inkPath.getAnimations().forEach(a => a.cancel());
      inkPath.style.strokeDasharray = String(len);
      inkPath.style.strokeDashoffset = '0';
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        inkPath.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 600, easing: 'ease-out' });
      }
      window.dispatchEvent(new CustomEvent('aihn:answer-ink', { detail: { path: inkPath } }));
    }
  };

  return (
    <section className={`${styles['ed-section']} ${styles.alt} ${styles['ed-warm-quiz']}`} data-travel="2">
      <div className={styles['ed-inner']}>
        <div className={styles.eyebrow}>03 / THỬ TRẢI NGHIỆM</div>
        <h2>
          Một câu hỏi nhỏ.
          <br />
          <em className={styles['ink-emphasis']}>
            Một bước hiểu mình hơn.
            <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
              <path id="quiz-ink" className={styles['ed-line']} d="M2 9 Q125 2 238 6" />
            </svg>
          </em>
        </h2>
        <div className={styles['ed-split']}>
          <div className={styles['ed-quiz']}>
            <div className={styles.num}>HOLLAND / CÂU HỎI MINH HỌA</div>
            <h3>Bạn thích phân tích dữ liệu để tìm quy luật?</h3>
            <button
              type="button"
              className={styles['ed-answer']}
              aria-pressed={choice === true}
              onClick={e => handleSelect(true, e.currentTarget)}
            >
              <span>Có, mình thích.</span>
              <span className={styles['answer-marker']}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path className={`${styles['ed-line']} ${styles['answer-ink']}`} d="M4 12 L9 17 L20 6" />
                </svg>
                <span>01</span>
              </span>
            </button>
            <button
              type="button"
              className={styles['ed-answer']}
              aria-pressed={choice === false}
              onClick={e => handleSelect(false, e.currentTarget)}
            >
              <span>Không, mình không thích.</span>
              <span className={styles['answer-marker']}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path className={`${styles['ed-line']} ${styles['answer-ink']}`} d="M4 12 L9 17 L20 6" />
                </svg>
                <span>02</span>
              </span>
            </button>
            <div className={styles.note}>Câu trả lời minh họa · Không được lưu.</div>
          </div>
          <div>
            <svg className={styles['ed-radar']} viewBox="0 0 300 270" role="img" aria-label="Biểu đồ radar RIASEC minh họa">
              <g fill="none" stroke="var(--line)">
                {[1, 0.75, 0.5, 0.25].map(f => {
                  const pts = Array.from({ length: 6 }, (_, i) => {
                    const a = -Math.PI / 2 + (i * Math.PI) / 3;
                    return `${150 + f * 100 * Math.cos(a)},${135 + f * 100 * Math.sin(a)}`;
                  }).join(' ');
                  return <polygon key={f} points={pts} />;
                })}
                {Array.from({ length: 6 }, (_, i) => {
                  const a = -Math.PI / 2 + (i * Math.PI) / 3;
                  return <path key={i} d={`M150 135L${150 + 100 * Math.cos(a)} ${135 + 100 * Math.sin(a)}`} />;
                })}
              </g>
              <path
                ref={radarRef}
                id="demo-radar"
                className={`${styles['ed-line']} ${styles['ed-drawing']}`}
                style={{ stroke: 'var(--highlight)', fill: 'var(--highlight-soft)' }}
                d={RADAR_DEFAULT}
              />
              <g fontFamily="var(--font-family-mono)" fontSize="13" fill="var(--ink)" textAnchor="middle">
                <text x="150" y="22">R</text>
                <text x="250" y="80">I</text>
                <text x="250" y="192">A</text>
                <text x="150" y="257">S</text>
                <text x="50" y="192">E</text>
                <text x="50" y="80">C</text>
              </g>
            </svg>
            <p className={styles['demo-note']}>
              {choice === true
                ? 'Nhóm Nghiên cứu (I) tăng trong ví dụ minh họa.'
                : choice === false
                  ? 'Biểu đồ đã cập nhật lựa chọn minh họa.'
                  : 'Sáu nhóm sở thích — dữ liệu minh họa'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeRiasec() {
  return (
    <section className={styles['ed-section']} data-travel="3" aria-label="Ví dụ kết quả RIASEC">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>04 / KẾT QUẢ RIASEC</div>
          <h2>
            Một góc nhìn
            <br />
            để{' '}
            <em className={styles['ink-emphasis']}>
              hiểu mình hơn.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="riasec-ink" className={styles['ed-line']} d="M2 7 Q105 2 238 8" />
              </svg>
            </em>
          </h2>
          <p>
            RIASEC giúp bạn gọi tên những điều mình thích. Đây là điểm bắt đầu để tìm hiểu, không phải giới hạn lựa chọn nghề.
          </p>
          <div className={styles['ed-actions']}>
            <Link className={styles.textlink} to={paths.assessment}>
              Làm bài trắc nghiệm ↗
            </Link>
          </div>
        </div>
        <div className={styles['ed-rules']}>
          {RIASEC_GROUPS.map(g => (
            <div key={g.key} className={styles.barrow}>
              <span>
                <i
                  aria-hidden="true"
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    background: g.color,
                    marginRight: 6,
                    verticalAlign: 'middle',
                  }}
                />
                <b style={{ color: 'var(--ink)' }}>{g.key}</b> · {g.name}
              </span>
              <div className={styles.progress}>
                <i style={{ width: `${g.score}%`, background: g.color }} />
              </div>
              <b>{g.score}</b>
            </div>
          ))}
          <p className={styles.notice}>Dữ liệu minh họa · Không phải kết quả của bạn.</p>
        </div>
      </div>
    </section>
  );
}

export function HomeMatches() {
  return (
    <section className={styles['ed-section']} data-travel="4" aria-label="Thế giới nghề nghiệp">
      <div className={styles['ed-inner']}>
        <div className={styles.sectionhead}>
          <div>
            <div className={styles.eyebrow}>05 / THẾ GIỚI NGHỀ NGHIỆP</div>
            <h2>
              Có nhiều hướng{' '}
              <em className={styles['ink-emphasis']}>
                đáng để thử.
                <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                  <path id="careers-ink" className={styles['ed-line']} d="M2 8 Q120 1 238 7" />
                </svg>
              </em>
            </h2>
          </div>
          <Link to={paths.careers} className={styles.textlink}>
            Khám phá danh mục ↗
          </Link>
        </div>
        <div className={styles['ed-gallery']}>
          {GALLERY_CAREERS.map(career => (
            <article key={career.id}>
              <Link to={paths.careers} className={styles['gallery-card']}>
                <div className={styles.photo}>
                  <img src={career.img} alt={career.title} loading="lazy" decoding="async" />
                </div>
                <span className={styles['gallery-chip']} data-dim={career.dim}>
                  {career.group}
                </span>
                <div className={styles['gallery-title-row']}>
                  <h3>{career.title}</h3>
                  <span className={styles['gallery-arrow']} aria-hidden="true">↗</span>
                </div>
                <p>{career.desc}</p>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeRoadmap() {
  return (
    <section className={`${styles['ed-section']} ${styles.alt}`} data-travel="5" aria-label="Ví dụ lộ trình phát triển">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>06 / KỸ NĂNG &amp; LỘ TRÌNH</div>
          <h2>
            Biết mình cần
            <br />
            <em className={styles['ink-emphasis']}>
              học thêm gì.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="roadmap-ink" className={styles['ed-line']} d="M2 8 Q118 2 238 7" />
              </svg>
            </em>
          </h2>
          <p>Nhìn rõ khoảng cách kỹ năng và chia việc học thành những bước vừa sức.</p>
          <div className={styles['ed-actions']}>
            <Link to={paths.roadmap} className={styles.textlink}>
              Xem lộ trình của bạn ↗
            </Link>
          </div>
        </div>
        <div>
          <svg className={styles['ed-illustration']} viewBox="0 0 440 240" aria-label="Đường lộ trình minh họa">
            <path
              className={`${styles['ed-line']} ${styles['ed-drawing']}`}
              id="road-line"
              d="M24 190C90 190 85 141 144 141S218 92 273 92S345 44 412 44"
            />
            <g fill="#faf9f6" stroke="#2c4a8f" strokeWidth="1.5">
              <circle cx="24" cy="190" r="5" />
              <circle cx="144" cy="141" r="5" />
              <circle cx="273" cy="92" r="5" />
              <circle cx="412" cy="44" r="5" />
            </g>
            <g fontFamily="var(--font-family-mono)" fontSize="12" fill="#141c2b">
              <text x="12" y="214">Bắt đầu</text>
              <text x="116" y="165">Học hỏi</text>
              <text x="240" y="116">Thực hành</text>
              <text x="353" y="26">Tiến bộ</text>
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}

export function HomeAdvisor() {
  return (
    <section className={styles['ed-section']} data-travel="6" aria-label="Trợ lý tư vấn AIHN">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>07 / HỎI AIHN</div>
          <h2>
            Có những câu hỏi
            <br />
            cần được{' '}
            <em className={styles['ink-emphasis']}>
              trò chuyện.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="advisor-ink" className={styles['ed-line']} d="M2 9 Q115 2 238 7" />
              </svg>
            </em>
          </h2>
          <p>Gỡ rối những điều bạn còn phân vân về học tập và chọn nghề.</p>
          <div className={styles['ed-actions']}>
            <Link to={paths.advisor} className={styles.btn}>
              Hỏi AIHN ↗
            </Link>
          </div>
        </div>
        <div className={styles['ed-quiz']}>
          <div className={styles.num}>HỘI THOẠI MINH HỌA</div>
          <p className={styles['advisor-question']}>Mình chưa biết nên chọn ngành nào.</p>
          <p className={styles['advisor-answer']}>
            Hãy bắt đầu từ những hoạt động bạn thích. Bạn thường tò mò về điều gì khi học hoặc làm một dự án?
          </p>
          <div className={styles.notice}>Ví dụ giao diện · Không phải phản hồi AI thật.</div>
        </div>
      </div>
    </section>
  );
}

export function HomeFinalCta() {
  return (
    <section className={`${styles['ed-section']} ${styles['ed-close']} ${styles.alt}`} data-travel="7">
      <div className={styles['ed-split']}>
        <div>
          <div className={styles.eyebrow}>08 / BƯỚC TIẾP THEO</div>
          <h2>
            Tự viết nên
            <br />
            <em className={styles['ink-emphasis']}>
              tương lai của bạn.
              <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true">
                <path id="final-ink" className={styles['ed-line']} d="M2 9 Q108 1 238 7" />
              </svg>
            </em>
          </h2>
        </div>
        <div>
          <p>Bạn không cần quyết định mọi thứ ngay hôm nay. Hãy bắt đầu bằng một bước nhỏ.</p>
          <div className={styles['ed-actions']}>
            <Link className={styles.btn} to={paths.assessment}>
              Bắt đầu hành trình ↗
            </Link>
            <Link className={styles.textlink} to={paths.careers}>
              Tìm hiểu nghề
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeFooter() {
  const svgRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    const fitViewBox = () => {
      const svg = svgRef.current;
      const text = textRef.current;
      if (!svg || !text) return;
      const box = text.getBBox();
      if (box.width > 0 && box.height > 0) {
        svg.setAttribute(
          'viewBox',
          `${box.x.toFixed(2)} ${box.y.toFixed(2)} ${box.width.toFixed(2)} ${box.height.toFixed(2)}`,
        );
      }
    };
    fitViewBox();
    void document.fonts?.ready.then(fitViewBox);
  }, []);

  return (
    <footer className={styles.footer}>
      <svg
        ref={svgRef}
        className={styles.wordmark}
        viewBox="0 0 770 110"
        preserveAspectRatio="xMinYMid meet"
        role="img"
        aria-label="AIHN Career"
      >
        <text
          ref={textRef}
          x="0"
          y="98"
          fontFamily="var(--font-family-editorial)"
          fontSize="112"
          fontWeight="400"
        >
          <tspan fill="var(--on-dark)">AIHN CAREER</tspan>
          <tspan fill="var(--spot)">.</tspan>
        </text>
      </svg>
      <div className={styles['footer-inner']}>
        <div className={styles['footer-brand']}>
          <strong>AIHN Career · Khám phá theo cách của bạn</strong>
          <span>Đồ án tốt nghiệp · Ngành Công nghệ Thông tin · © 2026</span>
        </div>
        <div className={styles['footer-right']}>
          <nav className={styles['footer-links']} aria-label="Liên kết chân trang">
            <Link to={paths.assessment}>Trắc nghiệm</Link>
            <Link to={paths.careers}>Nghề nghiệp</Link>
            <Link to={paths.about}>Về AIHN</Link>
            <Link to={paths.advisor}>Hỏi AIHN</Link>
          </nav>
          <p className={styles['footer-note']}>
            Không cần tài khoản · Lưu tạm 24 giờ · Kết quả chỉ để tham khảo
          </p>
        </div>
      </div>
    </footer>
  );
}
