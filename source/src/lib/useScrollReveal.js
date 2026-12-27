import { useEffect } from 'react';

const revealSelector = [
  '.content-card', '.quick-access-card', '.featured-book', '.scholar-chip',
  '.source-registry-card', '.settings-card', '.surah-reader', '.mushaf-page',
  '.library-book-card', '.hadith-collection-card', '.dhikr-card',
  '.global-result-card', '.search-ayah-result',
].join(',');

/** Progressive enhancement only: without IO or with reduced motion, content
 * remains in its normal visible state. No audio or playback code is involved. */
export function useScrollReveal(route) {
  useEffect(() => {
    const root = document.getElementById('main-content');
    if (!root) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) return undefined;

    const observed = new WeakSet();
    let frame = null;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('reveal-pending');
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0%', threshold: 0.08 });

    const flush = () => {
      frame = null;
      // Mutation records can contain nested nodes. Traversing each added node
      // separately makes React's initial commit quadratic on large pages.
      // Scan the root once, read all rectangles, then write classes once.
      const elements = [
        ...(root.matches(revealSelector) ? [root] : []),
        ...root.querySelectorAll(revealSelector),
      ].filter((element) => element.isConnected && !observed.has(element));
      const measurements = elements.map((element) => {
        observed.add(element);
        return { element, rect: element.getBoundingClientRect() };
      });
      measurements.forEach(({ element, rect }) => {
        if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0) {
          element.classList.add('reveal-visible');
        } else {
          element.classList.add('reveal-pending');
          observer.observe(element);
        }
      });
    };
    const schedule = () => {
      if (frame != null) return;
      frame = window.requestAnimationFrame(flush);
    };

    schedule();
    const mutations = new MutationObserver(schedule);
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      if (frame != null) window.cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
    };
  }, [route]);
}
