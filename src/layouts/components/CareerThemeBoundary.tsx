import { useRef } from 'react';
import type { ReactNode } from 'react';
import { ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import '@/shared/styles/ce-base.css';

const careerTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorBgContainer: '#FFFFFF',
    colorBgElevated: '#FFFFFF',
    colorBorder: '#E0E5EE',
    colorText: '#202A40',
    colorTextSecondary: '#4A5467',
    colorPrimary: '#202A40',
    colorLink: '#0000FF',
    borderRadius: 12,
    controlHeight: 44,
    fontSize: 16,
    fontFamily: "'Hanken Grotesk', 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
};

export function CareerThemeBoundary({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return (
    <div className="ce-app" ref={root}>
      <ConfigProvider
        theme={careerTheme}
        getPopupContainer={(trigger) =>
          trigger?.closest<HTMLElement>('.ce-app') ?? root.current ?? document.body
        }
      >
        {children}
      </ConfigProvider>
    </div>
  );
}
