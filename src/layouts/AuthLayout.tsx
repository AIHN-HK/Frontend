import { ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import { Link, Outlet } from 'react-router';
import libraryImg from '@/assets/aihn/students-outdoors.jpg';
import { paths } from '@/routes/paths';
import { CareerThemeBoundary } from './components/CareerThemeBoundary';
import styles from './AuthLayout.module.css';

const authTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorBgContainer: '#FFFDF9',
    colorBgElevated: '#FFFDF9',
    colorBorder: '#C8BCA8',
    colorText: '#1A2036',
    colorTextPlaceholder: '#4A5068',
    colorTextDisabled: '#4A5068',
    colorBgContainerDisabled: '#F3EADB',
    colorPrimary: '#2B3F8C',
    borderRadius: 0,
    controlHeight: 44,
    fontSize: 15,
    fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
};

export function AuthLayout() {
  return (
    <CareerThemeBoundary>
      <ConfigProvider theme={authTheme}>
        <div className={styles.stage}>
          <a className="skip-link" href="#main-content">Bỏ qua giới thiệu</a>
          <header className={styles.topbar}>
            <Link to={paths.home} className={styles.brand} aria-label="AIHN Career — Trang chủ">
              aihn career<span>.</span>
            </Link>
            <Link to={paths.home} className={styles.homeLink}>
              ← Về trang chủ
            </Link>
          </header>
          <div className={styles.shell}>
            <div className={styles.mediaPanel} aria-hidden="true">
              <img src={libraryImg} alt="" />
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
