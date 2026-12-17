import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import styles from '../pages/HollandTestPage.module.css';

export function HollandKeyboard({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const root = containerRef.current;
      if (!root) return;
      if (event.defaultPrevented || event.isComposing || event.repeat || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('textarea,select,input:not([type=radio],[type=checkbox])')) return;

      if (!event.altKey && /^[1-6]$/.test(event.key)) {
        const radio = root.querySelectorAll<HTMLInputElement>('.holland-choice input')[Number(event.key) - 1];
        if (radio && !radio.disabled && !radio.closest('fieldset')?.disabled) {
          event.preventDefault();
          radio.focus();
          radio.click();
        }
        return;
      }

      const enterOnAnswer =
        !event.altKey &&
        event.key === 'Enter' &&
        Boolean(target?.matches('.holland-choice input[type=radio]'));

      if (enterOnAnswer || (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight'))) {
        if (event.key === 'ArrowLeft') {
          const prevBtn =
            root.querySelector<HTMLButtonElement>('nav[aria-label="Chuyển câu hỏi"] button[aria-label="Câu trước đó"]') ??
            root.querySelector<HTMLButtonElement>('nav[aria-label="Chuyển câu hỏi"] button');
          if (prevBtn && !prevBtn.disabled) {
            event.preventDefault();
            prevBtn.click();
          }
          return;
        }

        const nextBtn =
          root.querySelector<HTMLButtonElement>('nav[aria-label="Chuyển câu hỏi"] button[aria-label="Tiếp theo"]') ??
          [...root.querySelectorAll<HTMLButtonElement>('nav[aria-label="Chuyển câu hỏi"] button')].find(
            btn => btn.textContent?.trim() === 'Tiếp theo',
          );
        if (nextBtn && !nextBtn.disabled) {
          event.preventDefault();
          nextBtn.click();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);

  return (
    <div ref={containerRef}>
      {children}
      {enabled && (
        <p className={styles.shortcuts}>
          <span>Phím tắt</span> <kbd>1</kbd>–<kbd>5</kbd> mức độ thích <kbd>6</kbd> không rõ <span>·</span> <kbd>Enter</kbd> câu tiếp theo{' '}
          <span>·</span> <kbd>Alt + ← / →</kbd> chuyển câu
        </p>
      )}
    </div>
  );
}
