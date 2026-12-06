import React from 'react';

interface InlineCodeTextProps {
  text: string;
  className?: string;
}

/**
 * Renders plain prose containing inline backtick snippets (`like_this`)
 * as styled monospace <code> spans instead of literal backticks.
 */
export function InlineCodeText({ text, className }: InlineCodeTextProps) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="font-mono text-[0.86em] font-medium px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--indigo-container)] text-[var(--indigo-ink)]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
