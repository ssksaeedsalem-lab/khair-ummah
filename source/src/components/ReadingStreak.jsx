import React from 'react';
import { BookOpen, Flame } from 'lucide-react';
import { useApp } from '../lib/store';
import { cx } from '../lib/utils';

function dayLabel(count, isArabic) {
  if (isArabic) {
    if (count === 1) return 'يوم واحد';
    if (count === 2) return 'يومان متتاليان';
    if (count >= 3 && count <= 10) return `${count} أيام متتالية`;
    return `${count} يومًا متتاليًا`;
  }
  return `${count} day${count === 1 ? '' : 's'} in a row`;
}

export default function ReadingStreak({ compact = false }) {
  const { settings, readingStreak, navigate } = useApp();
  const streak = readingStreak || { current: 0, longest: 0 };
  const isArabic = settings.lang === 'ar';
  const currentLabel = dayLabel(streak.current, isArabic);
  const longestLabel = isArabic ? `أطول سلسلة: ${dayLabel(streak.longest, true)}` : `Longest: ${dayLabel(streak.longest, false)}`;

  if (compact) {
    return <div className="reading-streak-badge" role="status" aria-label={isArabic ? 'ستريك قراءة القرآن' : 'Qur’an reading streak'}><Flame size={17} /><strong>{currentLabel}</strong><span>{longestLabel}</span></div>;
  }

  return <section className={cx('reading-streak-card', 'content-card')} aria-label={isArabic ? 'ستريك قراءة القرآن' : 'Qur’an reading streak'}><div className="reading-streak-main"><span className="reading-streak-icon"><Flame size={23} /></span><div><span className="eyebrow">{isArabic ? 'استمر في القراءة' : 'KEEP YOUR STREAK'}</span><h2>{currentLabel}</h2><p>{isArabic ? 'افتح مصحفك اليوم لتسجل يومك، واستمر في سلسلة أيام متتالية.' : 'Open the Mushaf today to record your day and grow your consecutive reading streak.'}</p></div></div><button type="button" className="button button-secondary" onClick={() => navigate('quran')}><BookOpen size={16} />{isArabic ? 'اقرأ القرآن' : 'Read Qur’an'}</button></section>;
}
