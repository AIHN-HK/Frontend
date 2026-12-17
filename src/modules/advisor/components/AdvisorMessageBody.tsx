import type { ReactNode } from 'react';

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

/**
 * Lightweight, XSS-safe formatter for AI advisor replies (paragraphs, bullets,
 * numbered lists, bold emphasis, inline code) without raw HTML injection.
 */
export function AdvisorMessageBody({ content }: { content: string }) {
  const blocks = content.replace(/\r\n/g, '\n').split(/\n{2,}/);

  return (
    <div className="advisor-rich-body">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').filter((line) => line.trim().length > 0);
        if (lines.length === 0) return null;

        const isBullet = lines.every((line) => /^\s*[-*•]\s+/.test(line));
        if (isBullet) {
          return (
            <ul key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^\s*[-*•]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        const isOrdered = lines.every((line) => /^\s*\d+[.)]\s+/.test(line));
        if (isOrdered) {
          return (
            <ol key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.replace(/^\s*\d+[.)]\s+/, ''))}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
