import { useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router';
import { paths } from '@/routes/paths';
import { useSession } from '@/shared/session/session';
import { guestAssessmentStore, useHasCompletedAssessment } from '@/modules/assessment';
import { HeroCalligraphy } from '@/shared/ui/craft/HeroCalligraphy';
import { IsometricCompassArt } from '@/shared/ui/craft/IsometricCompassArt';
import { RiasecSpinnerEmblem } from '@/shared/ui/craft/AiBadgeMark';

import compassImg from '@/assets/craft/hero-compass.jpg';
import notebookRollImg from '@/assets/craft/hero-notebook-roll.jpg';
import aihnCharmImg from '@/assets/craft/hero-aihn-charm.jpg';
import sketchSpreadImg from '@/assets/craft/sketch-collage.jpg';
import sketchCompassImg from '@/assets/craft/sketch-compass.jpg';
import sketchNotebookImg from '@/assets/craft/sketch-notebook.jpg';
import sketchPouchImg from '@/assets/craft/sketch-pouch.jpg';
import sketchHexagonImg from '@/assets/craft/sketch-hexagon.jpg';
import swatchR from '@/assets/craft/swatch-r.jpg';
import swatchI from '@/assets/craft/swatch-i.jpg';
import swatchA from '@/assets/craft/swatch-a.jpg';
import swatchS from '@/assets/craft/swatch-s.jpg';
import swatchE from '@/assets/craft/swatch-e.jpg';
import swatchC from '@/assets/craft/swatch-c.jpg';
import workbenchImg from '@/assets/craft/studio-workbench.jpg';
import chatMomentImg from '@/assets/craft/studio-chat-moment.jpg';
import studyDeskImg from '@/assets/craft/studio-study-desk.jpg';

import polaroidLibImg from '@/assets/aihn/study-group-library.jpg';
import polaroidDesignImg from '@/assets/aihn/career-ux-whiteboard.jpg';
import polaroidCodeImg from '@/assets/aihn/career-software-code.jpg';

import styles from '../pages/HomePage.module.css';

const RIASEC_SWATCHES = [
  {
    code: 'R',
    name: 'Thực tế',
    arcLabel: 'R · THỰC TẾ',
    img: swatchR,
    desc: 'Thích thao tác với vật thật, công cụ, máy móc, kỹ thuật hoặc hoạt động vận động ngoài trời.',
    sample: 'Bạn thích tự tay lắp ráp hoặc sửa chữa đồ dùng?',
  },
  {
    code: 'I',
    name: 'Nghiên cứu',
    arcLabel: 'I · NGHIÊN CỨU',
    img: swatchI,
    desc: 'Tò mò trước quy luật tự nhiên, thích phân tích dữ liệu, lập luận khoa học và tìm lời giải.',
    sample: 'Bạn thích tìm hiểu nguyên lý đằng sau một hiện tượng?',
  },
  {
    code: 'A',
    name: 'Nghệ thuật',
    arcLabel: 'A · NGHỆ THUẬT',
    img: swatchA,
    desc: 'Giàu trí tưởng tượng, thích sáng tạo nội dung, thiết kế, âm nhạc hoặc thể hiện góc nhìn riêng.',
    sample: 'Bạn thích vẽ, viết hoặc tạo ra sản phẩm mang dấu ấn cá nhân?',
  },
  {
    code: 'S',
    name: 'Xã hội',
    arcLabel: 'S · XÃ HỘI',
    img: swatchS,
    desc: 'Nhạy cảm với cảm xúc người khác, thích lắng nghe, giảng giải, kết nối và hỗ trợ cộng đồng.',
    sample: 'Bạn thấy vui khi giảng bài hoặc giúp bạn bè gỡ rối?',
  },
  {
    code: 'E',
    name: 'Quản lý',
    arcLabel: 'E · QUẢN LÝ',
    img: swatchE,
    desc: 'Chủ động dẫn dắt, thích thuyết phục, tổ chức dự án, khởi xướng ý tưởng và tạo ảnh hưởng.',
    sample: 'Bạn hay xung phong làm nhóm trưởng khi làm việc nhóm?',
  },
  {
    code: 'C',
    name: 'Nghiệp vụ',
    arcLabel: 'C · NGHIỆP VỤ',
    img: swatchC,
    desc: 'Ưa sự ngăn nắp, chính xác, thích hệ thống hóa thông tin, số liệu và quy trình rõ ràng.',
    sample: 'Bạn thích sắp xếp kế hoạch và ghi chép mọi thứ gọn gàng?',
  },
] as const;

const POLAROID_MOMENTS = [
  { img: chatMomentImg, caption: '01 · Hỏi AIHN điều còn băn khoăn', to: paths.advisor },
  { img: studyDeskImg, caption: '02 · Thảo luận ngành cùng bạn', to: paths.careers },
  { img: workbenchImg, caption: '03 · Đọc bản đồ Holland của mình', to: paths.assessment },
  { img: polaroidLibImg, caption: '04 · Tìm hiểu tài liệu đại học', to: paths.careers },
  { img: polaroidDesignImg, caption: '05 · Thiết kế & sáng tạo', to: `${paths.careers}?code=A` },
  { img: polaroidCodeImg, caption: '06 · Công nghệ & nghiên cứu', to: `${paths.careers}?code=I` },
] as const;

function useHomeDestination() {
  const { status } = useSession();
  const { hasCompleted, latestAttempt } = useHasCompletedAssessment();
  const guestDraft = useSyncExternalStore(guestAssessmentStore.subscribe, guestAssessmentStore.read);
  const guestResult = guestDraft?.result ?? null;

  if (status === 'authenticated') {
    if (hasCompleted) {
      return {
        primaryTo: paths.advisor,
        primaryLabel: 'Trò chuyện với AIHN',
        secondaryTo: latestAttempt ? paths.assessmentResult(latestAttempt.attemptId) : paths.assessment,
        secondaryLabel: latestAttempt ? `Xem kết quả Holland gần nhất` : 'Xem trắc nghiệm',
        advisorTarget: paths.advisor,
      };
    }
    return {
      primaryTo: paths.assessment,
      primaryLabel: 'Làm trắc nghiệm Holland',
      secondaryTo: paths.careers,
      secondaryLabel: 'Tra cứu 923 nghề',
      advisorTarget: paths.assessment,
    };
  }

  if (guestResult) {
    const claimRedirect = `${paths.login}?returnTo=${encodeURIComponent(`${paths.guestAssessmentClaim}?target=advisor`)}`;
    return {
      primaryTo: claimRedirect,
      primaryLabel: `Hỏi AIHN về mã ${guestResult.topCode}`,
      secondaryTo: paths.guestAssessmentResult,
      secondaryLabel: 'Xem lại kết quả tạm',
      advisorTarget: claimRedirect,
    };
  }

  return {
    primaryTo: paths.assessment,
    primaryLabel: 'Làm trắc nghiệm Holland',
    secondaryTo: `${paths.login}?returnTo=${encodeURIComponent(paths.advisor)}`,
    secondaryLabel: 'Đã có tài khoản? Hỏi AIHN',
    advisorTarget: paths.assessment,
  };
}

export function HomeHero() {
  const dest = useHomeDestination();

  return (
    <section className={styles.hero} data-hero-stage="">
      <div className={styles.heroStage}>
        <div className={styles.objTop} data-hero-float="" data-hero-parallax="-8">
          <img src={compassImg} alt="La bàn Holland thủ công bằng da kem và đồng thau" />
        </div>

        <div className={styles.objLeft} data-hero-float="" data-hero-parallax="12">
          <img src={notebookRollImg} alt="Cuộn sổ tay giấy thủ công và bút chì gỗ" />
        </div>

        <div className={styles.objRight} data-hero-float="" data-hero-parallax="10">
          <img src={aihnCharmImg} alt="Móc khóa hộp trò chuyện cố vấn AIHN bằng da khâu tay" />
        </div>

        <div className={styles.heroTitleLockup}>
          <HeroCalligraphy />
        </div>
      </div>

      <div className={styles.narrativeCol}>
        <p>
          Chọn ngành ở tuổi 17 không cần phải là một canh bạc. Với AIHN, bạn bắt đầu từ hai việc vừa sức nhất: làm{' '}
          <Link to={paths.assessment} className={styles.inlineLink}>
            trắc nghiệm Holland 36 câu
          </Link>{' '}
          để gọi tên điều mình thích, rồi{' '}
          <Link to={dest.advisorTarget} className={styles.inlineLink}>
            trò chuyện cùng cố vấn AIHN
          </Link>{' '}
          để tháo gỡ từng câu hỏi thật của riêng bạn.
        </p>

        <p>
          Khách ghé thăm có thể làm bài ngay không cần tài khoản, giữ kết quả tạm và đăng nhập bất cứ lúc nào để mang kết quả đó vào trò chuyện cùng AIHN.
        </p>

        <div className={styles.heroActions}>
          <Link to={dest.primaryTo} className={styles.pillBtn}>
            <span>{dest.primaryLabel}</span>
            <span className={styles.pillBtnArrow} aria-hidden="true">→</span>
          </Link>
          <Link to={dest.secondaryTo} className={styles.secondaryTextLink}>
            {dest.secondaryLabel}
          </Link>
        </div>

        <span className={styles.heroMeta}>
          36 câu Holland RIASEC · 923 nghề nghiệp đối chiếu · Dành cho học sinh THPT Việt Nam
        </span>
      </div>
    </section>
  );
}

export function HomeChatPreview() {
  const { status } = useSession();
  const { hasCompleted } = useHasCompletedAssessment();

  const promptTarget = (prompt: string) => {
    const advisorUrl = `${paths.advisor}?prompt=${encodeURIComponent(prompt)}`;
    if (status === 'authenticated') {
      return hasCompleted ? advisorUrl : paths.assessment;
    }
    return `${paths.login}?returnTo=${encodeURIComponent(advisorUrl)}`;
  };

  const quickPrompts = [
    'Giải thích kết quả Holland giúp mình',
    'Mình phân vân giữa 2 ngành học',
    'Chọn tổ hợp môn nào cho hợp?',
  ];

  return (
    <section className={styles.chatFrameSection} aria-label="Xem trước trò chuyện với AIHN" data-reveal="">
      <div className={styles.chatFrameCard}>
        <div className={styles.chatFrameTop}>
          <div className={styles.chatFrameIdentity}>
            <span className={styles.chatFrameAvatar} aria-hidden="true">
              <img src={aihnCharmImg} alt="" />
            </span>
            <div>
              <strong>AIHN Cố vấn hướng nghiệp</strong>
              <span>● Sẵn sàng trò chuyện từ kết quả Holland</span>
            </div>
          </div>
          <span className={styles.chatFrameTag}>I · A · R</span>
        </div>

        <div className={styles.chatMessages}>
          <div className={styles.bubbleStudent}>
            Em thích vẽ với giải Toán nhưng sợ học Kiến trúc vất vả quá, ngoài ra còn hướng nào hợp không ạ?
          </div>
          <div className={styles.bubbleAi}>
            <p>
              Với nhóm <strong>Nghiên cứu (I)</strong> và <strong>Nghệ thuật (A)</strong> nổi trội, bạn hợp những công việc vừa có tư duy cấu trúc vừa tạo ra sản phẩm trực quan.
            </p>
            <p>
              Ngoài Kiến trúc, bạn có thể hỏi mình sâu hơn về <em>Thiết kế trải nghiệm (UX)</em>, <em>Thiết kế công nghiệp</em> hoặc <em>Công nghệ truyền thông</em> — bạn ngại điều gì nhất ở việc học đồ án?
            </p>
          </div>
        </div>

        <div className={styles.chatPromptRow}>
          {quickPrompts.map((prompt) => (
            <Link key={prompt} to={promptTarget(prompt)} className={styles.chatPromptPill}>
              {prompt} ↗
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeNarrativeAndSketch() {
  return (
    <>
      <section className={styles.narrativeSection} data-reveal="">
        <div className={styles.narrativeLead}>
          <p>
            Thay vì bày ra hàng tá bảng biểu phức tạp, AIHN giữ đúng <strong>hai hoạt động cốt lõi</strong>: đầu tiên là bài trắc nghiệm 36 câu nhẹ nhàng, tiếp theo là cuộc trò chuyện 1–1 cùng AIHN dựa trên chính câu chuyện và kết quả của bạn.
          </p>
        </div>
      </section>

      <div className={styles.sketchSpread} data-reveal="">
        <img
          src={sketchSpreadImg}
          alt="Bản phác thảo tay la bàn Holland, sổ tay, túi trò chuyện AIHN và lục giác RIASEC"
          loading="lazy"
          decoding="async"
        />
      </div>

      <section className={styles.narrativeSection} data-reveal="">
        <div className={styles.narrativeLead}>
          <p>
            Kết quả Holland không phải một bản án đóng khung tương lai. Nó giống như tấm bản đồ phác nét đầu tiên — để khi bước vào phòng trò chuyện với AIHN, bạn có sẵn ngôn ngữ để nói về điều mình tò mò, điều mình ngại và ngành học muốn thử sức.
          </p>
        </div>
      </section>
    </>
  );
}

export function HomeHollandChapter() {
  const [selectedCode, setSelectedCode] = useState<(typeof RIASEC_SWATCHES)[number]['code']>('I');
  const [sampleReply, setSampleReply] = useState<Record<string, boolean>>({});
  const currentSwatch = RIASEC_SWATCHES.find((item) => item.code === selectedCode) ?? RIASEC_SWATCHES[1];

  return (
    <section className={styles.chapterSection} aria-labelledby="holland-chapter-title">
      <div className={styles.cutoutRow} data-reveal="">
        <img src={sketchCompassImg} alt="" aria-hidden="true" className={styles.cutoutSketch} loading="lazy" />
        <img src={sketchNotebookImg} alt="" aria-hidden="true" className={styles.cutoutSketch} loading="lazy" />
        <img src={sketchPouchImg} alt="" aria-hidden="true" className={styles.cutoutSketch} loading="lazy" />
        <img src={sketchHexagonImg} alt="" aria-hidden="true" className={styles.cutoutSketch} loading="lazy" />
      </div>

      <div className={styles.blueprintGrid} data-reveal="">
        <div className={styles.lineArtCol}>
          <IsometricCompassArt data-line-art="" />
        </div>

        <div className={styles.swatchesCol}>
          <h2 id="holland-chapter-title" className={styles.handHeading}>
            Sáu nhóm sở thích Holland
          </h2>

          <div className={styles.swatchGrid} role="group" aria-label="Chọn một nhóm RIASEC để xem">
            {RIASEC_SWATCHES.map((swatch) => {
              const pathId = `swatch-arc-${swatch.code}`;
              return (
                <button
                  key={swatch.code}
                  type="button"
                  className={styles.swatchBtn}
                  aria-pressed={selectedCode === swatch.code}
                  onClick={() => setSelectedCode(swatch.code)}
                >
                  <span className={styles.swatchDisc}>
                    <img src={swatch.img} alt={swatch.name} loading="lazy" />
                  </span>
                  <svg viewBox="0 0 118 118" className={styles.swatchArc} aria-hidden="true">
                    <defs>
                      <path
                        id={pathId}
                        d="M 13,56 A 46,46 0 0,0 105,56"
                      />
                    </defs>
                    <text className={styles.swatchArcText}>
                      <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
                        {swatch.arcLabel}
                      </textPath>
                    </text>
                  </svg>
                </button>
              );
            })}
          </div>

          <div className={styles.swatchDetail}>
            <div className={styles.swatchDetailHead}>
              <strong>
                {currentSwatch.code} · {currentSwatch.name}
              </strong>
              <span>Bấm vòng tròn màu để xem</span>
            </div>
            <p>{currentSwatch.desc}</p>
            <div className={styles.miniTryRow}>
              <span>Thử nhanh: {currentSwatch.sample}</span>
              <div className={styles.miniTryBtns}>
                <button
                  type="button"
                  data-active={sampleReply[currentSwatch.code] === true}
                  onClick={() => setSampleReply((prev) => ({ ...prev, [currentSwatch.code]: true }))}
                >
                  Có, mình thích
                </button>
                <button
                  type="button"
                  data-active={sampleReply[currentSwatch.code] === false}
                  onClick={() => setSampleReply((prev) => ({ ...prev, [currentSwatch.code]: false }))}
                >
                  Chưa hợp lắm
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.studioPhotos} data-reveal="">
        <div className={styles.studioHeroPhoto}>
          <img
            src={workbenchImg}
            alt="Bàn làm việc thủ công gồm la bàn Holland, sổ tay mở và các mẫu chất liệu màu"
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className={styles.studioPair}>
          <div className={styles.studioPairItem}>
            <img
              src={chatMomentImg}
              alt="Học sinh THPT đang trao đổi hướng nghiệp bên bàn học nhiều nắng"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className={styles.studioPairItem}>
            <img
              src={studyDeskImg}
              alt="Hai học sinh cùng ghi chép và tìm hiểu thông tin ngành học"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeCareersAndPolaroids() {
  const [keyword, setKeyword] = useState('');
  const navigate = useNavigate();

  const onSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = keyword.trim();
    void navigate(trimmed ? `${paths.careers}?q=${encodeURIComponent(trimmed)}` : paths.careers);
  };

  return (
    <section className={styles.polaroidSection} aria-labelledby="careers-polaroid-title">
      <div className={styles.careersIntro} data-reveal="">
        <h3 id="careers-polaroid-title">Tra cứu 923 nghề làm tư liệu</h3>
        <p>
          Tìm hiểu mô tả công việc, kỹ năng tham khảo từ dữ liệu O*NET rồi mang bất kỳ nghề nào vào phòng trò chuyện cùng AIHN.
        </p>
        <form className={styles.searchPillForm} role="search" onSubmit={onSearch}>
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm nghề bạn tò mò…"
            aria-label="Tìm kiếm nghề nghiệp"
            maxLength={120}
          />
          <button type="submit">Tìm nghề</button>
        </form>
      </div>

      <div className={styles.polaroidGrid}>
        {POLAROID_MOMENTS.map((item) => (
          <Link key={item.caption} to={item.to} className={styles.polaroidCard} data-polaroid="">
            <div className={styles.polaroidImgWrap}>
              <img src={item.img} alt={item.caption} decoding="async" />
            </div>
            <span className={styles.polaroidCaption}>{item.caption}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeAdvisorShowcaseCard() {
  const dest = useHomeDestination();
  const { status } = useSession();
  const { hasCompleted } = useHasCompletedAssessment();

  const target =
    status === 'authenticated'
      ? hasCompleted
        ? paths.advisor
        : paths.assessment
      : dest.advisorTarget;

  return (
    <section className={styles.featuredSection} aria-label="Cố vấn hướng nghiệp AIHN" data-reveal="">
      <Link to={target} className={styles.navyCard}>
        <div className={styles.navyCardTop}>
          <span className={styles.navyPill}>Cố vấn AI 1–1 · 24/7</span>
          <span className={styles.navyArrow} aria-hidden="true">↗</span>
        </div>

        <div className={styles.navyCardBody}>
          <h2>Trò chuyện cùng AIHN</h2>
          <p>
            {status === 'authenticated' && !hasCompleted
              ? 'Hoàn thành nhanh bài trắc nghiệm Holland 36 câu để mở khóa phòng trò chuyện riêng với AIHN.'
              : 'Đặt kết quả Holland cạnh câu chuyện thật của bạn: hỏi về ngành học, khối thi, điểm mạnh hay nỗi băn khoăn chưa biết kể cùng ai.'}
          </p>
        </div>

        <div className={styles.navyStats}>
          <span>36 câu Holland</span>
          <span>·</span>
          <span>923 nghề đối chiếu</span>
          <span>·</span>
          <span>Miễn phí cho học sinh THPT</span>
        </div>
      </Link>
    </section>
  );
}

export function HomeFooter() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.faqBox} aria-label="Câu hỏi thường gặp và quyền riêng tư">
        <details className={styles.faqItem}>
          <summary>Khách chưa đăng nhập làm trắc nghiệm có bị mất kết quả không?</summary>
          <p>
            Không. Kết quả tạm được lưu 24 giờ ngay trong tab trình duyệt để bạn xem đầy đủ biểu đồ 6 nhóm Holland. Khi bấm hỏi AIHN và đăng nhập hoặc đăng ký, kết quả đó sẽ được lưu vào tài khoản của bạn.
          </p>
        </details>
        <details className={styles.faqItem}>
          <summary>Tại sao cần làm Holland trước khi trò chuyện với AIHN?</summary>
          <p>
            Để AIHN không trả lời chung chung. Có sẵn 6 điểm số RIASEC giúp AIHN đặt đúng câu hỏi gợi mở và đối chiếu sát hơn với sở thích thật của bạn.
          </p>
        </details>
        <details className={styles.faqItem}>
          <summary>AIHN có bảo vệ thông tin riêng tư của học sinh không?</summary>
          <p>
            Có. Hệ thống không gửi họ tên, email, ngày sinh hay số điện thoại sang dịch vụ AI; học sinh dưới 18 tuổi được khuyến nghị trao đổi thêm cùng phụ huynh và có thể xóa tài khoản bất kỳ lúc nào trong Cài đặt.
          </p>
        </details>
      </div>

      <button
        type="button"
        className={styles.spinnerBtn}
        onClick={scrollToTop}
        aria-label="Cuộn lên đầu trang"
        title="Về đầu trang"
      >
        <RiasecSpinnerEmblem size={68} />
      </button>

      <nav className={styles.footerLinks} aria-label="Liên kết chân trang">
        <Link to={paths.assessment}>Trắc nghiệm Holland</Link>
        <Link to={paths.advisor}>Trò chuyện AIHN</Link>
        <Link to={paths.careers}>Tra cứu nghề</Link>
        <Link to={paths.login}>Đăng nhập</Link>
      </nav>

      <p className={styles.footerSignoff}>
        AIHN Career · Hiểu mình trước, chọn nghề sau · © 2026
      </p>
    </footer>
  );
}
