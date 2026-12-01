import { Link } from 'react-router';
import { paths } from '@/routes/paths';
import { SiteHeader } from '@/shared/ui/SiteHeader';
import { HomeFooter } from '../components/HomeSections';
import styles from './AboutPage.module.css';

const RIASEC_GROUPS = [
  { code: 'R', name: 'Thực tế (Realistic)', desc: 'Thích thao tác với máy móc, công cụ, kỹ thuật và hoạt động thực tiễn.' },
  { code: 'I', name: 'Nghiên cứu (Investigative)', desc: 'Thích quan sát, phân tích dữ liệu, đặt câu hỏi và giải bài toán logic.' },
  { code: 'A', name: 'Nghệ thuật (Artistic)', desc: 'Nhạy cảm với thẩm mỹ, ngôn từ, hình ảnh và sáng tạo tự do.' },
  { code: 'S', name: 'Xã hội (Social)', desc: 'Hứng thú lắng nghe, giảng dạy, hỗ trợ và gắn kết cộng đồng.' },
  { code: 'E', name: 'Quản lý (Enterprising)', desc: 'Năng động, thích thuyết phục, dẫn dắt tập thể và tổ chức dự án.' },
  { code: 'C', name: 'Nghiệp vụ (Conventional)', desc: 'Cẩn trọng với số liệu, quy trình và hệ thống rõ ràng.' },
] as const;

export function AboutPage() {
  return (
    <div className={styles.page} data-about-editorial="">
      <SiteHeader variant="public" />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <section className={styles.section}>
          <div className={styles.eyebrow}>01 / VỀ AIHN CAREER</div>
          <h1 className={styles.heroTitle}>
            Giúp học sinh THPT <em>hiểu mình</em> trước khi chọn đường.
          </h1>
          <p className={styles.lead}>
            AIHN Career kết hợp trắc nghiệm sở thích Holland RIASEC (108 câu), danh mục nghề nghiệp
            và cố vấn AI để học sinh tự khám phá bản thân mà không chịu áp lực chọn ngay.
          </p>
        </section>

        <section className={styles.section}>
          <div className={styles.eyebrow}>02 / CƠ SỞ KHOA HỌC</div>
          <h2 className={styles.sectionTitle}>Mô hình Holland RIASEC (6 nhóm sở thích)</h2>
          <p className={styles.sectionBody}>
            Dựa trên lý thuyết của John L. Holland, kết quả tổng hợp 3 nhóm nổi bật nhất (TopCode)
            để đối chiếu với môi trường làm việc phù hợp.
          </p>
          <div className={styles.riasecGrid}>
            {RIASEC_GROUPS.map((group) => (
              <article key={group.code} className={styles.riasecCard} data-dim={group.code}>
                <div className={styles.riasecHeader}>
                  <span className={styles.riasecBadge}>{group.code}</span>
                  <h3 className={styles.riasecName}>{group.name}</h3>
                </div>
                <p className={styles.riasecDesc}>{group.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.eyebrow}>03 / DỮ LIỆU, QUYỀN RIÊNG TƯ &amp; GIỚI HẠN</div>
          <div className={styles.infoGrid}>
            <div className={styles.infoCard}>
              <h3>Dữ liệu nghề &amp; vai trò AI</h3>
              <p>
                Danh mục nghề được chuẩn hóa theo mã RIASEC và kỹ năng cốt lõi. AI hỗ trợ giải thích
                kết quả và gợi ý bước học tập phù hợp bậc THPT.
              </p>
            </div>
            <div className={styles.infoCard}>
              <h3>Giới hạn tham khảo</h3>
              <p>
                Kết quả trắc nghiệm và câu trả lời từ AI chỉ mang tính định hướng tham khảo, không
                thay thế tư vấn chuyên môn từ giáo viên hoặc chuyên gia.
              </p>
            </div>
            <div className={styles.infoCard}>
              <h3>Không cần tài khoản (lưu 24 giờ)</h3>
              <p>
                Bài làm ở chế độ khách được giữ tạm trên trình duyệt (sessionStorage 24 giờ); chỉ lưu
                lâu dài khi bạn chủ động đăng ký tài khoản.
              </p>
            </div>
            <div className={styles.infoCard}>
              <h3>Đồ án tốt nghiệp &amp; góp ý</h3>
              <p>
                Sản phẩm thuộc Đồ án tốt nghiệp ngành CNTT. Bạn có thể đặt câu hỏi hoặc góp ý trực
                tiếp tại mục <Link to={paths.advisor}>Hỏi AIHN</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.ctaBox}>
            <div>
              <h2 className={styles.sectionTitle} style={{ marginBottom: 4 }}>
                Bắt đầu khám phá sở thích của bạn
              </h2>
              <p className={styles.sectionBody}>
                108 câu Có / Không (~10 phút) · Miễn phí, không cần tài khoản.
              </p>
            </div>
            <div className={styles.ctaActions}>
              <Link className={styles.btnPrimary} to={paths.assessment}>
                Bắt đầu trắc nghiệm ↗
              </Link>
              <Link className={styles.btnSecondary} to={paths.careers}>
                Khám phá nghề nghiệp
              </Link>
            </div>
          </div>
        </section>
      </main>
      <HomeFooter />
    </div>
  );
}
