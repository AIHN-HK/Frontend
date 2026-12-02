import { useRef } from 'react';
import type { ReactNode } from 'react';
import { ConfigProvider, theme } from 'antd';
import type { ThemeConfig } from 'antd';
import '@/shared/styles/ce-base.css';

const careerTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorBgContainer: '#FFFDF9',
    colorBgElevated: '#FFFDF9',
    colorBorder: '#E3D8C6',
    colorText: '#1A2036',
    colorTextSecondary: '#4A5068',
    colorPrimary: '#2B3F8C',
    borderRadius: 0,
    controlHeight: 44,
    fontSize: 15,
    fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
};

export function CareerThemeBoundary({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  return <div className="ce-app" ref={root}>
    <ConfigProvider theme={careerTheme} getPopupContainer={trigger =>
      trigger?.closest<HTMLElement>('.ce-app') ?? root.current ?? document.body
    }>{children}</ConfigProvider>
  </div>;
}
