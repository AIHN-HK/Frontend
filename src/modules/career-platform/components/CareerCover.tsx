import { useState } from 'react';
import type { ReactNode } from 'react';
import { getEnvironment } from '@/shared/config/env';
import { hasOnetSource } from '../model/contracts';
import type { Career } from '../model/contracts';
import photoData from '../model/career-photos.json';

type CareerPhoto = {
  file: string;
  alt: string;
  title: string;
  author: string;
  source: string;
  license: string;
  licenseUrl: string;
};
const photos: Readonly<Record<string, CareerPhoto>> = photoData;

export function CareerCover({ career, fallback, className, figureClassName }: {
  career: Career;
  fallback: ReactNode;
  className?: string;
  figureClassName?: string;
}) {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const upload = career.imageUrl?.startsWith('/api/v1/careers/')
    ? new URL(career.imageUrl, getEnvironment().apiOrigin).href : null;
  const availableUpload = upload && !failedUrls.includes(upload) ? upload : null;
  const photo = !availableUpload && hasOnetSource(career) &&
    career.sourceUrl === `https://www.onetonline.org/link/summary/${career.id}`
    ? photos[career.id] : undefined;
  const photoUrl = photo ? `/images/careers/${photo.file}` : null;
  const availablePhoto = photoUrl && !failedUrls.includes(photoUrl) ? photoUrl : null;
  const url = availableUpload ?? availablePhoto;
  // TODO(production): Ở bản demo, fallback sẽ hiển thị <CareerIllustration /> (SVG sinh tự động).
  // Khi lên sản phẩm thật, cần upload ảnh thật cho ~900 nghề và bỏ phụ thuộc vào SVG minh họa tạm.
  const image = url ? (
    <img className={className} src={url}
      alt={availableUpload ? (career.imageAlt ?? career.title) : (photo?.alt ?? career.title)}
      loading="lazy" onError={() => setFailedUrls(urls => [...urls, url])} />
  ) : fallback;

  if (!figureClassName) return image;
  return (
    <figure className={figureClassName}>
      <div data-ce-photo-frame="">
        {image}
        {availablePhoto && <span data-ce-photo-badge="">Ảnh minh họa nghề</span>}
      </div>
      {availablePhoto && photo && (
        <figcaption>
          <a href={photo.source} title={photo.title} target="_blank" rel="noreferrer">{photo.author}</a>
          <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
            {photo.license === 'Public domain' ? 'Ảnh công cộng' : photo.license}
          </a>
          <span>Đã đổi kích thước và định dạng.</span>
        </figcaption>
      )}
    </figure>
  );
}
