import { ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { Link, Outlet } from 'react-router';
import chatMomentImg from '@/assets/craft/studio-chat-moment.jpg';
import { paths } from '@/routes/paths';
import { BrandDoodleIcon } from '@/shared/ui/craft/AiBadgeMark';
import { CareerThemeBoundary } from './components/CareerThemeBoundary';
import styles from './AuthLayout.module.css';

const authTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorBgContainer: '#FFFFFF',
    colorBgElevated: '#FFFFFF',
    colorBorder: '#E0E5EE',
    colorText: '#202A40',
    colorTextPlaceholder: '#737E94',
    colorTextDisabled: '#737E94',
    colorBgContainerDisabled: '#F7F8FA',
    colorPrimary: '#202A40',
    borderRadius: 12,
    controlHeight: 44,
    fontSize: 15,
    fontFamily: "'Hanken Grotesk', 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
};

export function AuthLayout() {
  return (
    <CareerThemeBoundary>
      <ConfigProvider theme={authTheme}>
        <div className={styles.stage}>
          <a className="skip-link" href="#main-content">
            Bỏ qua giới thiệu
          </a>
          <header className={styles.topbar}>
            <Link to={paths.home} className={styles.brand} aria-label="AIHN Career — Trang chủ">
              <BrandDoodleIcon />
              <span>AIHN</span>
              <span className={styles.brandSep} aria-hidden="true">×</span>
              <span className={styles.brandSub}>Tài khoản</span>
            </Link>
            <Link to={paths.home} className={styles.homeLink}>
              ← Về trang chủ
            </Link>
          </header>
          <div className={styles.shell}>
            <div className={styles.mediaPanel} aria-hidden="true">
              <img src={chatMomentImg} alt="" />
            </div>
            <main id="main-content" className={styles.card} tabIndex={-1}>
              <Outlet />
            </main>
          </div>
        </div>
      </ConfigProvider>
    </CareerThemeBoundary>
  );
}
