/* iStudyJ — интервальное повторение (SM-2), прогресс и localStorage. */
(function () {
  'use strict';

  const KEY = 'istudyj.v1';
  const BG_KEY = 'istudyj.bg.v1';
  const DAY = 86400000;

  function todayKey(d) {
    const x = d ? new Date(d) : new Date();
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, '0');
    const day = String(x.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDays(n, from) {
    const d = from ? new Date(from + 'T12:00:00') : new Date();
    d.setDate(d.getDate() + n);
    return todayKey(d);
  }

  function diffDays(a, b) {
    return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);
  }

  function defaults() {
    return {
      v: 1,
      settings: { sound: true, kanji: 'auto', dailyNew: 10, furigana: true },
      srs: {},
      kana: { hiragana: {}, katakana: {} },
      kanji: {},
      done: { grammar: [], exercises: [], listening: [], sections: [], writing: false, test: 0 },
      stats: { days: {}, reviews: 0, correct: 0, started: todayKey() }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const s = JSON.parse(raw);
      const d = defaults();
      return {
        ...d, ...s,
        settings: { ...d.settings, ...(s.settings || {}) },
        srs: s.srs || {},
        kana: { hiragana: (s.kana && s.kana.hiragana) || {}, katakana: (s.kana && s.kana.katakana) || {} },
        kanji: s.kanji || {},
        done: { ...d.done, ...(s.done || {}) },
        stats: { ...d.stats, ...(s.stats || {}) }
      };
    } catch (e) {
      return defaults();
    }
  }

  let state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full / private mode */ }
  }

  function touch(amount) {
    const k = todayKey();
    const days = state.stats.days;
    if (!days[k]) days[k] = { reviews: 0, correct: 0, actions: 0 };
    days[k].actions += amount || 1;
    save();
  }

  function getCard(id) {
    return state.srs[id] || null;
  }

  function ensureCard(id) {
    if (!state.srs[id]) {
      state.srs[id] = {
        reps: 0, interval: 0, ease: 2.5, due: todayKey(), lapses: 0,
        seen: 0, ok: 0, bad: 0, last: null, first: null
      };
    }
    return state.srs[id];
  }

  /* q: 0 — показал ответ, 1 — ошибка, 3 — с подсказкой, 4 — небольшая пауза, 5 — уверенно */
  function grade(id, q) {
    const card = ensureCard(id);
    const today = todayKey();
    if (!card.first) card.first = today;
    card.seen += 1;
    card.last = today;
    if (q >= 3) card.ok += 1; else card.bad += 1;

    if (q < 3) {
      card.reps = 0;
      card.interval = 0;
      card.lapses += 1;
      card.ease = Math.max(1.3, card.ease - 0.2);
      card.due = today; // вернётся в этой же сессии и будет ждать в очереди
    } else {
      card.reps += 1;
      if (card.reps === 1) card.interval = 1;
      else if (card.reps === 2) card.interval = 3;
      else if (card.reps === 3) card.interval = 7;
      else card.interval = Math.max(1, Math.round(card.interval * card.ease));
      card.ease = Math.max(1.3, card.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
      card.due = addDays(card.interval);
    }

    state.stats.reviews += 1;
    if (q >= 3) state.stats.correct += 1;
    const dk = state.stats.days[today] || (state.stats.days[today] = { reviews: 0, correct: 0, actions: 0 });
    dk.reviews += 1;
    dk.actions += 1;
    if (q >= 3) dk.correct += 1;
    save();
    return card;
  }

  function dueCards(allIds) {
    const today = todayKey();
    return allIds.filter(id => {
      const c = state.srs[id];
      return c && c.seen > 0 && c.due <= today;
    });
  }

  function newCards(allIds) {
    return allIds.filter(id => !state.srs[id] || !state.srs[id].seen);
  }

  function knownCount() {
    return Object.values(state.srs).filter(c => c.reps >= 3).length;
  }

  function dueTotal(allIds) {
    return dueCards(allIds).length;
  }

  /* --- Кана: знак считается изученным после 7 правильных написаний.
         Для повторения изученного знака нужно 3 правильных написания за день. --- */
  function kanaRecord(mode, char) {
    const bucket = state.kana[mode] || (state.kana[mode] = {});
    const rec = bucket[char] || (bucket[char] = {
      seen: 0, ok: 0, bad: 0, writes: 0, learned: false, reviewWrites: 0, reviewDate: null
    });
    if (rec.bad == null) rec.bad = 0;
    if (rec.writes == null) rec.writes = rec.learned ? 7 : 0;
    if (rec.reviewWrites == null) rec.reviewWrites = 0;
    if (rec.reviewDate === undefined) rec.reviewDate = null;
    return rec;
  }

  function kanaWrite(mode, char, ok) {
    const rec = kanaRecord(mode, char);
    const wasLearned = !!rec.learned;
    const day = todayKey();
    rec.seen += 1;
    if (ok) {
      rec.ok += 1;
      rec.writes += 1;
      if (rec.writes >= 7) rec.learned = true;
      if (rec.learned) {
        if (!wasLearned) {
          rec.reviewDate = day;
          rec.reviewWrites = 0;
        } else {
          if (rec.reviewDate !== day) { rec.reviewDate = day; rec.reviewWrites = 0; }
          rec.reviewWrites = Math.min(3, rec.reviewWrites + 1);
        }
      }
    } else {
      rec.bad += 1;
    }
    touch();
    save();
    return rec;
  }

  function kanaReview(mode, char) {
    const rec = kanaRecord(mode, char);
    const done = rec.learned && rec.reviewDate === todayKey() ? Math.min(3, rec.reviewWrites || 0) : 0;
    return { done, total: 3, complete: rec.learned && done >= 3 };
  }

  function kanaQuizMark(mode, char, ok) {
    const rec = kanaRecord(mode, char);
    rec.seen += 1;
    if (ok) rec.ok += 1; else rec.bad += 1;
    touch();
    save();
    return rec;
  }

  function markKana(mode, char, ok) {
    return kanaQuizMark(mode, char, ok);
  }

  function kanaLearned(mode) {
    const b = state.kana[mode] || {};
    // Считаем только 46 базовых знаков, без озвонения и сочетаний.
    const base = new Set(window.KANA ? KANA.rowsFor(mode).flat().filter(Boolean).map(x => x[0]) : []);
    return Object.entries(b).filter(([c, x]) => x.learned && (base.size === 0 || base.has(c))).length;
  }

  /* --- Кандзи: та же система, 7 правильных написаний для изучения,
         3 правильных написания для повторения. --- */
  function kanjiRecord(char) {
    const rec = state.kanji[char] || (state.kanji[char] = {
      seen: 0, ok: 0, bad: 0, writes: 0, learned: false, reviewWrites: 0, reviewDate: null
    });
    if (rec.bad == null) rec.bad = 0;
    if (rec.writes == null) rec.writes = rec.learned ? 7 : 0;
    if (rec.reviewWrites == null) rec.reviewWrites = 0;
    if (rec.reviewDate === undefined) rec.reviewDate = null;
    return rec;
  }

  function kanjiWrite(char, ok) {
    const rec = kanjiRecord(char);
    const wasLearned = !!rec.learned;
    const day = todayKey();
    rec.seen += 1;
    if (ok) {
      rec.ok += 1;
      rec.writes += 1;
      if (rec.writes >= 7) rec.learned = true;
      if (rec.learned) {
        if (!wasLearned) {
          rec.reviewDate = day;
          rec.reviewWrites = 0;
        } else {
          if (rec.reviewDate !== day) { rec.reviewDate = day; rec.reviewWrites = 0; }
          rec.reviewWrites = Math.min(3, rec.reviewWrites + 1);
        }
      }
    } else {
      rec.bad += 1;
    }
    touch();
    save();
    return rec;
  }

  function kanjiReview(char) {
    const rec = kanjiRecord(char);
    const done = rec.learned && rec.reviewDate === todayKey() ? Math.min(3, rec.reviewWrites || 0) : 0;
    return { done, total: 3, complete: rec.learned && done >= 3 };
  }

  function kanjiQuizMark(char, ok) {
    const rec = kanjiRecord(char);
    rec.seen += 1;
    if (ok) rec.ok += 1; else rec.bad += 1;
    touch();
    save();
    return rec;
  }

  function markKanji(char, ok) {
    return kanjiWrite(char, ok);
  }

  function setKanjiLearned(char, learned) {
    const rec = kanjiRecord(char);
    rec.learned = !!learned;
    if (learned) {
      rec.writes = Math.max(7, rec.writes || 0);
      rec.ok = Math.max(1, rec.ok);
      rec.seen = Math.max(1, rec.seen);
    } else {
      rec.writes = Math.min(6, rec.writes || 0);
    }
    touch();
    save();
  }

  function kanjiLearned(char) {
    return !!(state.kanji[char] && state.kanji[char].learned);
  }

  function learnedKanjiSet() {
    return new Set(Object.keys(state.kanji).filter(c => state.kanji[c].learned));
  }

  function markDone(type, id) {
    if (!state.done[type]) state.done[type] = [];
    if (!state.done[type].includes(id)) state.done[type].push(id);
    touch();
    save();
  }

  function isDone(type, id) {
    return (state.done[type] || []).includes(id);
  }

  function streak() {
    let n = 0;
    const d = new Date();
    // Если сегодня ещё не занимались — считаем вчерашний streak.
    const hasToday = (state.stats.days[todayKey()] || {}).actions > 0;
    if (!hasToday) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = todayKey(d);
      const day = state.stats.days[k];
      if (day && day.actions > 0) { n++; d.setDate(d.getDate() - 1); }
      else break;
    }
    return n;
  }

  function activityLast(days) {
    const arr = [];
    for (let i = days - 1; i >= 0; i--) {
      const k = addDays(-i);
      const d = state.stats.days[k] || { actions: 0, reviews: 0 };
      arr.push({ date: k, actions: d.actions || 0, reviews: d.reviews || 0 });
    }
    return arr;
  }

  function forecast(allIds, days) {
    const out = [];
    for (let i = 0; i < days; i++) {
      const k = addDays(i);
      out.push({ date: k, count: allIds.filter(id => {
        const c = state.srs[id];
        return c && c.seen > 0 && c.due === k;
      }).length });
    }
    return out;
  }

  function resetAll() {
    state = defaults();
    save();
  }

  /* Фон сайта храним отдельно, чтобы не раздувать основной прогресс. */
  function getBackground() {
    try { return localStorage.getItem(BG_KEY) || ''; } catch (e) { return ''; }
  }

  function saveBackground(dataUrl) {
    try {
      if (dataUrl) localStorage.setItem(BG_KEY, dataUrl);
      else localStorage.removeItem(BG_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearBackground() {
    try { localStorage.removeItem(BG_KEY); } catch (e) { /* ignore */ }
  }

  window.Store = {
    get state() { return state; },
    save, todayKey, addDays, diffDays,
    getCard, ensureCard, grade,
    dueCards, newCards, dueTotal, knownCount,
    markKana, kanaRecord, kanaWrite, kanaReview, kanaQuizMark, kanaLearned,
    markKanji, kanjiRecord, kanjiWrite, kanjiReview, kanjiQuizMark,
    setKanjiLearned, kanjiLearned, learnedKanjiSet,
    markDone, isDone, streak, activityLast, forecast, resetAll, touch,
    getBackground, saveBackground, clearBackground
  };
})();
