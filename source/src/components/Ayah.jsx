import React from 'react';
import { ayahDisplayParts, cx } from '../lib/utils';
import { AyahNumber } from './Ui';

export function Bismillah({ text, className = '' }) {
  return <div className={cx('bismillah', className)} dir="rtl" lang="ar">{text}</div>;
}

export function AyahContent({ surah, ayah, text, className = '', separateBismillah = false, hideBismillah = false }) {
  const parts = ayahDisplayParts(surah, ayah, text);
  if (parts && (separateBismillah || hideBismillah)) {
    return <span className={cx('ayah-content', className)} dir="rtl" lang="ar">{parts.prefix && !hideBismillah && <span className="inline-bismillah">{parts.prefix}</span>}<span>{parts.rest}</span></span>;
  }
  return <span className={cx('ayah-content', className)} dir="rtl" lang="ar">{text}</span>;
}

export function VerseLine({ surah, ayah, text = '', showNumber = true, className = '', separateBismillah = false, children }) {
  const ayahNumber = typeof ayah === 'object' ? ayah.numberInSurah : ayah;
  const sourceText = text || (typeof ayah === 'object' ? ayah.text : '');
  return (
    <span className={cx('verse-line', className)}>
      <AyahContent surah={surah} ayah={ayahNumber} text={sourceText} separateBismillah={separateBismillah} />
      {showNumber && <AyahNumber number={ayahNumber} />}
      {children}
    </span>
  );
}
