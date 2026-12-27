import { useEffect, useMemo, useRef, useState } from 'react';
import { reciters } from '../data/library';
import { readStorage, writeStorage } from './utils';

const API_ROOT = 'https://api.mp3quran.net/v4/recitations';
const RECITER_KEY = 'jami-reciter-v1';

function withSurah(surah, ayah) {
  return { ...ayah, surahNumber: surah.number, surahName: surah.name, surahNameEn: surah.englishName };
}

function validTimings(rows, ayahCount) {
  if (!Array.isArray(rows)) return [];
  return rows.filter((row) => Array.isArray(row) && row.length >= 3
    && Number.isInteger(row[0]) && row[0] >= 1 && row[0] <= ayahCount
    && Number.isFinite(row[1]) && Number.isFinite(row[2])
    && row[1] >= 0 && row[2] >= row[1])
    .map((row) => [row[0], Number(row[1]), Number(row[2])])
    .sort((a, b) => a[1] - b[1] || a[2] - b[2]);
}

function timingFor(rows, ayahNumber, currentMilliseconds = null) {
  const matches = rows.filter((row) => row[0] === ayahNumber);
  if (!matches.length) return null;
  if (currentMilliseconds != null) {
    const containing = matches.find((row) => currentMilliseconds >= row[1] && currentMilliseconds < row[2]);
    if (containing) return containing;
    const after = matches.find((row) => row[1] >= currentMilliseconds);
    if (after) return after;
    const before = [...matches].reverse().find((row) => row[1] <= currentMilliseconds);
    if (before) return before;
  }
  return matches[0];
}

function timingAt(rows, milliseconds) {
  return rows.find((row) => milliseconds >= row[1] && milliseconds < row[2]) || null;
}

async function fetchJson(url, signal) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const requestController = new AbortController();
    const abort = () => requestController.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timeout = window.setTimeout(() => requestController.abort(), 12000);
    try {
      const response = await fetch(url, { signal: requestController.signal, headers: { Accept: 'application/json' } });
      if (response.ok) return await response.json();
      lastError = new Error(`HTTP ${response.status}`);
      if (![429, 500, 502, 503, 504].includes(response.status)) throw lastError;
    } catch (error) {
      lastError = error;
      if (signal?.aborted) throw error;
      if (requestController.signal.aborted) lastError = new Error('Request timed out');
      const retryable = !lastError.message.startsWith('HTTP ') || /HTTP (429|500|502|503|504)/.test(lastError.message);
      if (!retryable || attempt === 2) throw lastError;
    } finally {
      window.clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
  }
  throw lastError || new Error('Request failed');
}

function audioUrl(reciter, surahNumber, ayahNumber = null) {
  const selected = typeof reciter === 'string'
    ? (reciters.find((item) => item.id === reciter) || reciters[0])
    : reciter;
  const base = `${API_ROOT}/${selected.mp3quran}/surahs/${surahNumber}`;
  return ayahNumber == null ? base : `${base}/clip?ayah=${ayahNumber}`;
}

function discardResponseBody(response) {
  try { response.body?.cancel().catch(() => {}); } catch { /* body may already be consumed */ }
}

function abortError() {
  return new DOMException('Aborted', 'AbortError');
}

function waitForRetry(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      reject(abortError());
    };
    signal?.addEventListener('abort', abort, { once: true });
  });
}

/**
 * MP3Quran clips are not always immediately available. A normal redirect is
 * followed by fetch; a 202/429/503 response is retried with Retry-After honored.
 * Only an audio response (or a documented JSON audio URL) reaches <audio>.
 */
async function resolveClipUrl(reciter, surahNumber, ayahNumber, signal) {
  const endpoint = audioUrl(reciter, surahNumber, ayahNumber);
  let lastError = new Error('Clip request failed');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (signal?.aborted) throw abortError();
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    let retryable = false;
    let retryMilliseconds = 0;
    try {
      const response = await fetch(endpoint, { signal: controller.signal, redirect: 'follow' });
      const contentType = response.headers.get('content-type') || '';
      const finalUrl = response.url || endpoint;
      const retryAfterHeader = response.headers.get('Retry-After');
      const retryAfter = retryAfterHeader == null || retryAfterHeader.trim() === ''
        ? Number.NaN
        : Number(retryAfterHeader);
      const providerDelay = Number.isFinite(retryAfter) && retryAfter >= 0
        ? Math.min(Math.max(retryAfter * 1000, 250), 5000)
        : null;
      const backoff = Math.min(700 * (2 ** attempt), 3000);
      const shouldRetry = response.status === 202 || response.status === 429 || response.status === 503;
      if (shouldRetry) {
        lastError = new Error(`HTTP ${response.status}`);
        lastError.status = response.status;
        retryable = true;
        retryMilliseconds = providerDelay ?? backoff;
        lastError.retryMilliseconds = retryMilliseconds;
        discardResponseBody(response);
      } else if (response.ok) {
        let candidate = null;
        if (contentType.includes('json')) {
          const payload = await response.json();
          candidate = payload?.data?.url || payload?.url || payload?.location
            || payload?.data?.files?.original?.url || payload?.data?.audio?.url;
        }
        const looksLikeAudio = contentType.startsWith('audio/')
          || /\.(mp3|wav|ogg|opus|m4a|aac)(?:$|\?)/i.test(finalUrl);
        if (candidate || looksLikeAudio || (finalUrl !== endpoint && !contentType.includes('json'))) {
          discardResponseBody(response);
          return candidate ? new URL(candidate, endpoint).href : finalUrl;
        }
        lastError = new Error('The clip response did not contain audio');
        retryable = false;
        discardResponseBody(response);
      } else {
        lastError = new Error(`HTTP ${response.status}`);
        lastError.status = response.status;
        discardResponseBody(response);
        retryable = false;
        retryMilliseconds = providerDelay ?? backoff;
        lastError.retryMilliseconds = retryMilliseconds;
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      lastError = controller.signal.aborted ? new Error('Clip request timed out') : error;
      retryable = false;
      retryMilliseconds = Math.min(700 * (2 ** attempt), 3000);
    } finally {
      window.clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
    if (!retryable || attempt === 4) throw lastError;
    await waitForRetry(retryMilliseconds || 700, signal);
  }
  throw lastError;
}

/**
 * Owns the single media element and all asynchronous recitation state.
 * Ayah buttons use MP3Quran's exact clips first; full-surah files are an
 * explicit mode and a bounded fallback when a clip is unavailable. No audio
 * is cached or redistributed by the application.
 */
export function useRecitationPlayer({ data, onActiveAyah, notify, lang }) {
  const queue = useMemo(() => data?.surahs?.flatMap((surah) => surah.ayahs.map((ayah) => withSurah(surah, ayah))) || [], [data]);
  const queueRef = useRef(queue);
  const dataRef = useRef(data);
  const activeCallbackRef = useRef(onActiveAyah);
  const notifyRef = useRef(notify);
  const langRef = useRef(lang);
  queueRef.current = queue;
  dataRef.current = data;
  activeCallbackRef.current = onActiveAyah;
  notifyRef.current = notify;
  langRef.current = lang;

  const [reciterId, setReciterId] = useState(() => {
    const saved = readStorage(RECITER_KEY, reciters[0].id);
    return reciters.some((reciter) => reciter.id === saved) ? saved : reciters[0].id;
  });
  const [playerOpen, setPlayerOpen] = useState(false);
  const [audioState, setAudioState] = useState('idle');
  const [audioMode, setAudioMode] = useState('surah');
  const [audioAyah, setAudioAyah] = useState(null);
  const [audioSurah, setAudioSurah] = useState(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [errorKind, setErrorKind] = useState(null);
  const [errorDetail, setErrorDetail] = useState('');
  const [repeatMode, setRepeatMode] = useState('off');
  const [continuous, setContinuous] = useState(true);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const audioRef = useRef(null);
  const playbackRef = useRef({
    requestId: 0, controller: null, currentItem: null, queueIndex: -1,
    mode: 'surah', reciterId: reciters[0].id, surahNumber: null, timings: [],
    sourceUrl: '', pendingStart: null, desiredPlaying: false, playerOpen: false,
    handlingError: false, fallbackAttempted: false, surahFallbackAttempted: false, retryAttempt: 0,
    resumeOnOnline: false, suppressError: false, repeatMode: 'off', continuous: true,
    mediaTimer: null, retryTimer: null, playPending: false, metadataHandled: false, stopAtAyahEnd: false,
    stopAtSurahEnd: false, clipEndpoint: '', clipResolved: false, clipProbeAttempted: false,
  });
  const p = playbackRef.current;
  p.reciterId = reciterId;
  p.repeatMode = repeatMode;
  p.continuous = continuous;

  useEffect(() => { writeStorage(RECITER_KEY, reciterId); }, [reciterId]);

  const currentItem = useMemo(() => {
    if (!audioAyah) return null;
    return queue.find((item) => item.number === audioAyah) || p.currentItem;
  }, [audioAyah, queue, p.currentItem]);

  const setFailure = (kind, detail = '') => {
    setErrorKind(kind);
    setErrorDetail(detail);
    setAudioState(kind === 'offline' ? 'offline' : 'error');
  };

  const clearFailure = () => {
    setErrorKind(null);
    setErrorDetail('');
  };

  const clearMediaTimer = (playback) => {
    if (playback.mediaTimer) window.clearTimeout(playback.mediaTimer);
    playback.mediaTimer = null;
  };

  const clearRetryTimer = (playback) => {
    if (playback.retryTimer) window.clearTimeout(playback.retryTimer);
    playback.retryTimer = null;
  };

  const armMediaTimer = (requestId, message = 'Audio load timed out') => {
    const playback = playbackRef.current;
    clearMediaTimer(playback);
    if (playback.requestId !== requestId || !playback.desiredPlaying) return;
    playback.mediaTimer = window.setTimeout(() => {
      const latest = playbackRef.current;
      if (latest.requestId === requestId && latest.desiredPlaying) {
        latest.handlingError = false;
        recover(new Error(message));
      }
    }, 20000);
  };

  const playAudio = () => {
    const audio = audioRef.current;
    const pNow = playbackRef.current;
    if (!audio || !pNow.desiredPlaying || pNow.playPending || !pNow.sourceUrl) return;
    const requestId = pNow.requestId;
    const sourceUrl = pNow.sourceUrl;
    pNow.playPending = true;
    const isCurrent = () => {
      const latest = playbackRef.current;
      return latest.requestId === requestId && latest.sourceUrl === sourceUrl;
    };
    try {
      const promise = audio.play();
      if (promise?.catch) promise.catch((error) => {
        if (isCurrent()) recover(error);
      }).finally(() => {
        if (isCurrent()) playbackRef.current.playPending = false;
      });
      else pNow.playPending = false;
    } catch (error) {
      if (isCurrent()) {
        pNow.playPending = false;
        recover(error);
      }
    }
  };

  const firstTimingFor = (rows, ayahNumber) => rows.find((row) => row[0] === ayahNumber) || null;

  const seekToRow = (audio, row) => {
    if (!audio) return false;
    try {
      audio.currentTime = row ? Math.max(0, row[1] / 1000) : 0;
      return true;
    } catch { return false; }
  };

  const showFinalError = (error) => {
    const pNow = playbackRef.current;
    pNow.desiredPlaying = false;
    pNow.handlingError = false;
    pNow.playPending = false;
    clearMediaTimer(pNow);
    clearRetryTimer(pNow);
    pNow.controller?.abort();
    setFailure('unavailable');
    notifyRef.current(langRef.current === 'ar'
      ? 'تعذر تحميل التلاوة. تحقق من الاتصال وحاول مرة أخرى.'
      : 'The recitation could not be loaded. Check your connection and try again.', 'error');
  };

  const attachSource = (url, requestId) => {
    const audio = audioRef.current;
    const pNow = playbackRef.current;
    if (!audio || pNow.requestId !== requestId) return;
    pNow.sourceUrl = url;
    pNow.pendingStart = pNow.pendingStart ?? 0;
    pNow.suppressError = true;
    pNow.playPending = false;
    pNow.metadataHandled = false;
    clearMediaTimer(pNow);
    setSourceUrl(url);
    setAudioMode(pNow.mode);
    setAudioSurah(pNow.surahNumber);
    setAudioState('loading');
    audio.pause();
    audio.src = url;
    audio.load();
    armMediaTimer(requestId);
    // A source change can emit an error for the previous URL. Ignore only
    // that transient event; real errors after this tick are handled.
    window.setTimeout(() => {
      const latest = playbackRef.current;
      if (latest.requestId === requestId && latest.sourceUrl === url) latest.suppressError = false;
    }, 0);
  };

  const loadClip = (item, reciter, requestId) => {
    const pNow = playbackRef.current;
    if (pNow.requestId !== requestId) return;
    pNow.mode = 'clip';
    pNow.surahNumber = item.surahNumber;
    pNow.timings = [];
    pNow.pendingStart = 0;
    pNow.clipEndpoint = audioUrl(reciter, item.surahNumber, item.numberInSurah);
    pNow.clipResolved = false;
    pNow.clipProbeAttempted = false;
    // Let the media element follow ordinary 302 redirects itself. This avoids
    // a duplicate fetch for every successfully played ayah clip.
    attachSource(pNow.clipEndpoint, requestId);
  };

  const loadSurah = async (item, reciter, requestId, controller, fallbackOnError = true) => {
    const pNow = playbackRef.current;
    if (pNow.requestId !== requestId) return;
    const surah = dataRef.current?.surahs?.[item.surahNumber - 1];
    if (!surah) { showFinalError(new Error('Surah data unavailable')); return; }
    try {
      const payload = await fetchJson(audioUrl(reciter, item.surahNumber), controller.signal);
      if (pNow.requestId !== requestId) return;
      const file = payload?.data?.files?.original || payload?.data?.files?.mp3_64;
      if (!file?.url) throw new Error('The source did not provide an audio file');
      let rows = [];
      try {
        const timingPayload = await fetchJson(`${audioUrl(reciter, item.surahNumber)}/ayah-timings?ayah=1-${surah.ayahs.length}`, controller.signal);
        rows = validTimings(timingPayload?.data?.ayahs, surah.ayahs.length);
      } catch (timingError) {
        // The first ayah can still play without timings. Any other starting
        // point needs a verified timing or the exact ayah-clip fallback.
        if (item.numberInSurah !== 1) throw timingError;
      }
      if (pNow.requestId !== requestId) return;
      const timing = timingFor(rows, item.numberInSurah);
      if (item.numberInSurah !== 1 && !timing) throw new Error('Ayah timing unavailable');
      pNow.mode = 'surah';
      pNow.surahNumber = item.surahNumber;
      pNow.timings = rows;
      pNow.pendingStart = timing ? timing[1] / 1000 : 0;
      setAudioMode('surah');
      setAudioSurah(item.surahNumber);
      attachSource(file.url, requestId);
    } catch (error) {
      if (pNow.requestId !== requestId) return;
      if (!fallbackOnError) { showFinalError(error); return; }
      pNow.handlingError = false;
      await recover(error);
    }
  };

  const begin = (item, reciter = reciterId, mode = 'surah', options = {}) => {
    if (!item || !audioRef.current) return;
    const pNow = playbackRef.current;
    clearMediaTimer(pNow);
    clearRetryTimer(pNow);
    pNow.controller?.abort();
    const controller = new AbortController();
    const requestId = pNow.requestId + 1;
    pNow.requestId = requestId;
    pNow.controller = controller;
    pNow.currentItem = item;
    pNow.queueIndex = queueRef.current.findIndex((entry) => entry.number === item.number);
    pNow.mode = mode;
    pNow.reciterId = reciter;
    pNow.surahNumber = item.surahNumber;
    pNow.timings = [];
    pNow.sourceUrl = '';
    pNow.pendingStart = 0;
    pNow.desiredPlaying = true;
    pNow.playerOpen = true;
    pNow.handlingError = false;
    pNow.fallbackAttempted = false;
    pNow.surahFallbackAttempted = false;
    pNow.retryAttempt = 0;
    pNow.resumeOnOnline = false;
    pNow.suppressError = false;
    pNow.playPending = false;
    pNow.metadataHandled = false;
    pNow.stopAtAyahEnd = Boolean(options.stopAtAyahEnd);
    pNow.stopAtSurahEnd = Boolean(options.stopAtSurahEnd);
    setPlayerOpen(true);
    setAudioMode(mode);
    setAudioAyah(item.number);
    setAudioSurah(item.surahNumber);
    setSourceUrl('');
    setProgress({ current: 0, duration: 0 });
    clearFailure();
    setAudioState('loading');
    activeCallbackRef.current?.(item);
    const audio = audioRef.current;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (mode === 'clip') loadClip(item, reciter, requestId);
    else loadSurah(item, reciter, requestId, controller);
  };

  // Ayah buttons use MP3Quran's exact ayah clip endpoint. Full-surah files
  // are a separate, explicit mode via playFullSurah, not an assumption that
  // seeking a surah file is sufficient for ayah playback.
  const playAyah = (item, reciter = reciterId) => begin(item, reciter, 'clip', { stopAtAyahEnd: !continuous });
  const playFullSurah = (reciter = reciterId, surahNumber = null) => {
    const surah = dataRef.current?.surahs?.[(surahNumber || p.currentItem?.surahNumber || audioSurah || 1) - 1];
    const first = surah?.ayahs?.[0] ? withSurah(surah, surah.ayahs[0]) : null;
    if (first) begin(first, reciter, 'surah', { stopAtAyahEnd: false, stopAtSurahEnd: true });
  };

  const restartSource = () => {
    const pNow = playbackRef.current;
    const audio = audioRef.current;
    const item = pNow.currentItem;
    if (!audio || !item) return;
    const sourceUrl = pNow.sourceUrl;
    if (!sourceUrl) {
      if (pNow.mode === 'clip') {
        pNow.handlingError = false;
        loadClip(item, pNow.reciterId, pNow.requestId);
      } else {
        begin(item, pNow.reciterId, pNow.mode, {
          stopAtAyahEnd: pNow.stopAtAyahEnd,
          stopAtSurahEnd: pNow.stopAtSurahEnd,
        });
      }
      return;
    }
    const requestId = pNow.requestId;
    const row = pNow.mode === 'surah'
      ? timingFor(pNow.timings, item.numberInSurah, audio.currentTime * 1000)
      : null;
    pNow.pendingStart = row ? row[1] / 1000 : 0;
    pNow.handlingError = false;
    pNow.desiredPlaying = true;
    pNow.suppressError = true;
    pNow.playPending = false;
    pNow.metadataHandled = false;
    clearRetryTimer(pNow);
    clearMediaTimer(pNow);
    setAudioState('loading');
    clearFailure();
    audio.pause();
    audio.src = sourceUrl;
    audio.load();
    armMediaTimer(requestId, 'Audio reload timed out');
    window.setTimeout(() => {
      const latest = playbackRef.current;
      if (latest.requestId === requestId && latest.sourceUrl === sourceUrl) latest.suppressError = false;
    }, 0);
  };

  const recover = async (error, fromClipProbe = false) => {
    const pNow = playbackRef.current;
    if (pNow.handlingError || !pNow.desiredPlaying || !pNow.playerOpen) return;
    pNow.handlingError = true;
    pNow.playPending = false;
    clearMediaTimer(pNow);
    clearRetryTimer(pNow);
    const item = pNow.currentItem;
    if (!item) { showFinalError(error); return; }
    if (!navigator.onLine) {
      pNow.resumeOnOnline = true;
      pNow.desiredPlaying = false;
      pNow.handlingError = false;
      clearRetryTimer(pNow);
      pNow.controller?.abort();
      audioRef.current?.pause();
      setFailure('offline', 'Network unavailable');
      return;
    }
    // A 202 clip response is JSON, so Chromium reports MEDIA_ERR_SRC_NOT_SUPPORTED.
    // Probe at most once. Ordinary redirects stay on the media element's
    // single-request path; a failed probe consumes one bounded recovery step.
    const mediaError = audioRef.current?.error;
    if (pNow.mode === 'clip' && !pNow.clipResolved && !pNow.clipProbeAttempted
      && pNow.sourceUrl === pNow.clipEndpoint && mediaError?.code === 4) {
      const requestId = pNow.requestId;
      pNow.clipProbeAttempted = true;
      pNow.handlingError = false;
      try {
        const url = await resolveClipUrl(pNow.reciterId, item.surahNumber, item.numberInSurah, pNow.controller?.signal);
        if (pNow.requestId !== requestId) return;
        pNow.clipResolved = true;
        pNow.clipProbeAttempted = false;
        attachSource(url, requestId);
      } catch (probeError) {
        if (pNow.requestId !== requestId || pNow.controller?.signal.aborted || !pNow.desiredPlaying) return;
        pNow.clipResolved = true;
        pNow.handlingError = false;
        await recover(probeError, true);
      }
      return;
    }
    // If a clip is genuinely missing, try the surah file with verified ayah
    // timings once. The flags prevent a clip ↔ surah fallback loop.
    if (pNow.mode === 'clip' && error?.status === 404 && !pNow.surahFallbackAttempted) {
      pNow.surahFallbackAttempted = true;
      pNow.fallbackAttempted = true;
      pNow.mode = 'surah';
      pNow.handlingError = false;
      await loadSurah(item, pNow.reciterId, pNow.requestId, pNow.controller, false);
      return;
    }
    // A failed probe has already used its recovery step. Do not turn the next
    // media error into an unbounded sequence of probes and reloads.
    if (!fromClipProbe && pNow.clipProbeAttempted && pNow.clipResolved) {
      showFinalError(error);
      return;
    }
    // Try the exact ayah clip before repeated retries of a large surah file.
    if (pNow.mode === 'surah' && !pNow.fallbackAttempted) {
      pNow.fallbackAttempted = true;
      pNow.surahFallbackAttempted = true;
      pNow.retryAttempt = 0;
      pNow.handlingError = false;
      await loadClip(item, pNow.reciterId, pNow.requestId);
      return;
    }
    if (pNow.retryAttempt < 2) {
      pNow.retryAttempt += 1;
      const requestId = pNow.requestId;
      const sourceUrl = pNow.sourceUrl;
      const providerDelay = Number(error?.retryMilliseconds);
      const delay = Number.isFinite(providerDelay) && providerDelay > 0
        ? providerDelay
        : 700 * (2 ** (pNow.retryAttempt - 1));
      setAudioState('loading');
      setErrorKind('network');
      setErrorDetail(`Retry ${pNow.retryAttempt}`);
      clearRetryTimer(pNow);
      pNow.retryTimer = window.setTimeout(() => {
        const latest = playbackRef.current;
        latest.retryTimer = null;
        if (latest.requestId !== requestId || !latest.desiredPlaying || latest.sourceUrl !== sourceUrl) return;
        latest.handlingError = false;
        restartSource();
      }, delay);
      // Keep the recovery lock while the retry is pending so a stale media
      // error cannot schedule a second retry for the same source.
      return;
    }
    showFinalError(error);
  };

  const handleMediaReady = () => {
    const audio = audioRef.current;
    const pNow = playbackRef.current;
    if (!audio || !pNow.sourceUrl || pNow.metadataHandled || audio.readyState < 1) return;
    try {
      if (new URL(audio.src, window.location.href).href !== new URL(pNow.sourceUrl, window.location.href).href) return;
    } catch { return; }
    const pendingStart = pNow.pendingStart;
    if (pendingStart != null && Number.isFinite(pendingStart) && pendingStart > 0) {
      const target = Math.max(0, pendingStart);
      try { audio.currentTime = target; } catch {
        pNow.pendingStart = null;
        recover(new Error('Ayah seek unavailable'));
        return;
      }
      if (Math.abs((audio.currentTime || 0) - target) > 0.1) {
        // Some browsers expose metadata before they expose a seekable range.
        // Keep the requested start until canplay/seeked; if it remains
        // impossible, the exact-clip fallback is safer than playing ayah one.
        if (audio.readyState < 2 || audio.seeking) return;
        pNow.pendingStart = null;
        recover(new Error('Ayah seek unavailable'));
        return;
      }
    }
    pNow.pendingStart = null;
    pNow.metadataHandled = true;
    setProgress({ current: audio.currentTime || 0, duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
    if (pNow.desiredPlaying && audio.paused) playAudio();
  };

  const audioProps = {
    onLoadedMetadata: handleMediaReady,
    onCanPlay: handleMediaReady,
    onSeeked: handleMediaReady,
    onPlaying: () => {
      const pNow = playbackRef.current;
      if (!pNow.desiredPlaying) return;
      pNow.handlingError = false;
      pNow.playPending = false;
      clearMediaTimer(pNow);
      clearFailure();
      setAudioState('playing');
    },
    onPause: () => {
      const pNow = playbackRef.current;
      if (!pNow.desiredPlaying && pNow.playerOpen) setAudioState('paused');
    },
    onWaiting: () => {
      const pNow = playbackRef.current;
      if (pNow.desiredPlaying) {
        setAudioState('loading');
        armMediaTimer(pNow.requestId, 'Audio playback stalled');
      }
    },
    onError: () => {
      const pNow = playbackRef.current;
      if (pNow.suppressError || !pNow.sourceUrl || !pNow.desiredPlaying) return;
      recover(new Error('Audio request failed'));
    },
    onTimeUpdate: () => {
      const audio = audioRef.current;
      const pNow = playbackRef.current;
      if (!audio) return;
      const current = audio.currentTime || 0;
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setProgress({ current, duration });
      if (pNow.mode !== 'surah' || !pNow.timings.length || !pNow.currentItem) return;
      const milliseconds = current * 1000;
      const currentRow = timingFor(pNow.timings, pNow.currentItem.numberInSurah, milliseconds);
      if (currentRow && milliseconds >= currentRow[2]) {
        if (pNow.repeatMode === 'one') {
          const firstRow = firstTimingFor(pNow.timings, pNow.currentItem.numberInSurah) || currentRow;
          if (!seekToRow(audio, firstRow)) { recover(new Error('Ayah seek unavailable')); return; }
          pNow.desiredPlaying = true;
          playAudio();
          return;
        }
        if (pNow.stopAtAyahEnd && !pNow.continuous) {
          pNow.desiredPlaying = false;
          audio.pause();
          setAudioState('paused');
          return;
        }
      }
      const row = timingAt(pNow.timings, milliseconds);
      if (!row) return;
      const surah = dataRef.current?.surahs?.[pNow.surahNumber - 1];
      const ayah = surah?.ayahs?.[row[0] - 1];
      if (!ayah) return;
      const item = withSurah(surah, ayah);
      if (pNow.currentItem?.number !== item.number) {
        pNow.currentItem = item;
        pNow.queueIndex = queueRef.current.findIndex((entry) => entry.number === item.number);
        setAudioAyah(item.number);
        activeCallbackRef.current?.(item);
      }
    },
    onEnded: () => {
      const pNow = playbackRef.current;
      if (!pNow.playerOpen) return;
      const audio = audioRef.current;
      const item = pNow.currentItem;
      if (!pNow.desiredPlaying) { setAudioState('paused'); return; }
      if (pNow.repeatMode === 'one' && item) {
        const row = firstTimingFor(pNow.timings, item.numberInSurah);
        if (pNow.mode === 'surah' && !row) { recover(new Error('Ayah timing unavailable')); return; }
        if (!seekToRow(audio, row)) { recover(new Error('Ayah seek unavailable')); return; }
        pNow.desiredPlaying = true;
        playAudio();
        return;
      }
      if (pNow.repeatMode === 'all' && item) {
        const surah = dataRef.current?.surahs?.[item.surahNumber - 1];
        const first = surah?.ayahs?.[0] ? withSurah(surah, surah.ayahs[0]) : null;
        if (first) begin(first, pNow.reciterId, 'surah', { stopAtAyahEnd: false, stopAtSurahEnd: false });
        return;
      }
      // “Full surah” is a bounded listening session, not an instruction to
      // continue into the next surah. Continuous ayah playback remains separate.
      if (pNow.stopAtSurahEnd) {
        pNow.desiredPlaying = false;
        setAudioState('paused');
        return;
      }
      if (pNow.continuous) {
        const queue = queueRef.current;
        const currentIndex = pNow.queueIndex >= 0
          ? pNow.queueIndex
          : queue.findIndex((entry) => entry.number === item?.number);
        const nextIndex = currentIndex + 1;
        const next = queue[nextIndex];
        if (next) {
          if (pNow.mode === 'surah' && next.surahNumber === pNow.surahNumber && pNow.sourceUrl) {
            const row = firstTimingFor(pNow.timings, next.numberInSurah);
            if (!row) {
              // The file has ended; without a verified ayah boundary, do not
              // restart that file for the next ayah. Continue at the next surah.
              const following = queue.slice(nextIndex).find((entry) => entry.surahNumber !== pNow.surahNumber);
              if (following) begin(following, pNow.reciterId, 'surah', { stopAtAyahEnd: false });
              else { pNow.desiredPlaying = false; setAudioState('idle'); }
              return;
            }
            pNow.currentItem = next;
            pNow.queueIndex = nextIndex;
            setAudioAyah(next.number);
            activeCallbackRef.current?.(next);
            if (!seekToRow(audio, row)) { recover(new Error('Ayah seek unavailable')); return; }
            pNow.desiredPlaying = true;
            playAudio();
            return;
          }
          begin(next, pNow.reciterId, pNow.mode, {
            stopAtAyahEnd: pNow.mode === 'surah' && !pNow.continuous,
            stopAtSurahEnd: pNow.stopAtSurahEnd,
          });
          return;
        }
      }
      pNow.desiredPlaying = false;
      setAudioState('idle');
    },
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    const pNow = playbackRef.current;
    if (!audio) return;
    if ((audioState === 'playing' || audioState === 'loading') && pNow.desiredPlaying) {
      pNow.desiredPlaying = false;
      pNow.playPending = false;
      clearMediaTimer(pNow);
      clearRetryTimer(pNow);
      pNow.controller?.abort();
      audio.pause();
      setAudioState('paused');
      return;
    }
    if (errorKind) { retryPlayback(); return; }
    const item = pNow.currentItem || currentItem;
    if (!item) {
      const first = queueRef.current[0];
      if (first) playAyah(first);
      return;
    }
    if (!pNow.sourceUrl) { playAyah(item); return; }
    pNow.desiredPlaying = true;
    armMediaTimer(pNow.requestId);
    playAudio();
  };

  const stepAudio = (direction) => {
    const pNow = playbackRef.current;
    const index = pNow.queueIndex >= 0 ? pNow.queueIndex : queueRef.current.findIndex((item) => item.number === audioAyah);
    if (index < 0) {
      const first = queueRef.current[0];
      if (first) playAyah(first);
      return;
    }
    const nextIndex = Math.max(0, Math.min(queueRef.current.length - 1, index + direction));
    if (nextIndex === index) return;
    const next = queueRef.current[nextIndex];
    if (pNow.mode === 'surah' && next.surahNumber === pNow.surahNumber && pNow.sourceUrl) {
      const row = firstTimingFor(pNow.timings, next.numberInSurah);
      if (!row || !seekToRow(audioRef.current, row)) {
        begin(next, pNow.reciterId, 'clip', {
          stopAtAyahEnd: !pNow.continuous,
          stopAtSurahEnd: pNow.stopAtSurahEnd,
        });
        return;
      }
      pNow.currentItem = next;
      pNow.queueIndex = nextIndex;
      pNow.stopAtAyahEnd = !pNow.continuous;
      setAudioAyah(next.number);
      setAudioSurah(next.surahNumber);
      activeCallbackRef.current?.(next);
      pNow.desiredPlaying = true;
      playAudio();
    } else begin(next, pNow.reciterId, pNow.mode, {
      stopAtAyahEnd: pNow.mode === 'surah' && !pNow.continuous,
      stopAtSurahEnd: pNow.stopAtSurahEnd,
    });
  };

  const changeReciter = (value) => {
    const valid = reciters.find((reciter) => reciter.id === value) || reciters[0];
    setReciterId(valid.id);
    const pNow = playbackRef.current;
    if (pNow.playerOpen && pNow.currentItem) begin(pNow.currentItem, valid.id, pNow.mode, {
      stopAtAyahEnd: pNow.stopAtAyahEnd,
      stopAtSurahEnd: pNow.stopAtSurahEnd,
    });
  };

  const retryPlayback = () => {
    const pNow = playbackRef.current;
    if (!pNow.currentItem) return;
    pNow.retryAttempt = 0;
    pNow.fallbackAttempted = false;
    pNow.resumeOnOnline = false;
    begin(pNow.currentItem, pNow.reciterId, pNow.mode, {
      stopAtAyahEnd: pNow.stopAtAyahEnd,
      stopAtSurahEnd: pNow.stopAtSurahEnd,
    });
  };

  const closePlayer = () => {
    const pNow = playbackRef.current;
    pNow.requestId += 1;
    pNow.controller?.abort();
    clearMediaTimer(pNow);
    clearRetryTimer(pNow);
    pNow.playPending = false;
    pNow.desiredPlaying = false;
    pNow.playerOpen = false;
    pNow.currentItem = null;
    pNow.sourceUrl = '';
    const audio = audioRef.current;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    setPlayerOpen(false);
    setAudioState('idle');
    setAudioAyah(null);
    setAudioSurah(null);
    setSourceUrl('');
    setProgress({ current: 0, duration: 0 });
    clearFailure();
  };

  const seek = (value) => {
    const audio = audioRef.current;
    const pNow = playbackRef.current;
    if (!audio || !pNow.sourceUrl) return;
    const time = Math.max(0, Math.min(Number(value) || 0, audio.duration || Number(value) || 0));
    try { audio.currentTime = time; } catch { return; }
    setProgress((current) => ({ ...current, current: time }));
  };

  useEffect(() => {
    const onOffline = () => {
      const pNow = playbackRef.current;
      if (!pNow.desiredPlaying) return;
      pNow.resumeOnOnline = true;
      pNow.desiredPlaying = false;
      pNow.playPending = false;
      clearMediaTimer(pNow);
      clearRetryTimer(pNow);
      pNow.controller?.abort();
      audioRef.current?.pause();
      setFailure('offline', 'Network unavailable');
    };
    const onOnline = () => {
      const pNow = playbackRef.current;
      if (!pNow.resumeOnOnline || !pNow.currentItem) return;
      pNow.resumeOnOnline = false;
      pNow.retryAttempt = 0;
      begin(pNow.currentItem, pNow.reciterId, pNow.mode, {
        stopAtAyahEnd: pNow.stopAtAyahEnd,
        stopAtSurahEnd: pNow.stopAtSurahEnd,
      });
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => { window.removeEventListener('offline', onOffline); window.removeEventListener('online', onOnline); };
  }, []);

  useEffect(() => () => {
    const playback = playbackRef.current;
    playback.controller?.abort();
    clearMediaTimer(playback);
    clearRetryTimer(playback);
  }, []);

  const errorMessage = errorKind === 'offline'
    ? (lang === 'ar' ? 'انقطع الاتصال. سيُستأنف التشغيل عند عودة الشبكة.' : 'You are offline. Playback will resume when the network returns.')
    : errorKind === 'network'
      ? (lang === 'ar' ? 'جارٍ إعادة المحاولة بسبب مشكلة في الشبكة…' : 'Retrying because of a network problem…')
      : errorDetail || (lang === 'ar' ? 'تعذر تشغيل هذا التسجيل. يمكنك إعادة المحاولة أو اختيار قارئ آخر.' : 'This recording could not be played. Retry or choose another reciter.');

  return {
    audioRef, audioProps, playerOpen, audioState, audioMode, audioAyah, audioSurah,
    currentItem, sourceUrl, errorMessage, errorKind, repeatMode, continuous,
    progress, reciterId, playAyah, playFullSurah, togglePlay, stepAudio,
    changeReciter, retryPlayback, closePlayer, seek,
    cycleRepeat: () => setRepeatMode((current) => current === 'off' ? 'one' : current === 'one' ? 'all' : 'off'),
    toggleContinuous: () => setContinuous((value) => {
      const next = !value;
      playbackRef.current.stopAtAyahEnd = !next && playbackRef.current.mode === 'surah';
      return next;
    }),
  };
}
