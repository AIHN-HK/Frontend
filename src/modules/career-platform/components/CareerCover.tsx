import { useState } from 'react';
import type { ReactNode } from 'react';
import { getEnvironment } from '@/shared/config/env';
import type { Career } from '../model/contracts';

export function CareerCover({ career, fallback, className }: {
  career: Career;
  fallback: ReactNode;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = career.imageUrl?.startsWith('/api/v1/careers/') ? career.imageUrl : null;
  if (!url || failedUrl === url) return fallback;
  return <img className={className} src={new URL(url, getEnvironment().apiOrigin).href}
    alt={career.imageAlt ?? career.title} loading="lazy" onError={() => setFailedUrl(url)} />;
}
