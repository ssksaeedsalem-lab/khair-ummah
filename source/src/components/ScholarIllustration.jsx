import React from 'react';

function variantFor(id = '') {
  return [...id].reduce((total, character) => total + character.charCodeAt(0), 0) % 4;
}

/**
 * A deliberate manuscript/arch illustration, not a portrait or a likeness.
 * The same visual language is used for every scholar; only the small desert
 * motif changes so filtering never makes a scholar's illustration unstable.
 */
export default function ScholarIllustration({ scholar, className = '' }) {
  const variant = variantFor(scholar?.id);
  const label = 'رسم رمزي لمكتبة العالم — ليس صورة فوتوغرافية';
  return (
    <svg className={`scholar-illustration scholar-illustration-${variant} ${className}`} viewBox="0 0 96 96" role="img" aria-label={label} title={label}>
      <rect x="3" y="3" width="90" height="90" rx="22" fill="var(--illustration-bg, #f1e6d5)" />
      <path d="M19 79V43C19 26 31 14 48 14s29 12 29 29v36" fill="none" stroke="var(--illustration-ink, #8a6b45)" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M25 78V45c0-13 10-23 23-23s23 10 23 23v33" fill="none" stroke="var(--illustration-ink, #8a6b45)" strokeWidth="1" opacity=".45" />
      <path d="M14 79h68" stroke="var(--illustration-ink, #8a6b45)" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M28 57c7-3 13-2 20 3 7-5 13-6 20-3v15c-7-3-13-2-20 3-7-5-13-6-20-3Z" fill="var(--illustration-paper, #fffaf0)" stroke="var(--illustration-ink, #8a6b45)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M48 60v15M33 62c4-1 7 0 10 2M53 64c3-2 6-3 10-2M33 67c4-1 7 0 10 2M53 69c3-2 6-3 10-2" fill="none" stroke="var(--illustration-ink, #8a6b45)" strokeWidth="1" strokeLinecap="round" opacity=".8" />
      {variant === 0 && <path d="M48 25v10M43 30h10M45 27l6 6M51 27l-6 6" stroke="var(--illustration-accent, #c28b52)" strokeWidth="1.3" strokeLinecap="round" />}
      {variant === 1 && <path d="M48 37c-7-5-10-10-9-16 7 2 11 7 9 16Zm0 0c7-5 10-10 9-16-7 2-11 7-9 16Z" fill="none" stroke="var(--illustration-accent, #c28b52)" strokeWidth="1.3" strokeLinejoin="round" />}
      {variant === 2 && <path d="m48 23 5 5-5 5-5-5Z M39 32l4 4-4 4-4-4Zm18 0 4 4-4 4-4-4Z" fill="none" stroke="var(--illustration-accent, #c28b52)" strokeWidth="1.2" />}
      {variant === 3 && <path d="M48 22v13M40 25l3 10M56 25l-3 10M35 31l7 5M61 31l-7 5" stroke="var(--illustration-accent, #c28b52)" strokeWidth="1.2" strokeLinecap="round" />}
      <path d="M23 84c8-3 16-3 25 0s17 3 25 0" fill="none" stroke="var(--illustration-accent, #c28b52)" strokeWidth="1.2" strokeLinecap="round" opacity=".65" />
    </svg>
  );
}
