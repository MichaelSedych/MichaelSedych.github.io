/* ==========================================================================
   iStudyJ — приложение урока 1
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
  const APP = $('#app');
  const D = window.DATA;
  const WORDS = D.VOCAB;
  const WORD_IDS = WORDS.map(w => w.id);
  const BY_ID = Object.fromEntries(WORDS.map(w => [w.id, w]));
  const TEST = D.TEST;

  const ui = {
    page: 'home',
    wordIndex: 0,
    wordMode: 'type',
    wordKata: false,
    wordForceKanji: false,
    wordRevealed: false,
    wordHintCount: 0,
    wordGraded: false,
    wordAnswered: false,
    wordInput: '',
    hwGuide: true,
    kanaMode: 'hiragana',
    kanaSelected: 'あ',
    kanaTab: 'write',
    kanaRevealed: false,
    kanaGuide: null,
    kanaCharBlur: false,
    kanaQuiz: null,
    kanaQuizInput: '',
    kanjiIndex: 0,
    kanjiGroup: 'all',
    kanjiTab: 'write',
    kanjiRevealed: false,
    kanjiGuide: null,
    kanjiCharBlur: false,
    kanjiQuiz: null,
    grammarIndex: 0,
    practiceSet: 'A',
    practiceIndex: 0,
    practiceInput: '',
    practiceState: null,
    practiceRu: false,
    practiceRuBlur: false,
    practiceHand: false,
    practiceHandFor: null,
    hwSlide: 0,
    buildPicked: [],
    buildOrder: null,
    buildFor: null,
    listen: {},
    test: { started: false, index: 0, answers: {}, results: [], answered: false, score: 0, input: '' },
    review: { started: false, queue: [], index: 0, correct: 0, answered: false, input: '', repeated: {}, done: 0, results: [] },
    writing: null
  };

  /* ========================================================================
     Утилиты
     ======================================================================== */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function today() { return Store.todayKey(); }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }

  function dueLabel(card) {
    if (!card) return 'сегодня';
    if (card.due <= today()) return 'сегодня';
    const diff = Store.diffDays(today(), card.due);
    if (diff === 1) return 'завтра';
    if (diff < 5) return `через ${diff} дн.`;
    return formatDate(card.due);
  }

  function normEx(s) {
    return KANA.toHiragana(String(s || ''))
      .replace(/[～~〜\s\u3000。、,.!?！？「」『』（）()・…:：;；]/g, '');
  }

  function answerMatches(input, answers) {
    const kana = KANA.romajiToKana(input);
    return answers.some(a => KANA.matchKana(kana, a));
  }

  function kanjiRefs(word) {
    return [...new Set([...(word.kanji || '')].filter(c => /[\u4e00-\u9fff]/.test(c)))];
  }

  function kanjiReady(word) {
    const learned = Store.learnedKanjiSet();
    const refs = kanjiRefs(word);
    return refs.length > 0 && refs.every(c => learned.has(c));
  }

  function wordDisplay(word, opts) {
    const o = opts || {};
    if (o.kata || (o.wordPage && ui.wordKata)) return KANA.toKatakana(word.kana);
    const mode = Store.state.settings.kanji;
    if (mode === 'kana') return word.kana;
    if (mode === 'always' || o.forceKanji) return word.kanji || word.kana;
    return word.kanji && kanjiReady(word) ? word.kanji : word.kana;
  }

  function wordTarget(word) {
    return word.kana.replace(/[～~]/g, '');
  }

  function wordStatus(word) {
    const c = Store.getCard(word.id);
    if (!c || !c.seen) return { label: 'Новое', cls: 'blue' };
    if (c.due <= today()) return { label: 'К повторению', cls: 'orange' };
    if (c.reps >= 3) return { label: 'Закреплено', cls: 'green' };
    return { label: 'В изучении', cls: 'line' };
  }

  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  /* ========================================================================
     Речь
     ======================================================================== */
  let jaVoice = null;
  function refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    const v = speechSynthesis.getVoices();
    jaVoice = v.find(x => /^ja/i.test(x.lang)) || null;
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    speechSynthesis.onvoiceschanged = refreshVoices;
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) {
      toast('В этом браузере нет синтеза речи');
      return;
    }
    const clean = String(text || '').replace(/[～~＿\[\]]/g, '').replace(/…/g, '');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'ja-JP';
    u.rate = 0.86;
    u.pitch = 1;
    if (jaVoice) u.voice = jaVoice;
    speechSynthesis.speak(u);
  }

  /* ========================================================================
     Навигация и хром
     ======================================================================== */
  const PAGES = new Set(['home', 'kana', 'lesson', 'words', 'grammar', 'practice', 'listening', 'kanji', 'writing', 'test', 'review', 'progress']);
  const LESSON_PAGES = new Set(['lesson', 'words', 'grammar', 'practice', 'listening', 'kanji', 'writing', 'test']);

  function currentHashPage() {
    const h = location.hash.replace(/^#\/?/, '');
    return PAGES.has(h) ? h : 'home';
  }

  function navigate(page) {
    if (!$('#sheetBackdrop').hidden) closeSheet();
    if (currentHashPage() === page) {
      redraw();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      location.hash = page;
    }
  }

  function syncChrome() {
    const s = Store.state.settings;
    $('#streakVal').textContent = String(Store.streak());
    const soundBtn = $('#soundBtn');
    if (soundBtn) {
      soundBtn.innerHTML = `<svg><use href="#${s.sound ? 'i-sound' : 'i-mute'}"/></svg>`;
      soundBtn.setAttribute('aria-label', s.sound ? 'Выключить звук' : 'Включить звук');
    }
    const active = currentHashPage();
    $$('.topnav a, .tabbar a').forEach(a => {
      const nav = a.dataset.nav;
      a.classList.toggle('active', nav === active || (LESSON_PAGES.has(active) && nav === 'lesson'));
    });
  }

  function redraw() {
    syncChrome();
    const page = currentHashPage();
    ui.page = page;
    const renderers = {
      home: renderHome, kana: renderKana, lesson: renderLesson, words: renderWords,
      grammar: renderGrammar, practice: renderPractice, listening: renderListening,
      kanji: renderKanji, writing: renderWriting, test: renderTest, review: renderReview,
      progress: renderProgress
    };
    APP.innerHTML = (renderers[page] || renderHome)();
    mountPage(page);
    Handwriting.bindAll(APP);
    Handwriting.setGuide(APP, ui.hwGuide);
    layoutHwSliders();
    mountHwSliderGestures();
    mountRails();
    syncChrome();
  }

  function mountPage(page) {
    if (page === 'words') mountWords();
    if (page === 'practice') mountPractice();
    if (page === 'listening') mountAudio();
    if (page === 'kana') mountKana();
    if (page === 'writing') mountWriting();
    if (page === 'test') mountTest();
    if (page === 'review') mountReview();
  }

  /* ========================================================================
     Прогресс урока
     ======================================================================== */
  const SECTIONS = [
    { id: 'words', nav: 'words', title: 'Слова', jp: 'ことば', desc: '25 слов и 4 фразы урока: печатать, писать, слушать.', icon: '言' },
    { id: 'grammar', nav: 'grammar', title: 'Грамматика', jp: '文法', desc: 'は・です・じゃありません・か・も・の.', icon: '文' },
    { id: 'practice', nav: 'practice', title: 'Практика', jp: '練習', desc: 'Упражнения A–D и письмо от руки E.', icon: '練' },
    { id: 'listening', nav: 'listening', title: 'Аудирование', jp: '聴解', desc: '4 задания с аудио CD A-2 — A-5.', icon: '聴' },
    { id: 'kanji', nav: 'kanji', title: 'Кандзи', jp: '漢字', desc: 'Числа 1–10 и 16 кандзи из 漢字練習帳.', icon: '漢' },
    { id: 'writing', nav: 'writing', title: 'Письмо-эссе', jp: '作文', desc: 'Не прописи, а рассказ о себе по модели урока.', icon: '作文' },
    { id: 'test', nav: 'test', title: 'Проверка', jp: 'テスト', desc: '10 вопросов по всему уроку.', icon: '✓' }
  ];

  function sectionStat(id) {
    switch (id) {
      case 'words': {
        const seen = WORDS.filter(w => { const c = Store.getCard(w.id); return c && c.seen; }).length;
        return { done: seen, total: WORDS.length, pct: Math.round(seen / WORDS.length * 100) };
      }
      case 'grammar': {
        const done = Store.state.done.grammar.length;
        return { done, total: D.GRAMMAR.length, pct: Math.round(done / D.GRAMMAR.length * 100) };
      }
      case 'practice': {
        const done = Store.state.done.exercises.length;
        return { done, total: D.EXERCISES.length, pct: Math.round(done / D.EXERCISES.length * 100) };
      }
      case 'listening': {
        const done = Store.state.done.listening.length;
        return { done, total: D.LISTENING.length, pct: Math.round(done / D.LISTENING.length * 100) };
      }
      case 'kanji': {
        const done = Object.keys(Store.state.kanji).filter(c => Store.state.kanji[c].learned).length;
        return { done, total: D.KANJI.length, pct: Math.round(done / D.KANJI.length * 100) };
      }
      case 'writing':
        return { done: Store.state.done.writing ? 1 : 0, total: 1, pct: Store.state.done.writing ? 100 : 0 };
      case 'test':
        return { done: Store.state.done.test >= 8 ? 1 : 0, total: 1, pct: Store.state.done.test >= 8 ? 100 : 0, score: Store.state.done.test };
      default:
        return { done: 0, total: 1, pct: 0 };
    }
  }

  function lessonPct() {
    const pcts = SECTIONS.map(s => sectionStat(s.id).pct);
    return Math.round(pcts.reduce((a, b) => a + b, 0) / SECTIONS.length);
  }

  function overallPct() {
    const seen = WORDS.filter(w => { const c = Store.getCard(w.id); return c && c.seen; }).length;
    const kana = Store.kanaLearned('hiragana') + Store.kanaLearned('katakana');
    const kanji = Object.keys(Store.state.kanji).filter(c => Store.state.kanji[c].learned).length;
    const sections = SECTIONS.filter(s => sectionStat(s.id).pct === 100).length;
    return Math.round(
      Math.min(100, (seen / WORDS.length) * 45 + (kana / 92) * 20 + (kanji / D.KANJI.length) * 15 + (sections / SECTIONS.length) * 20)
    );
  }

  function nextStep() {
    if (Store.kanaLearned('hiragana') < 10) {
      return { nav: 'kana', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Начни с хираганы', text: 'Освой базовые знаки — без них слова читаются тяжело.', btn: 'К азбуке' };
    }
    if (Store.dueTotal(WORD_IDS) > 0) {
      return { nav: 'review', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Пора повторить', text: `Тебя ждут ${Store.dueTotal(WORD_IDS)} ${plural(Store.dueTotal(WORD_IDS), 'карточка', 'карточки', 'карточек')}. 3–5 минут — и слова останутся в памяти.`, btn: 'Повторить' };
    }
    const stat = sectionStat('words');
    if (stat.pct < 100) {
      return { nav: 'words', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Учим слова урока', text: 'Пиши каждое слово — так оно запоминается быстрее всего.', btn: 'К словам' };
    }
    if (sectionStat('grammar').pct < 100) {
      return { nav: 'grammar', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Разбери грамматику', text: '7 моделей урока: は, です, じゃありません, か, も, の.', btn: 'К грамматике' };
    }
    if (sectionStat('practice').pct < 100) {
      return { nav: 'practice', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Закрепи на практике', text: 'Упражнения из учебника и рабочей тетради.', btn: 'К практике' };
    }
    if (sectionStat('listening').pct < 100) {
      return { nav: 'listening', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Послушай живую речь', text: '4 коротких задания с CD A-2 — A-5.', btn: 'К аудированию' };
    }
    if (sectionStat('kanji').pct < 100) {
      return { nav: 'kanji', eyebrow: 'СЛЕДУЮЩИЙ ШАГ', title: 'Добавь кандзи', text: 'Числа и 16 кандзи откроют слова в кандзи-записи.', btn: 'К кандзи' };
    }
    return { nav: 'test', eyebrow: 'ФИНАЛЬНЫЙ ШАГ', title: 'Проверь урок 1', text: '10 вопросов. 8 из 10 — и урок можно считать пройденным.', btn: 'Пройти тест' };
  }

  /* ========================================================================
     ГЛАВНАЯ
     ======================================================================== */
  function renderHome() {
    const due = Store.dueTotal(WORD_IDS);
    const newCount = Math.min(Store.state.settings.dailyNew, Store.newCards(WORD_IDS).length);
    const kanaDone = Store.kanaLearned('hiragana') + Store.kanaLearned('katakana');
    const next = nextStep();
    const pct = overallPct();
    const seen = WORDS.filter(w => { const c = Store.getCard(w.id); return c && c.seen; }).length;

    return `
    <section class="screen">
      <div class="home-hero">
        <div class="hero-copy">
          <div class="eyebrow">N5 · MINNA NO NIHONGO I · УРОК 1</div>
          <h1>Японский<br><span class="dim">по кусочкам.</span></h1>
          <p class="lead">Пиши слова, слушай речь и повторяй в нужные интервалы. Пять минут в метро — уже прогресс.</p>
          <div class="hero-actions">
            <button class="btn btn-dark" data-nav="${next.nav}">${esc(next.btn)} <span class="arrow">→</span></button>
            <button class="btn btn-light" data-nav="lesson">Урок 1</button>
          </div>
          <div class="hero-meta">
            <span class="chip green">Пройдено ${pct}%</span>
            <span class="chip">${seen} из ${WORDS.length} слов</span>
            <span class="chip">${kanaDone} / 92 каны</span>
          </div>
        </div>
        <div class="hero-glyph" aria-hidden="true">あ</div>
      </div>

      <h2 class="sr-only">Твой день</h2>
      <div class="today-grid">
        <article class="stat-card accent" data-nav="review" role="link" tabindex="0">
          <div class="stat-label">К повторению</div>
          <div class="stat-value">${due}<small> ${plural(due, 'карточка', 'карточки', 'карточек')}</small></div>
          <div class="stat-sub">${due ? 'Лучше сегодня, пока свежо' : 'Всё повторено — красиво'}</div>
        </article>
        <article class="stat-card" data-nav="words" role="link" tabindex="0">
          <div class="stat-label">Новые слова</div>
          <div class="stat-value">${newCount}<small> / ${Store.state.settings.dailyNew}</small></div>
          <div class="stat-sub">дневная норма</div>
        </article>
        <article class="stat-card" data-nav="kana" role="link" tabindex="0">
          <div class="stat-label">Азбука</div>
          <div class="stat-value">${kanaDone}<small> / 92</small></div>
          <div class="stat-sub">хирагана + катакана</div>
        </article>
        <article class="stat-card" data-nav="progress" role="link" tabindex="0">
          <div class="stat-label">Серия</div>
          <div class="stat-value">${Store.streak()}<small> ${plural(Store.streak(), 'день', 'дня', 'дней')}</small></div>
          <div class="stat-sub">занимайся понемногу</div>
        </article>
      </div>

      <div class="continue-card">
        <div>
          <div class="eyebrow">${esc(next.eyebrow)}</div>
          <h3>${esc(next.title)}</h3>
          <p>${esc(next.text)}</p>
        </div>
        <button class="btn btn-dark" data-nav="${next.nav}">${esc(next.btn)} <span class="arrow">→</span></button>
      </div>

      <div class="section-title-row">
        <div><div class="eyebrow">МАРШРУТ</div><h2>Твой путь к N5</h2></div>
        <span class="hint">урок 1 из 25</span>
      </div>
      <div class="roadmap">
        <article class="road-card" data-nav="kana" role="link" tabindex="0">
          <div class="road-icon ${kanaDone >= 92 ? 'done' : ''}">あ</div>
          <div class="road-meta">ЭТАП 0 · ДО УРОКА</div>
          <h3>Хирагана и катакана</h3>
          <p>${kanaDone >= 92 ? 'Обе азбуки освоены. Можно читать всё.' : 'Научись читать и писать 92 базовых знака.'}</p>
          <span class="text-link">К азбуке <span class="arrow">→</span></span>
        </article>
        <article class="road-card" data-nav="lesson" role="link" tabindex="0">
          <div class="road-icon">01</div>
          <div class="road-meta">ЭТАП 1 · СЕЙЧАС</div>
          <h3>Урок 1. はじめまして</h3>
          <p>Слова, грамматика, практика, аудирование, кандзи и письмо — всё в одном месте.</p>
          <span class="text-link">Открыть урок <span class="arrow">→</span></span>
        </article>
        <article class="road-card locked">
          <div class="lock">скоро</div>
          <div class="road-icon">02</div>
          <div class="road-meta">ЭТАП 2 · ДАЛЬШЕ</div>
          <h3>Урок 2. Это и то</h3>
          <p>Указательные слова, の и новые предметы. Откроется после урока 1.</p>
          <span class="text-link dim">Пока закрыто</span>
        </article>
      </div>

      <div class="quote-card">
        <span class="jp">少しずつ、毎日。</span>
        <span>Понемногу, каждый день — это и есть метод.</span>
      </div>
    </section>`;
  }

  /* ========================================================================
     УРОК — ОБЗОР
     ======================================================================== */
  function renderLesson() {
    const pct = lessonPct();
    const seen = WORDS.filter(w => { const c = Store.getCard(w.id); return c && c.seen; }).length;
    return `
    <section class="screen">
      <div class="lesson-hero">
        <div>
          <div class="eyebrow">МИННА НО НИХОНГО · УРОК 01</div>
          <h1>はじめまして</h1>
          <p class="lead">Первое знакомство: представить себя, назвать профессию, спросить имя и возраст.</p>
          <div class="lesson-meter">
            <div class="ring" style="--p:${pct}"><b>${pct}%</b></div>
            <div class="progress-line" style="flex:1">
              <div class="track"><i style="width:${pct}%"></i></div>
            </div>
          </div>
          <div class="hero-meta">
            <span class="chip">${seen}/${WORDS.length} слов</span>
            <span class="chip">${Store.state.done.grammar.length}/${D.GRAMMAR.length} моделей</span>
            <span class="chip">${Store.state.done.exercises.length}/${D.EXERCISES.length} упражнений</span>
          </div>
        </div>
        <div class="hero-kanji" aria-hidden="true">初</div>
      </div>

      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson" class="active">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="lesson-sections">
        ${SECTIONS.map(s => {
          const st = sectionStat(s.id);
          return `
          <a class="section-card ${st.pct === 100 ? 'done' : ''}" href="#${s.nav}" data-nav="${s.nav}">
            <span class="icon-box">${s.icon}</span>
            <div class="section-main">
              <div class="section-top"><h3>${s.title}</h3><span class="chip ${st.pct === 100 ? 'green' : 'line'}">${st.done}/${st.total}</span></div>
              <p>${s.desc}</p>
              <div class="section-progress progress-line"><span class="track"><i style="width:${st.pct}%"></i></span><span class="pct">${st.pct}%</span></div>
            </div>
            <span class="go">→</span>
          </a>`;
        }).join('')}
      </div>

      <div class="quote-card">
        <span class="jp">初めまして。どうぞよろしく。</span>
        <span>Приятно познакомиться. Будем друзьями.</span>
      </div>

      <p class="hint" style="margin-top:18px;color:var(--faint);font-size:11px;line-height:1.6">
        Материалы урока собраны из: 本冊 (文型・例文・会話・練習), 標準問題集, 漢字練習帳, 聴解タスク25, 作文ワークブック.
      </p>
    </section>`;
  }

  /* ========================================================================
     СЛОВА
     ======================================================================== */
  function currentWord() {
    return WORDS[Math.max(0, Math.min(WORDS.length - 1, ui.wordIndex))];
  }

  function resetWordState() {
    ui.wordRevealed = false;
    ui.wordHintCount = 0;
    ui.wordGraded = false;
    ui.wordAnswered = false;
    ui.wordInput = '';
    ui.wordKata = false;
    ui.wordForceKanji = false;
    ui.hwSlide = 0;
  }

  function wordRailHTML() {
    return WORDS.map((w, i) => {
      const c = Store.getCard(w.id);
      let cls = '';
      if (i === ui.wordIndex) cls += ' active';
      if (c && c.reps >= 3) cls += ' known';
      else if (c && c.due <= today()) cls += ' due';
      return `<button class="word-dot${cls}" data-action="word-goto" data-i="${i}" aria-label="Слово ${i + 1}">${String(i + 1).padStart(2, '0')}</button>`;
    }).join('');
  }

  function wordSideHTML(word) {
    const c = Store.getCard(word.id);
    const st = wordStatus(word);
    const stat = sectionStat('words');
    return `
      <div class="side-card">
        <h4>ПРОГРЕСС СЛОВ</h4>
        <div class="progress-line"><div class="track"><i style="width:${stat.pct}%"></i></div><span class="pct">${stat.pct}%</span></div>
        <div class="side-row" style="margin-top:12px"><span>Изучено</span><b>${stat.done} / ${stat.total}</b></div>
        <div class="side-row"><span>Статус</span><b>${st.label}</b></div>
      </div>
      <div class="side-card">
        <h4>ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ</h4>
        <div class="side-row"><span>Следующий раз</span><b>${c ? dueLabel(c) : 'сегодня'}</b></div>
        <div class="side-row"><span>Интервал</span><b>${c && c.interval ? c.interval + ' ' + plural(c.interval, 'день', 'дня', 'дней') : 'скоро'}</b></div>
        <div class="side-row"><span>Повторов</span><b>${c ? c.reps : 0}</b></div>
        <div class="side-row"><span>Ошибок</span><b>${c ? c.bad : 0}</b></div>
        <p style="margin:12px 0 0;color:var(--faint);font-size:10.5px;line-height:1.55">Интервалы 1 → 3 → 7 дней, далее × коэффициент. Если ошибся — карточка возвращается.</p>
      </div>
      <div class="side-card">
        <h4>ПОДСКАЗКА</h4>
        <p style="font-size:12px;color:var(--muted);line-height:1.6">${esc(word.note || 'Печатай ромадзи — приложение само превратит его в кану.')}</p>
      </div>`;
  }

  function writeGuideText(word) {
    if (ui.wordForceKanji && word.kanji) return word.kanji;
    return ui.wordKata ? KANA.toKatakana(word.kana) : word.kana;
  }

  function hwGuideHTML(char, size, opts) {
    const o = opts || {};
    const paths = (window.STROKE_DATA || {})[char];
    const opacity = typeof o.opacity === 'number' ? ` style="opacity:${o.opacity}"` : '';
    if (paths && paths.length) {
      return `<div class="hw-guide"${opacity}><svg class="stroke-guide" viewBox="0 0 109 109" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        ${paths.map(d => `<path class="stroke-base" d="${esc(d)}"/>`).join('')}
      </svg></div>`;
    }
    return `<div class="hw-guide hw-guide-fallback"${opacity}><span style="font-size:${Math.round(size * 0.66)}px">${esc(char)}</span></div>`;
  }

  function hwCellHTML(char, size, opts) {
    const o = opts || {};
    const study = o.study ? ` data-study="${esc(o.study)}"` : '';
    const mode = o.mode ? ` data-mode="${esc(o.mode)}"` : '';
    const hintClass = o.noArrows ? ' hint-no-arrows' : '';
    return `<div class="hw-cell${hintClass}" data-char="${esc(char)}" data-size="${size}"${study}${mode}>
      ${hwGuideHTML(char, size, o)}
      <canvas class="hw-draw"></canvas>
    </div>`;
  }

  function hwCells(str, size) {
    const chars = hwChars(str);
    return `<div class="hw-grid">${chars.map(c => hwCellHTML(c, size)).join('')}</div>`;
  }

  function wordModeHTML(word) {
    if (ui.wordMode === 'card') {
      const showRu = ui.wordRevealed;
      return `
        <div class="word-focus">
          <div class="word-furigana">${word.kanji && wordDisplay(word, { wordPage: true }) === word.kanji ? esc(word.kana) : ''}</div>
          <div class="word-big ${/[\u4e00-\u9fff]/.test(wordDisplay(word, { wordPage: true })) ? 'kanji' : ''}">${esc(wordDisplay(word, { wordPage: true }))}</div>
          <div class="word-romaji">${esc(word.romaji)}</div>
          <div class="word-ru" ${showRu ? '' : 'style="filter:blur(9px);user-select:none"'}>${esc(word.ru)}</div>
          <div class="word-note">${esc(word.note || '')}</div>
        </div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(wordTarget(word))}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
          <button class="btn btn-light" data-action="word-reveal">${showRu ? 'Скрыть перевод' : 'Показать перевод'}</button>
        </div>
        ${showRu ? `
          <div class="typing-actions" style="margin-top:18px">
            <button class="btn btn-outline" data-action="word-rate" data-q="1">Не помню</button>
            <button class="btn btn-light" data-action="word-rate" data-q="4">Помню</button>
            <button class="btn btn-dark" data-action="word-rate" data-q="5">Легко</button>
          </div>` : ''}
      `;
    }

    if (ui.wordMode === 'write') {
      const guideText = writeGuideText(word);
      const slider = isNarrow() && hwChars(guideText).length > 1;
      return `
        <div class="word-focus">
          <div class="word-ru" style="margin-top:0">${esc(word.ru)}</div>
          <div class="word-romaji" style="margin-top:6px">${esc(word.romaji)}</div>
          <div class="word-note">${esc(word.note || '')}</div>
        </div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(wordTarget(word))}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
        </div>
        <div class="hw-wrap">
          <div class="hw-toolbar">
            <span class="eyebrow">ОБВЕДИ И ПРОПИШИ</span>
            <div class="typing-actions" style="margin:0">
              <button class="btn btn-sm btn-ghost" data-action="hw-guide">${ui.hwGuide ? 'Скрыть образец' : 'Показать образец'}</button>
              <button class="btn btn-sm btn-outline" data-action="hw-clear">Очистить</button>
            </div>
          </div>
          <div id="hwGrid"${slider ? ' class="hw-slider-host"' : ''}>${slider ? hwSliderHTML(guideText, sliderCellSize()) : hwCells(guideText, responsiveSize(148, 132))}</div>
          <div class="typing-actions">
            <button class="btn btn-dark" data-action="hw-check">Проверить написание</button>
          </div>
          <div class="feedback info" id="wordFeedback">Пиши пальцем или мышкой. ● — начало штриха, ▲ — направление.</div>
        </div>`;
    }

    // type
    return `
      <div class="word-focus">
        <div class="word-big" style="font-size:clamp(28px,5vw,40px);letter-spacing:-.02em;font-family:var(--font);color:var(--ink)">${esc(word.ru)}</div>
        <div class="word-note">${esc(word.note || '')}</div>
        ${ui.wordKata || ui.wordForceKanji ? `<div class="word-note" style="margin-top:12px;font-family:var(--font-jp);font-size:20px;color:var(--ink-2)">
          ${ui.wordKata ? esc(KANA.toKatakana(word.kana)) : esc(word.kanji || word.kana)}
          <span style="font-family:var(--font);font-size:10px;color:var(--faint);display:block;margin-top:3px">${ui.wordKata ? 'катакана для чтения' : 'кандзи-запись'}</span>
        </div>` : ''}
      </div>
      <div class="word-tools">
        <button class="btn btn-outline audio-round" data-speak="${esc(wordTarget(word))}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
        <button class="btn btn-outline" data-action="word-hint">Подсказка</button>
      </div>
      <div class="typing-area">
        <div class="typing-label">НАПИШИ ПО-ЯПОНСКИ</div>
        <div class="typing-box-wrap">
          <input class="typing-input" id="wordInput" value="${esc(ui.wordInput)}" placeholder="romaji → かな" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="text">
          <button class="typing-submit" data-action="word-check" aria-label="Проверить"><svg><use href="#i-check"/></svg></button>
        </div>
        <div class="typing-preview" id="wordPreview">${ui.wordInput ? esc(KANA.romajiToKana(ui.wordInput)) : '<span class="hint">например, watashi → わたし</span>'}</div>
        <div class="typing-actions">
          <button class="btn btn-light btn-sm" data-action="word-reveal">Показать ответ</button>
          <button class="btn btn-ghost btn-sm" data-action="word-next">Пропустить</button>
        </div>
        <div class="feedback" id="wordFeedback">${ui.wordAnswered ? '' : 'Введи слово ромадзи. Enter — проверить.'}</div>
      </div>`;
  }

  function wordCardHTML() {
    const word = currentWord();
    const st = wordStatus(word);
    return `
      <article class="word-card glass" id="wordCard">
        <div class="word-card-top">
          <span class="counter">СЛОВО ${String(ui.wordIndex + 1).padStart(2, '0')} / ${WORDS.length}</span>
          <span class="chip ${st.cls}" id="wordStatus">${st.label}</span>
        </div>
        ${wordModeHTML(word)}
        <div class="word-bottom">
          <button class="btn btn-outline btn-sm" data-action="word-prev">← Назад</button>
          <button class="btn btn-dark" data-action="word-next">${ui.wordIndex === WORDS.length - 1 ? 'В начало' : 'Следующее слово'} <span class="arrow">→</span></button>
        </div>
      </article>`;
  }

  function renderWords() {
    ui.wordIndex = Math.max(0, Math.min(WORDS.length - 1, ui.wordIndex));
    if (!WORDS.length) return '<section class="screen">Нет слов</section>';
    const stat = sectionStat('words');
    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 1</div>
          <h1>Слова<span class="dim">.</span></h1>
          <p class="lead">Печатай, пиши от руки и слушай. Каждое слово возвращается по интервалам.</p>
        </div>
        <div class="head-aside">
          <span class="chip">${stat.done}/${stat.total}</span>
          <span class="chip green">${stat.pct}%</span>
        </div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words" class="active">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="practice-head">
        <div class="segmented" role="tablist" aria-label="Режим слова">
          <button data-action="word-mode" data-mode="type" class="${ui.wordMode === 'type' ? 'active' : ''}">Печатать</button>
          <button data-action="word-mode" data-mode="write" class="${ui.wordMode === 'write' ? 'active' : ''}">Писать</button>
          <button data-action="word-mode" data-mode="card" class="${ui.wordMode === 'card' ? 'active' : ''}">Карточка</button>
        </div>
        <div class="segmented" role="tablist" aria-label="Показ">
          <button data-action="word-kata" class="${ui.wordKata ? 'active' : ''}">カタカナ</button>
          ${currentWord().kanji ? `<button data-action="word-kanji" class="${ui.wordForceKanji ? 'active' : ''}">漢字</button>` : ''}
        </div>
      </div>

      <div class="word-rail-wrap">
        <div class="word-rail">${wordRailHTML()}</div>
      </div>

      <div class="word-layout">
        <div id="wordCardWrap">${wordCardHTML()}</div>
        <aside class="word-side" id="wordSide">${wordSideHTML(currentWord())}</aside>
      </div>
    </section>`;
  }

  function mountWords() {
    Handwriting.bindAll($('#wordCardWrap') || APP);
    layoutHwSliders();
    mountHwSliderGestures();
    const input = $('#wordInput');
    if (input) {
      input.addEventListener('input', () => {
        ui.wordInput = input.value;
        const preview = $('#wordPreview');
        if (preview) preview.innerHTML = input.value
          ? esc(KANA.romajiToKana(input.value))
          : '<span class="hint">например, watashi → わたし</span>';
        input.classList.remove('good', 'bad');
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); checkWordTyping(); }
      });
      setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 160);
    }
  }

  function refreshWordCard() {
    const wrap = $('#wordCardWrap');
    if (wrap) wrap.innerHTML = wordCardHTML();
    const side = $('#wordSide');
    if (side) side.innerHTML = wordSideHTML(currentWord());
    Handwriting.bindAll($('#wordCardWrap') || APP);
    layoutHwSliders();
    mountHwSliderGestures();
    const input = $('#wordInput');
    if (input) {
      input.addEventListener('input', () => {
        ui.wordInput = input.value;
        const preview = $('#wordPreview');
        if (preview) preview.innerHTML = input.value ? esc(KANA.romajiToKana(input.value)) : '<span class="hint">например, watashi → わたし</span>';
        input.classList.remove('good', 'bad');
      });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); checkWordTyping(); }
      });
      try { input.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function wordFeedback(html, type) {
    const f = $('#wordFeedback');
    if (!f) return;
    f.className = 'feedback ' + (type || 'info');
    f.innerHTML = html;
  }

  function gradeWord(q) {
    const w = currentWord();
    Store.grade(w.id, q);
    ui.wordGraded = true;
    return Store.getCard(w.id);
  }

  function checkWordTyping() {
    const input = $('#wordInput');
    if (!input) return;
    const word = currentWord();
    const raw = input.value;
    if (!raw.trim()) { input.focus(); return; }
    const kana = KANA.romajiToKana(raw);
    const ok = KANA.matchKana(kana, word.kana);
    ui.wordInput = raw;

    if (ok) {
      if (!ui.wordGraded) gradeWord(ui.wordHintCount > 0 ? 3 : 5);
      ui.wordAnswered = true;
      input.classList.remove('bad');
      input.classList.add('good');
      Sound.correct();
      wordFeedback(`Верно: <span class="answer">${esc(word.kana)}</span><span class="small">${esc(word.kanji || '')} · ${esc(word.ru)}</span>`, 'success');
      const status = $('#wordStatus');
      const st = wordStatus(word);
      if (status) { status.className = 'chip ' + st.cls; status.textContent = st.label; }
      const side = $('#wordSide');
      if (side) side.innerHTML = wordSideHTML(word);
      // Автоматически к следующему слову не переходим, чтобы можно было посмотреть ответ.
    } else {
      if (!ui.wordGraded) gradeWord(1);
      ui.wordAnswered = true;
      input.classList.remove('good');
      input.classList.add('bad');
      Sound.wrong();
      wordFeedback(`Не совсем. Правильно: <span class="answer">${esc(word.kana)}</span><span class="small">${esc(word.romaji)} · ${esc(word.ru)}</span>`, 'error');
      const status = $('#wordStatus');
      const st = wordStatus(word);
      if (status) { status.className = 'chip ' + st.cls; status.textContent = st.label; }
      const side = $('#wordSide');
      if (side) side.innerHTML = wordSideHTML(word);
    }
  }

  /* ========================================================================
     АЗБУКА
     ======================================================================== */
  function kanaList() {
    const rows = KANA.rowsFor(ui.kanaMode);
    return rows.flat().filter(Boolean);
  }

  function kanaAll() {
    return [
      ...KANA.rowsFor(ui.kanaMode).flat().filter(Boolean),
      ...KANA.voicedFor(ui.kanaMode).flat().filter(Boolean),
      ...KANA.combosFor(ui.kanaMode)
    ];
  }

  function kanaRec(mode, char) {
    return (Store.state.kana[mode] || {})[char] || null;
  }

  function kanaReading(char) {
    const found = kanaAll().find(x => x[0] === char);
    return found ? found[1] : '';
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function studyHint(writes, override) {
    if (override === false) return { opacity: 0, noArrows: true, label: 'скрыт' };
    if (override === true) return { opacity: 1, noArrows: false, label: 'полный' };
    const w = Math.max(0, writes || 0);
    if (w < 2) return { opacity: 1, noArrows: false, label: 'полный' };
    if (w < 4) return { opacity: 0.62, noArrows: false, label: 'слабее' };
    if (w < 5) return { opacity: 0.4, noArrows: true, label: 'контур' };
    if (w < 7) return { opacity: 0.18, noArrows: true, label: 'почти без образца' };
    return { opacity: 0, noArrows: true, label: 'по памяти' };
  }

  function studyDots(done, total) {
    return `<div class="study-dots" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>`;
  }

  function applyStudyGuide(root, visible) {
    $$('.hw-guide', root).forEach(g => { g.style.opacity = visible ? '1' : '0'; });
    $$('.hw-cell', root).forEach(cell => {
      cell.classList.toggle('guide-off', !visible);
      cell.classList.toggle('hint-no-arrows', !visible);
    });
  }

  function stepKana(delta) {
    const all = kanaAll();
    let i = all.findIndex(x => x[0] === ui.kanaSelected);
    if (i < 0) i = 0;
    const next = all[(i + delta + all.length) % all.length];
    ui.kanaSelected = next[0];
    ui.kanaQuiz = null;
    ui.kanaRevealed = false;
    ui.kanaGuide = null;
    ui.kanaCharBlur = false;
    redraw();
  }

  function kanaRailHTML(selected) {
    return kanaAll().map(([char, romaji]) => {
      const rec = kanaRec(ui.kanaMode, char);
      const cls = (selected === char ? ' active' : '') + (rec && rec.learned ? ' known' : '') + (char.length > 1 ? ' wide' : '');
      return `<button class="word-dot kana-dot${cls}" data-action="kana-select" data-char="${esc(char)}" aria-label="${esc(char)} — ${esc(romaji)}" title="${esc(char)} — ${esc(romaji)}">${char}</button>`;
    }).join('');
  }

  function kanaSideHTML(selected, reading, rec) {
    const learnedCount = Store.kanaLearned(ui.kanaMode);
    const pct = Math.round(learnedCount / 46 * 100);
    const writes = rec ? (rec.writes || 0) : 0;
    const learned = !!(rec && rec.learned);
    const review = learned ? Store.kanaReview(ui.kanaMode, selected) : { done: 0, total: 3, complete: false };
    const working = kanaList().filter(([char]) => {
      const r = kanaRec(ui.kanaMode, char);
      return r && !r.learned && (r.writes || 0) > 0;
    }).length;
    return `
      <div class="side-card">
        <h4>ПРОГРЕСС АЗБУКИ</h4>
        <div class="progress-line"><div class="track"><i style="width:${pct}%"></i></div><span class="pct">${pct}%</span></div>
        <div class="side-row" style="margin-top:12px"><span>Изучено</span><b>${learnedCount} / 46</b></div>
        <div class="side-row"><span>В работе</span><b>${working}</b></div>
        <div class="side-row"><span>Статус знака</span><b>${learned ? 'Изучен' : writes ? 'В изучении' : 'Новый'}</b></div>
      </div>
      <div class="side-card">
        <h4>ЭТОТ ЗНАК</h4>
        <div class="side-row"><span>Чтение</span><b>${esc(reading)}</b></div>
        <div class="side-row"><span>Правильно написано</span><b>${learned ? '✓ 7 / 7' : `${Math.min(7, writes)} / 7`}</b></div>
        ${learned ? `<div class="side-row"><span>Повторение сегодня</span><b>${review.done} / 3</b></div>` : ''}
        <div class="side-row"><span>Ошибок</span><b>${rec ? (rec.bad || 0) : 0}</b></div>
      </div>
      <div class="side-card">
        <h4>КАК УЧИМСЯ</h4>
        <p style="font-size:12px;color:var(--muted);line-height:1.6">7 правильных написаний — знак изучен. Для повторения — 3 написания. С каждым разом образец слабее: сначала по стрелкам, потом по памяти.</p>
      </div>`;
  }

  function kanaWriteHTML(selected, reading, rec) {
    const writes = rec ? (rec.writes || 0) : 0;
    const learned = !!(rec && rec.learned);
    const review = learned ? Store.kanaReview(ui.kanaMode, selected) : { done: 0, total: 3, complete: false };
    const done = learned ? review.done : Math.min(7, writes);
    const total = learned ? 3 : 7;
    const hint = studyHint(writes, ui.kanaGuide);
    const guideVisible = hint.opacity > 0;
    return `
      <div class="study-focus">
        <div class="study-char${ui.kanaCharBlur ? ' blurred' : ''}" data-action="kana-char-blur" role="button" tabindex="0" title="${ui.kanaCharBlur ? 'Показать знак' : 'Скрыть знак'}">${esc(selected)}</div>
        <div class="study-romaji">${esc(reading)}</div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(selected)}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
          <button class="btn btn-light btn-sm" data-action="kana-char-blur">${ui.kanaCharBlur ? 'Показать знак' : 'Скрыть знак'}</button>
        </div>
      </div>
      <div class="hw-wrap">
        <div class="hw-toolbar">
          <div>
            <div class="eyebrow">ОБВЕДИ И ПРОПИШИ</div>
            <div class="study-headline">${learned ? `Повторение: ${done} / 3` : `Правильно написано: ${done} / 7`}</div>
            ${studyDots(done, total)}
          </div>
          <div class="typing-actions" style="margin:0">
            <button class="btn btn-sm btn-ghost" data-action="kana-guide">${guideVisible ? 'Скрыть образец' : 'Показать образец'}</button>
            <button class="btn btn-sm btn-outline" data-action="hw-clear">Очистить</button>
          </div>
        </div>
        <div id="hwGrid" class="study-grid" data-study="kana">${hwCellHTML(selected, studyCellSize(), {
          study: 'kana', mode: ui.kanaMode, opacity: hint.opacity, noArrows: hint.noArrows
        })}</div>
        <div class="typing-actions">
          <button class="btn btn-dark" data-action="hw-check">Проверить написание</button>
        </div>
        <div class="feedback info" id="wordFeedback">${learned
          ? (review.complete ? 'Повторение на сегодня выполнено — красиво.' : `Напиши знак правильно ещё ${3 - review.done} ${plural(3 - review.done, 'раз', 'раза', 'раз')}.`)
          : 'Пиши пальцем или мышкой. ● — начало штриха, ▲ — направление. С каждым правильным повтором образец будет слабее.'}</div>
      </div>`;
  }

  function kanaCardModeHTML(selected, reading) {
    const revealed = ui.kanaRevealed;
    return `
      <div class="study-focus">
        <div class="study-char">${esc(selected)}</div>
        <div class="study-romaji" ${revealed ? '' : 'style="filter:blur(9px);user-select:none"'}>${esc(reading)}</div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(selected)}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
          <button class="btn btn-light" data-action="kana-reveal">${revealed ? 'Скрыть чтение' : 'Показать чтение'}</button>
        </div>
        <div class="word-note">${revealed ? `Звучание: ${esc(reading)}` : 'Вспомни, как читается знак, и произнеси вслух.'}</div>
      </div>`;
  }

  function buildKanaQuiz(char) {
    const pool = kanaAll();
    const target = pool.find(x => x[0] === char) || pool[0];
    const readings = shuffle([...new Set(pool.map(x => x[1]))].filter(r => r !== target[1]));
    const options = shuffle([target[1], ...readings.slice(0, 3)]);
    return { char: target[0], answer: target[1], options, answered: false, picked: -1 };
  }

  function kanaQuizHTML(selected, reading) {
    let q = ui.kanaQuiz;
    if (!q || q.char !== selected || !Array.isArray(q.options)) {
      q = buildKanaQuiz(selected);
      ui.kanaQuiz = q;
    }
    const correctIndex = q.options.indexOf(q.answer);
    return `
      <div class="study-focus" style="padding-bottom:0">
        <div class="eyebrow">ВЫБЕРИ ПРАВИЛЬНОЕ ЧТЕНИЕ</div>
        <div class="study-char">${esc(q.char)}</div>
      </div>
      <div class="option-list study-quiz">
        ${q.options.map((o, i) => {
          let cls = '';
          if (q.answered) {
            if (i === correctIndex) cls = ' correct';
            else if (i === q.picked) cls = ' wrong';
          }
          return `<button class="option-btn${cls}" data-action="kana-quiz-choice" data-i="${i}" ${q.answered ? 'disabled' : ''}>
            <span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="typing-actions" style="margin-top:16px">
        <button class="btn btn-outline btn-sm" data-action="speak" data-speak="${esc(q.char)}">Слушать знак</button>
        <button class="btn ${q.answered ? 'btn-dark' : 'btn-light'}" data-action="kana-quiz-next">${q.answered ? 'Следующий знак' : 'Другой знак'} <span class="arrow">→</span></button>
      </div>
      ${q.answered ? `<div class="feedback ${q.picked === correctIndex ? 'success' : 'error'}" style="margin-top:14px">${q.picked === correctIndex
        ? `Верно: <span class="answer">${esc(q.answer)}</span>`
        : `Правильно: <span class="answer">${esc(q.answer)}</span>`}</div>` : ''}`;
  }

  function newKanaQuiz() {
    const pool = kanaAll();
    let x = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (pool.length > 1 && x[0] === ui.kanaSelected && guard++ < 12) {
      x = pool[Math.floor(Math.random() * pool.length)];
    }
    ui.kanaSelected = x[0];
    ui.kanaTab = 'quiz';
    ui.kanaRevealed = false;
    ui.kanaQuiz = buildKanaQuiz(x[0]);
    redraw();
  }

  function renderKana() {
    const mode = ui.kanaMode;
    const rows = KANA.rowsFor(mode);
    const voiced = KANA.voicedFor(mode);
    const combos = KANA.combosFor(mode);
    const learned = Store.kanaLearned(mode);
    const pct = Math.round(learned / 46 * 100);
    const all = kanaAll();
    if (!all.some(x => x[0] === ui.kanaSelected)) {
      ui.kanaSelected = mode === 'hiragana' ? 'あ' : 'ア';
    }
    const selected = ui.kanaSelected;
    const reading = kanaReading(selected);
    const rec = kanaRec(mode, selected);
    const idx = all.findIndex(x => x[0] === selected);
    const learnedChar = !!(rec && rec.learned);
    const inWork = rec && !rec.learned && (rec.writes || 0) > 0;
    const status = learnedChar ? { label: 'Изучено', cls: 'green' } : inWork ? { label: 'В изучении', cls: 'line' } : { label: 'Новый знак', cls: 'blue' };

    const cell = (x) => x ? `
      <button class="kana-cell ${selected === x[0] ? 'active' : ''} ${(kanaRec(mode, x[0]) || {}).learned ? 'learned' : ''}"
        data-action="kana-select" data-char="${esc(x[0])}" data-scroll="1" aria-label="${esc(x[0])} — ${esc(x[1])}">
        <span class="char">${x[0]}</span><span class="romaji">${x[1]}</span>
      </button>` : '<span class="kana-cell blank"></span>';

    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">ЭТАП 0 · ПИСЬМЕННОСТЬ</div>
          <h1>${mode === 'hiragana' ? 'Хирагана' : 'Катакана'}<span class="dim">.</span></h1>
          <p class="lead">Пиши знаки от руки: 7 правильных написаний — и знак изучен. Для повторения хватит 3.</p>
        </div>
        <div class="head-aside">
          <span class="chip">${learned} / 46</span>
          <span class="chip ${pct === 100 ? 'green' : 'line'}">${pct}%</span>
        </div>
      </div>

      <div class="kana-toolbar" style="margin-top:0">
        <div class="segmented" role="tablist" aria-label="Режим азбуки">
          <button data-action="kana-tab" data-tab="write" class="${ui.kanaTab === 'write' ? 'active' : ''}">Писать</button>
          <button data-action="kana-tab" data-tab="card" class="${ui.kanaTab === 'card' ? 'active' : ''}">Карточка</button>
          <button data-action="kana-tab" data-tab="quiz" class="${ui.kanaTab === 'quiz' ? 'active' : ''}">Проверка</button>
        </div>
        <div class="segmented" role="tablist" aria-label="Азбука">
          <button data-action="kana-mode" data-mode="hiragana" class="${mode === 'hiragana' ? 'active' : ''}">Хирагана</button>
          <button data-action="kana-mode" data-mode="katakana" class="${mode === 'katakana' ? 'active' : ''}">Катакана</button>
        </div>
        <span class="hint" style="margin-left:auto;color:var(--faint);font-size:11px">${mode === 'hiragana' ? 'あいうえお' : 'アイウエオ'} · 7 правильных написаний</span>
      </div>

      <div class="word-rail-wrap">
        <div class="word-rail">${kanaRailHTML(selected)}</div>
      </div>

      <div class="word-layout">
        <div id="kanaCardWrap">
          <article class="word-card glass" id="kanaCard">
            <div class="word-card-top">
              <span class="counter">${mode === 'hiragana' ? 'ХИРАГАНА' : 'КАТАКАНА'} ${idx >= 0 ? String(idx + 1).padStart(2, '0') : '—'} / ${all.length}</span>
              <span class="chip ${status.cls}">${status.label}</span>
            </div>
            ${ui.kanaTab === 'quiz' ? kanaQuizHTML(selected, reading) : ui.kanaTab === 'card' ? kanaCardModeHTML(selected, reading) : kanaWriteHTML(selected, reading, rec)}
            <div class="word-bottom">
              <button class="btn btn-outline btn-sm" data-action="kana-prev">← Назад</button>
              <button class="btn btn-dark" data-action="kana-next">${idx === all.length - 1 ? 'В начало' : 'Следующий знак'} <span class="arrow">→</span></button>
            </div>
          </article>
        </div>
        <aside class="word-side">${kanaSideHTML(selected, reading, rec)}</aside>
      </div>

      <div class="kana-chart-section">
        <div class="kanji-section-title"><h3>Основные знаки</h3><span class="hint" style="color:var(--faint);font-size:11px">46 знаков</span></div>
        ${rows.map(row => `<div class="kana-row"><div class="kana-row-label"></div>${row.map(cell).join('')}</div>`).join('')}
      </div>

      <div class="kana-chart-section">
        <h3 style="margin-bottom:12px">Озвонение <span class="dim" style="font-size:14px">濁音</span></h3>
        ${voiced.map(row => `<div class="kana-row"><div class="kana-row-label"></div>${row.map(cell).join('')}</div>`).join('')}
      </div>

      <div class="kana-chart-section">
        <h3 style="margin-bottom:12px">Сочетания <span class="dim" style="font-size:14px">拗音</span></h3>
        <div class="combo-grid">${combos.map(cell).join('')}</div>
      </div>

      <p class="hint" style="margin-top:22px;color:var(--faint);font-size:11px">● — начало штриха, ▲ — направление. Схемы штрихов: KanjiVG, CC BY-SA 3.0.</p>
    </section>`;
  }

  function mountKana() {
    // Навигация и выбор знаков работают через общий делегированный обработчик.
  }

  function feedbackSet(html, type) {
    const f = $('#wordFeedback');
    if (!f) return;
    f.className = 'feedback ' + (type || 'info');
    f.innerHTML = html;
  }

  function checkKanaWriting(root) {
    const cell = root.querySelector('.hw-cell');
    if (!cell) return;
    const res = Handwriting.checkCell(cell);
    if (res.empty) { toast('Сначала напиши знак'); return; }
    if (res.accepted) {
      const before = kanaRec(ui.kanaMode, ui.kanaSelected);
      const wasLearned = !!(before && before.learned);
      const rec = Store.kanaWrite(ui.kanaMode, ui.kanaSelected, true);
      // Если образец скрыт вручную — оставляем скрытым и после проверки,
      // пока пользователь сам не включит его обратно.
      Sound.correct();
      if (!wasLearned && rec.learned) {
        confetti();
        toast('Знак изучен! 7 / 7');
      } else if (wasLearned && rec.reviewWrites >= 3) {
        Sound.complete();
        toast('Повторение выполнено — 3 / 3');
      } else {
        toast(rec.learned ? `Верно! Повторение ${rec.reviewWrites} / 3` : `Верно! ${rec.writes} / 7`);
      }
      redraw();
    } else {
      Store.kanaWrite(ui.kanaMode, ui.kanaSelected, false);
      Sound.wrong();
      feedbackSet('Форма пока отличается. Попробуй ещё раз или открой образец.', 'error');
    }
  }

  function checkKanjiWriting(root) {
    const cell = root.querySelector('.hw-cell');
    if (!cell) return;
    const k = currentKanji();
    if (!k) return;
    const res = Handwriting.checkCell(cell);
    if (res.empty) { toast('Сначала напиши кандзи'); return; }
    if (res.accepted) {
      const before = Store.state.kanji[k.char];
      const wasLearned = !!(before && before.learned);
      const rec = Store.kanjiWrite(k.char, true);
      // Скрытый вручную образец не возвращаем после проверки.
      Sound.correct();
      if (!wasLearned && rec.learned) {
        confetti();
        toast('Кандзи изучен! 7 / 7');
      } else if (wasLearned && rec.reviewWrites >= 3) {
        Sound.complete();
        toast('Повторение выполнено — 3 / 3');
      } else {
        toast(rec.learned ? `Верно! Повторение ${rec.reviewWrites} / 3` : `Верно! ${rec.writes} / 7`);
      }
      redraw();
    } else {
      Store.kanjiWrite(k.char, false);
      Sound.wrong();
      feedbackSet('Форма пока отличается. Попробуй ещё раз или открой образец.', 'error');
    }
  }

  /* ========================================================================
     ГРАММАТИКА
     ======================================================================== */
  function renderGrammar() {
    const g = D.GRAMMAR[Math.max(0, Math.min(D.GRAMMAR.length - 1, ui.grammarIndex))];
    const done = Store.isDone('grammar', g.id);
    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 2</div>
          <h1>Грамматика<span class="dim">.</span></h1>
          <p class="lead">Семь моделей первого урока. Читай примеры вслух и слушай ритм.</p>
        </div>
        <div class="head-aside"><span class="chip">${Store.state.done.grammar.length}/${D.GRAMMAR.length}</span></div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar" class="active">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="grammar-layout">
        <nav class="grammar-list glass" aria-label="Модели урока">
          ${D.GRAMMAR.map((x, i) => `
            <button data-action="grammar-select" data-i="${i}" class="${i === ui.grammarIndex ? 'active' : ''} ${Store.isDone('grammar', x.id) ? 'done' : ''}">
              <span class="num">${i + 1}</span><span>${esc(x.title)}</span>
            </button>`).join('')}
        </nav>
        <article class="grammar-detail glass">
          <div class="eyebrow">МОДЕЛЬ ${String(ui.grammarIndex + 1).padStart(2, '0')} · ${esc(g.sub)}</div>
          <div class="pattern">${esc(g.pattern)}</div>
          <p class="intro">${esc(g.intro)}</p>
          <ul class="grammar-points">${g.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          <div class="example-list">
            ${g.examples.map((ex, i) => `
              <div class="example-row">
                <button class="play" data-speak="${esc(ex.kana)}" aria-label="Слушать пример ${i + 1}"><svg><use href="#i-play"/></svg></button>
                <div class="ex-body">
                  <div class="ex-jp">${esc(ex.jp)}</div>
                  <div class="ex-kana">${esc(ex.kana)}</div>
                  <div class="ex-ru">${esc(ex.ru)}</div>
                </div>
              </div>`).join('')}
          </div>
          <div class="grammar-mark">
            <span class="chip ${done ? 'green' : 'line'}">${done ? 'Пройдено' : 'Ещё не отмечено'}</span>
            <button class="btn ${done ? 'btn-light' : 'btn-dark'}" data-action="grammar-done" data-id="${g.id}" ${done ? 'disabled' : ''}>${done ? '✓ Готово' : 'Отметить пройденным'}</button>
          </div>
        </article>
      </div>
    </section>`;
  }

  /* ========================================================================
     ПРАКТИКА
     ======================================================================== */
  const SET_TITLES = { A: 'Частицы', B: 'Выбор', C: 'Сборка', D: 'Числа', E: 'Письмо' };

  function practiceList() {
    return D.EXERCISES.filter(e => e.set === ui.practiceSet);
  }

  function currentExercise() {
    const list = practiceList();
    return list[Math.max(0, Math.min(list.length - 1, ui.practiceIndex))];
  }

  function buildOrderFor(ex) {
    if (ui.buildFor !== ex.id) {
      const order = ex.words.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      ui.buildFor = ex.id;
      ui.buildOrder = order;
      ui.buildPicked = [];
    }
    return ui.buildOrder;
  }

  function responsiveSize(large, small) {
    return window.innerWidth <= 520 ? small : large;
  }

  function isNarrow() {
    return window.innerWidth <= 640;
  }

  function studyCellSize() {
    return Math.max(190, Math.min(300, window.innerWidth - 56));
  }

  function sliderCellSize() {
    return Math.max(148, Math.min(230, Math.round(window.innerWidth * 0.55)));
  }

  function hwChars(str) {
    return [...String(str)].filter(c => /[\u3041-\u3096\u30a1-\u30f6\u30fc\u4e00-\u9fff]/.test(c));
  }

  function hwCaptionHTML(str, active) {
    const re = /[\u3041-\u3096\u30a1-\u30f6\u30fc\u4e00-\u9fff]/;
    let k = -1;
    return [...String(str)].map(ch => {
      const drawable = re.test(ch);
      if (drawable) k++;
      const cls = [drawable && k === active ? 'current' : '', drawable ? '' : 'punct'].filter(Boolean).join(' ');
      const shown = ch === ' ' ? '&nbsp;' : esc(ch);
      return `<span class="${cls}"${drawable ? ` data-k="${k}"` : ''}>${shown}</span>`;
    }).join('');
  }

  function hwSliderHTML(str, size, opts) {
    const chars = hwChars(str);
    const active = Math.max(0, Math.min(chars.length - 1, ui.hwSlide || 0));
    ui.hwSlide = active;
    return `<div class="hw-slider" data-hw-slider data-active="${active}">
      <button class="hw-slider-nav prev" data-action="hw-slide" data-dir="-1" aria-label="Предыдущий знак"${active === 0 ? ' disabled' : ''}>‹</button>
      <div class="hw-slider-viewport">
        <div class="hw-slider-track">
          ${chars.map((c, i) => `<div class="hw-slide${i === active ? ' active' : ''}">${hwCellHTML(c, size, opts)}</div>`).join('')}
        </div>
      </div>
      <button class="hw-slider-nav next" data-action="hw-slide" data-dir="1" aria-label="Следующий знак"${active === chars.length - 1 ? ' disabled' : ''}>›</button>
      <div class="hw-slide-caption">${hwCaptionHTML(str, active)}</div>
    </div>`;
  }

  function layoutHwSliders() {
    $$('[data-hw-slider]').forEach(slider => {
      const viewport = $('.hw-slider-viewport', slider);
      const track = $('.hw-slider-track', slider);
      if (!viewport || !track) return;
      const slides = $$('.hw-slide', track);
      if (!slides.length) return;
      let index = Number(slider.dataset.active || 0);
      index = Math.max(0, Math.min(slides.length - 1, index));
      slider.dataset.active = String(index);
      const slide = slides[index];
      const target = slide.offsetLeft + slide.offsetWidth / 2 - viewport.clientWidth / 2;
      track.style.transform = `translate3d(${(-target).toFixed(1)}px, 0, 0)`;
      slides.forEach((s, i) => s.classList.toggle('active', i === index));
      const prev = $('.hw-slider-nav.prev', slider);
      const next = $('.hw-slider-nav.next', slider);
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === slides.length - 1;
      $$('.hw-slide-caption [data-k]', slider).forEach(span => {
        span.classList.toggle('current', Number(span.dataset.k) === index);
      });
    });
  }

  function moveHwSlide(delta) {
    const slider = $('[data-hw-slider]');
    if (!slider) return;
    const count = $$('.hw-slide', slider).length;
    const index = Math.max(0, Math.min(count - 1, Number(slider.dataset.active || 0) + delta));
    if (index === Number(slider.dataset.active || 0)) return;
    slider.dataset.active = String(index);
    ui.hwSlide = index;
    layoutHwSliders();
    Sound.click();
  }

  function mountHwSliderGestures() {
    $$('[data-hw-slider]').forEach(slider => {
      if (slider.dataset.gestures === '1') return;
      slider.dataset.gestures = '1';
      let start = null;
      slider.addEventListener('pointerdown', e => {
        if (e.target.closest('.hw-slide.active canvas, .hw-slider-nav')) { start = null; return; }
        start = { x: e.clientX, y: e.clientY };
      });
      slider.addEventListener('pointerup', e => {
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        start = null;
        if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.35) moveHwSlide(dx < 0 ? 1 : -1);
      });
      slider.addEventListener('pointercancel', () => { start = null; });
    });
  }

  function mountRails() {
    $$('.word-rail').forEach(rail => {
      if (rail.dataset.railReady !== '1') {
        rail.dataset.railReady = '1';
        rail.addEventListener('wheel', e => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            rail.scrollLeft += e.deltaY;
          }
        }, { passive: false });
      }
    });
    requestAnimationFrame(() => {
      $$('.word-rail').forEach(rail => {
        const active = $('.word-dot.active', rail);
        if (!active) return;
        const target = active.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
        rail.scrollLeft = Math.max(0, target);
      });
    });
  }

  function blankHwCell(size) {
    return `<div class="hw-cell" data-char="" data-size="${size}">
      <div class="hw-guide" style="opacity:0"></div>
      <canvas class="hw-draw"></canvas>
    </div>`;
  }

  function exCanHand(ex) {
    return !!ex && ex.type === 'fill' && Array.isArray(ex.answers) && ex.answers.every(a => a.length <= 4);
  }

  function exerciseCardHTML() {
    const ex = currentExercise();
    if (!ex) return '';
    const done = Store.isDone('exercises', ex.id);
    const st = ui.practiceState;
    if (ex.type === 'build') buildOrderFor(ex);
    const canHand = exCanHand(ex);
    if (canHand && ui.practiceHandFor !== ex.id) {
      ui.practiceHand = true;
      ui.practiceHandFor = ex.id;
    }

    let body = '';
    if (ex.type === 'choice') {
      body = `
        <div class="ex-sentence">${esc(ex.sentence)}</div>
        <div class="option-list">
          ${ex.options.map((o, i) => `<button class="option-btn" data-action="ex-choice" data-i="${i}"><span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span></button>`).join('')}
        </div>`;
    } else if (ex.type === 'build') {
      const picked = ui.buildPicked;
      const used = new Set(picked);
      body = `
        <div class="build-area">
          <div class="build-line" id="buildLine">
            ${picked.length ? picked.map((idx, pos) => `<button class="word-chip in-line" data-action="build-remove" data-pos="${pos}">${esc(ex.words[idx])}</button>`).join('') : '<span class="placeholder">Нажимай на слова внизу в правильном порядке</span>'}
          </div>
          <div class="build-pool" id="buildPool">
            ${(ui.buildOrder || ex.words.map((_, i) => i)).map(idx => `<button class="word-chip ${used.has(idx) ? 'used' : ''}" data-action="build-add" data-idx="${idx}">${esc(ex.words[idx])}</button>`).join('')}
          </div>
        </div>`;
    } else if (ex.type === 'write') {
      const slider = isNarrow() && hwChars(ex.kana).length > 1;
      body = `
        <div class="hw-wrap">
          <div class="hw-toolbar">
            <span class="eyebrow">ПРОПИШИ ВСЁ ПРЕДЛОЖЕНИЕ</span>
            <div class="typing-actions" style="margin:0">
              <button class="btn btn-sm btn-ghost" data-speak="${esc(ex.kana)}">Слушать</button>
              <button class="btn btn-sm btn-ghost" data-action="hw-guide">${ui.hwGuide ? 'Скрыть образец' : 'Показать образец'}</button>
              <button class="btn btn-sm btn-outline" data-action="hw-clear">Очистить</button>
            </div>
          </div>
          <div id="hwGrid" class="sentence-grid${slider ? ' hw-slider-host' : ''}">${slider ? hwSliderHTML(ex.kana, sliderCellSize()) : hwCells(ex.kana, responsiveSize(108, 92))}</div>
          <div class="hw-note">● — начало штриха, ▲ — направление. Сначала обведи по стрелкам, потом попробуй без образца.</div>
        </div>`;
    } else {
      const wide = !ex.before && !ex.after;
      body = `
        <div class="ex-sentence">
          ${ex.before ? esc(ex.before) : ''}
          <input class="blank-input ${wide ? 'wide' : ''}" id="exInput" value="${esc(ui.practiceInput)}" placeholder="${wide ? 'ответ' : '?'}" autocomplete="off" autocapitalize="off" spellcheck="false">
          ${ex.after ? esc(ex.after) : ''}
        </div>
        <div class="ex-roman">${wide ? 'Пиши каной или ромадзи — ромадзи превратится в кану.' : (ex.hint ? esc(ex.hint) + ' · ' : '') + 'можно печатать ромадзи.'}</div>
        ${canHand && ui.practiceHand ? `
          <div class="hw-wrap hand-pad">
            <div class="hw-toolbar">
              <span class="eyebrow">НАПИШИ ПАРТИЦУ РУКОЙ</span>
              <div class="typing-actions" style="margin:0">
                <button class="btn btn-sm btn-outline" data-action="hw-clear">Очистить</button>
                <button class="btn btn-sm btn-dark" data-action="ex-hand-check">Распознать</button>
              </div>
            </div>
            <div id="hwGrid">${blankHwCell(200)}</div>
            <div class="hw-note">Пиши одну частицу (или 2–3 знака) по памяти. Если не распознается — впиши текстом.</div>
          </div>` : ''}`;
    }

    const feedback = st ? `<div class="feedback ${st.type}" style="margin-top:16px">${st.html}</div>` : '<div class="feedback" id="exFeedback" style="margin-top:16px"></div>';
    const translation = ex.ru ? `<div class="ex-translation" id="exTranslation" ${ui.practiceRu ? '' : 'hidden'}>
      <span class="ex-translation-head">
        <span class="eyebrow">ПЕРЕВОД</span>
        <button class="blur-toggle" data-action="ex-ru-blur" aria-pressed="${ui.practiceRuBlur}" title="Размыть перевод">${ui.practiceRuBlur ? 'Показать' : 'Размыть'}</button>
      </span>
      <span class="ex-translation-text${ui.practiceRuBlur ? ' blurred' : ''}">${esc(ex.ru)}</span>
    </div>` : '';

    return `
      <article class="ex-card glass" id="practiceCard">
        <div class="ex-source">
          <span class="chip dark">${esc(ex.set)} · ${esc(SET_TITLES[ex.set])}</span>
          <span class="chip line">${esc(ex.source)}</span>
          ${st && st.type === 'error' ? '<span class="chip red">ошибка</span>' : done ? '<span class="chip green">✓ пройдено</span>' : ''}
        </div>
        <div class="ex-prompt">${esc(ex.prompt)}</div>
        ${body}
        ${translation}
        ${feedback}
        <div class="ex-actions">
          <button class="btn btn-ghost btn-sm" data-action="ex-prev">← Назад</button>
          ${ex.type !== 'choice' ? `<button class="btn btn-dark" data-action="ex-check">Проверить</button>` : ''}
          ${ex.type === 'fill' ? `<button class="btn btn-outline" data-action="ex-reveal">Показать ответ</button>` : ''}
          ${canHand ? `<button class="btn btn-outline" data-action="ex-hand">${ui.practiceHand ? 'Скрыть пропись' : 'Писать рукой'}</button>` : ''}
          ${ex.ru ? `<button class="btn btn-light" data-action="ex-ru">${ui.practiceRu ? 'Скрыть перевод' : 'Перевод'}</button>` : ''}
          <button class="btn btn-light" data-action="ex-next">${ui.practiceIndex >= practiceList().length - 1 ? 'Сначала сета' : 'Следующее'} <span class="arrow">→</span></button>
        </div>
        <div class="ex-footer">
          <span>Задание ${ui.practiceIndex + 1} из ${practiceList().length}</span>
          <span>${done ? 'Ответ сохранён' : 'Без спешки — важен каждый раз'}</span>
        </div>
      </article>`;
  }

  function renderPracticeCard() {
    const wrap = $('#practiceCardWrap');
    if (wrap) {
      wrap.innerHTML = exerciseCardHTML();
      Handwriting.bindAll(wrap);
      Handwriting.setGuide(wrap, ui.hwGuide);
      layoutHwSliders();
      mountHwSliderGestures();
      const input = $('#exInput');
      if (input) {
        input.addEventListener('input', () => { ui.practiceInput = input.value; input.classList.remove('good', 'bad'); });
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkExercise(); } });
        if (!ui.practiceState && !ui.practiceHand) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 80);
      }
    }
  }

  function renderPractice() {
    const list = practiceList();
    if (ui.practiceIndex >= list.length) ui.practiceIndex = 0;
    const setStats = ['A', 'B', 'C', 'D', 'E'].map(s => {
      const all = D.EXERCISES.filter(e => e.set === s);
      const done = all.filter(e => Store.isDone('exercises', e.id)).length;
      return { s, done, total: all.length };
    });
    const current = setStats.find(x => x.s === ui.practiceSet);
    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 3</div>
          <h1>Практика<span class="dim">.</span></h1>
          <p class="lead">Упражнения из учебника и рабочей тетради, письмо от руки и перевод по кнопке.</p>
        </div>
        <div class="head-aside"><span class="chip">${Store.state.done.exercises.length}/${D.EXERCISES.length}</span></div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice" class="active">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="practice-head">
        <div class="segmented">
          ${setStats.map(x => `<button data-action="practice-set" data-set="${x.s}" class="${ui.practiceSet === x.s ? 'active' : ''}">${x.s} · ${SET_TITLES[x.s]}</button>`).join('')}
        </div>
        <div class="set-progress">
          <span class="chip">${current.done}/${current.total}</span>
          <div class="progress-line" style="width:110px"><div class="track"><i style="width:${Math.round(current.done / current.total * 100)}%"></i></div></div>
        </div>
      </div>

      <div id="practiceCardWrap">${exerciseCardHTML()}</div>
    </section>`;
  }

  function mountPractice() {
    const input = $('#exInput');
    if (input) {
      input.addEventListener('input', () => { ui.practiceInput = input.value; input.classList.remove('good', 'bad'); });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkExercise(); } });
    }
  }

  function checkExercise() {
    const ex = currentExercise();
    if (!ex) return;
    let ok = false;
    let shown = '';
    if (ex.type === 'fill') {
      const v = ui.practiceInput;
      if (!v.trim()) {
        const canvas = ui.practiceHand ? $('#hwGrid .hw-draw') : null;
        if (canvas && canvas.dataset.ink) { checkHandParticle(); return; }
        toast('Впиши ответ');
        return;
      }
      ok = ex.answers.some(a => answerMatches(v, [a]));
      shown = ex.answers[0];
    } else if (ex.type === 'build') {
      const joined = ui.buildPicked.map(i => ex.words[i]).join('');
      ok = normEx(joined) === normEx(ex.answer) && ui.buildPicked.length === ex.words.length;
      shown = ex.answer;
    } else if (ex.type === 'write') {
      const res = Handwriting.checkAll($('#hwGrid'));
      if (!res.filled) { toast('Напиши предложение хотя бы частично'); return; }
      ok = res.good >= Math.max(1, Math.ceil(res.cells * 0.6));
      shown = ex.kana;
      if (!ok) {
        Sound.wrong();
        const fb = $('#exFeedback');
        if (fb) {
          fb.className = 'feedback error';
          fb.innerHTML = `Пока не похоже на образец: ${res.good} из ${res.cells} знаков уверенно совпали. Попробуй ещё или открой образец.`;
        }
        return;
      }
    }
    ui.practiceState = ok
      ? { type: 'success', html: `Верно. <span class="answer">${esc(shown)}</span><span class="small">${esc(ex.explain || '')}</span>` }
      : { type: 'error', html: `Пока нет. ${ex.answers ? 'Правильно: <span class="answer">' + esc(shown) + '</span>' : '<span class="small">Попробуй ещё раз или посмотри подсказку.</span>'}` };
    if (ok) {
      Store.markDone('exercises', ex.id);
      Sound.correct();
      redraw();
    } else {
      Sound.wrong();
      renderPracticeCard();
    }
  }

  function recognizeHandwriting(canvas, extra) {
    const candidates = new Set();
    ['hiragana', 'katakana'].forEach(mode => {
      KANA.rowsFor(mode).flat().filter(Boolean).forEach(x => candidates.add(x[0]));
      KANA.voicedFor(mode).flat().filter(Boolean).forEach(x => candidates.add(x[0]));
    });
    // Целые частицы/слова, которые встречаются в коротких ответах.
    ['じゃ', 'では', 'から', 'どなた', 'なんさい'].forEach(x => candidates.add(x));
    (extra || []).forEach(x => candidates.add(x));
    let best = null;
    candidates.forEach(text => {
      const r = Handwriting.compareCanvasSmart(canvas, text);
      if (!r || r.empty) return;
      if (r.ratio <= 0.06 || r.ratio >= 6) return;
      if (!best || r.score > best.score) best = { text, score: r.score, ratio: r.ratio };
    });
    return best;
  }

  function checkHandParticle() {
    const ex = currentExercise();
    if (!ex || !ex.answers) return;
    const canvas = $('#hwGrid .hw-draw');
    if (!canvas) return;
    const best = recognizeHandwriting(canvas, ex.answers);
    if (!best || best.score < 0.28) {
      Sound.wrong();
      const fb = $('#exFeedback');
      if (fb) {
        fb.className = 'feedback error';
        fb.innerHTML = 'Не удалось уверенно распознать. Попробуй ещё раз, напиши крупнее или впиши текстом.';
      }
      return;
    }

    ui.practiceInput = best.text;
    const input = $('#exInput');
    if (input) {
      input.value = best.text;
      input.classList.remove('good');
      input.classList.add('bad');
    }
    const ok = ex.answers.some(a => answerMatches(best.text, [a]));
    if (ok) {
      checkExercise();
      return;
    }

    // Важно: вставляем именно то, что распознано, и показываем ошибку.
    Sound.wrong();
    ui.practiceState = {
      type: 'error',
      html: `Ты написал(а): <span class="answer">${esc(best.text)}</span>. Это неверный ответ. Правильно: <span class="answer">${esc(ex.answers[0])}</span>.<span class="small">${esc(ex.explain || '')}</span>`
    };
    const fb = $('#exFeedback');
    if (fb) {
      fb.className = 'feedback error';
      fb.innerHTML = ui.practiceState.html;
    }
    const doneChip = $('.ex-source .chip.green');
    if (doneChip) {
      doneChip.className = 'chip red';
      doneChip.textContent = 'ошибка';
    }
  }

  function goPractice(delta) {
    const list = practiceList();
    if (!list.length) return;
    ui.practiceIndex = (ui.practiceIndex + delta + list.length) % list.length;
    ui.practiceState = null;
    ui.practiceInput = '';
    ui.practiceHand = false;
    ui.practiceHandFor = null;
    ui.practiceRu = false;
    ui.practiceRuBlur = false;
    ui.hwSlide = 0;
    ui.buildFor = null;
    ui.buildPicked = [];
    redraw();
  }

  /* ========================================================================
     АУДИРОВАНИЕ
     ======================================================================== */
  function renderListening() {
    const done = Store.state.done.listening.length;
    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 4</div>
          <h1>Аудирование<span class="dim">.</span></h1>
          <p class="lead">Живые диалоги урока 1. Слушай, отвечай и при необходимости открывай скрипт.</p>
        </div>
        <div class="head-aside"><span class="chip" id="listenDoneCount">${done}/${D.LISTENING.length}</span></div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening" class="active">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      ${D.LISTENING.map(task => {
        const isDone = Store.isDone('listening', task.id);
        return `
        <article class="audio-card glass" data-task="${task.id}">
          <div class="audio-head">
            <div class="audio-title">
              <span class="icon-box">聴</span>
              <div><h3>${esc(task.title)}</h3><p>${esc(task.cd)} · ${esc(task.instruction)}</p></div>
            </div>
            <span class="chip ${isDone ? 'green' : 'line'}" data-listen-done>${isDone ? '✓ пройдено' : 'не пройдено'}</span>
          </div>
          <div class="audio-player">
            <audio preload="metadata" src="${esc(task.audio)}" data-audio="${task.id}"></audio>
            <button class="play-btn" data-action="audio-toggle" data-task="${task.id}" aria-label="Слушать"><svg><use href="#i-play"/></svg></button>
            <div class="audio-track">
              <div class="audio-bar" data-action="audio-seek" data-task="${task.id}"><i></i></div>
              <div class="audio-meta"><span class="a-time">0:00</span><span>${esc(task.cd)}</span></div>
            </div>
            <button class="audio-speed" data-action="audio-speed" data-task="${task.id}">1×</button>
          </div>
          <div class="listen-questions">
            ${task.questions.map((q, qi) => {
              const val = (ui.listen[task.id] || {})[qi];
              if (q.type === 'number') {
                return `
                <div class="listen-q">
                  <div class="q-title">${esc(q.prompt)}</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <input class="listen-num" data-task="${task.id}" data-q="${qi}" value="${val == null ? '' : esc(val)}" placeholder="?">
                    <span style="font-family:var(--font-jp);font-size:13px">歳</span>
                    <button class="btn btn-sm btn-outline" data-action="listen-check-num" data-task="${task.id}" data-q="${qi}">Проверить</button>
                  </div>
                </div>`;
              }
              return `
              <div class="listen-q">
                <div class="q-title">${esc(q.prompt)}</div>
                <div class="listen-options">
                  ${q.options.map((o, oi) => `<button class="listen-opt" data-action="listen-choice" data-task="${task.id}" data-q="${qi}" data-i="${oi}">${esc(o)}</button>`).join('')}
                </div>
              </div>`;
            }).join('')}
          </div>
          ${task.glossary ? `<details class="transcript">
            <summary>Перевод слов</summary>
            <pre>${task.glossary.map(([jp, ru]) => `${jp} — ${ru}`).join('\n')}</pre>
          </details>` : ''}
          <details class="transcript">
            <summary>Скрипт диалога</summary>
            <pre>${esc(task.transcript)}</pre>
          </details>
        </article>`;
      }).join('')}

      <p class="hint" style="margin-top:8px;color:var(--faint);font-size:11px">Аудио: 聴解タスク25, CD A-2 — A-5. Скрипты приложены для самопроверки.</p>
    </section>`;
  }

  function mountAudio() {
    $$('audio[data-audio]').forEach(audio => {
      const card = audio.closest('.audio-card');
      const taskId = audio.dataset.audio;
      const play = card.querySelector('.play-btn');
      const bar = card.querySelector('.audio-bar');
      const fill = bar.querySelector('i');
      const time = card.querySelector('.a-time');
      const speed = card.querySelector('.audio-speed');
      if (!play) return;

      const sync = () => {
        const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
        fill.style.width = pct + '%';
        time.textContent = fmtTime(audio.currentTime) + ' / ' + fmtTime(audio.duration || 0);
      };
      play.addEventListener('click', () => {
        $$('audio').forEach(a => { if (a !== audio) { a.pause(); const c = a.closest('.audio-card'); const p = c && c.querySelector('.play-btn'); if (p) p.innerHTML = '<svg><use href="#i-play"/></svg>'; } });
        if (audio.paused) {
          audio.play().catch(() => toast('Не удалось включить аудио'));
          play.innerHTML = '<svg><use href="#i-pause"/></svg>';
          Sound.listen();
        } else {
          audio.pause();
          play.innerHTML = '<svg><use href="#i-play"/></svg>';
        }
      });
      audio.addEventListener('timeupdate', sync);
      audio.addEventListener('loadedmetadata', sync);
      audio.addEventListener('ended', () => { play.innerHTML = '<svg><use href="#i-play"/></svg>'; sync(); });
      bar.addEventListener('click', e => {
        const r = bar.getBoundingClientRect();
        if (audio.duration) audio.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * audio.duration;
      });
      if (speed) {
        speed.addEventListener('click', () => {
          const next = audio.playbackRate === 1 ? 0.8 : audio.playbackRate === 0.8 ? 0.6 : 1;
          audio.playbackRate = next;
          speed.textContent = next === 1 ? '1×' : next + '×';
        });
      }
      sync();
    });
  }

  function fmtTime(sec) {
    if (!sec || !isFinite(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function listenTaskDone(task) {
    const st = ui.listen[task.id] || {};
    return task.questions.every((q, i) => {
      const v = st[i];
      if (q.type === 'number') return String(v) === String(q.answer);
      return Number(v) === q.answer;
    });
  }

  function checkListenCompletion(task) {
    if (!listenTaskDone(task)) return;
    const wasDone = Store.isDone('listening', task.id);
    Store.markDone('listening', task.id);
    const card = $(`.audio-card[data-task="${task.id}"]`);
    const chip = card && card.querySelector('[data-listen-done]');
    if (chip) {
      chip.className = 'chip green';
      chip.textContent = '✓ пройдено';
    }
    if (!wasDone) {
      Sound.complete();
      confetti();
      toast('Аудирование пройдено');
      const count = $('#listenDoneCount');
      if (count) count.textContent = `${Store.state.done.listening.length}/${D.LISTENING.length}`;
      syncChrome();
    }
  }

  /* ========================================================================
     КАНДЗИ
     ======================================================================== */
  function kanjiList() {
    if (ui.kanjiGroup === 'numbers') return D.KANJI.filter(k => k.group === 'numbers');
    if (ui.kanjiGroup === 'lesson') return D.KANJI.filter(k => k.group !== 'numbers');
    return D.KANJI;
  }

  function currentKanji() {
    const list = kanjiList();
    ui.kanjiIndex = Math.max(0, Math.min(list.length - 1, ui.kanjiIndex));
    return list[ui.kanjiIndex] || D.KANJI[0];
  }

  function kanjiStrokeCount(k) {
    return ((window.STROKE_DATA || {})[k.char] || []).length;
  }

  function stepKanji(delta) {
    const list = kanjiList();
    const i = Math.max(0, list.findIndex(k => k.char === currentKanji().char));
    ui.kanjiIndex = (i + delta + list.length) % list.length;
    ui.kanjiQuiz = null;
    ui.kanjiRevealed = false;
    ui.kanjiGuide = null;
    ui.kanjiCharBlur = false;
    redraw();
  }

  function kanjiRailHTML(k) {
    return kanjiList().map((x, i) => {
      const rec = Store.state.kanji[x.char];
      const cls = (i === ui.kanjiIndex ? ' active' : '') + (rec && rec.learned ? ' known' : '');
      return `<button class="word-dot kanji-dot${cls}" data-action="kanji-select" data-char="${esc(x.char)}" aria-label="${esc(x.char)} — ${esc(x.ru)}">${x.char}</button>`;
    }).join('');
  }

  function kanjiSideHTML(k, rec) {
    const learned = Object.keys(Store.state.kanji).filter(c => Store.state.kanji[c].learned).length;
    const pct = Math.round(learned / D.KANJI.length * 100);
    const writes = rec ? (rec.writes || 0) : 0;
    const isLearned = !!(rec && rec.learned);
    const review = isLearned ? Store.kanjiReview(k.char) : { done: 0, total: 3, complete: false };
    const related = WORDS.filter(w => (w.kanji || '').includes(k.char));
    return `
      <div class="side-card">
        <h4>ПРОГРЕСС КАНДЗИ</h4>
        <div class="progress-line"><div class="track"><i style="width:${pct}%"></i></div><span class="pct">${pct}%</span></div>
        <div class="side-row" style="margin-top:12px"><span>Изучено</span><b>${learned} / ${D.KANJI.length}</b></div>
        <div class="side-row"><span>Группа</span><b>${k.group === 'numbers' ? 'Числа' : 'Урок'}</b></div>
        <div class="side-row"><span>Черт</span><b>${kanjiStrokeCount(k)}</b></div>
      </div>
      <div class="side-card">
        <h4>ЭТОТ КАНДЗИ</h4>
        <div class="side-row"><span>Значение</span><b>${esc(k.ru)}</b></div>
        <div class="side-row"><span>Правильно написано</span><b>${isLearned ? '✓ 7 / 7' : `${Math.min(7, writes)} / 7`}</b></div>
        ${isLearned ? `<div class="side-row"><span>Повторение сегодня</span><b>${review.done} / 3</b></div>` : ''}
        <div class="side-row"><span>Ошибок</span><b>${rec ? (rec.bad || 0) : 0}</b></div>
      </div>
      <div class="side-card">
        <h4>СЛОВА УРОКА</h4>
        ${related.length
          ? related.slice(0, 3).map(w => `<div class="side-row" style="display:block"><b>${esc(w.kanji || w.kana)}</b><br><span>${esc(w.kana)} · ${esc(w.ru)}</span></div>`).join('')
          : '<p style="font-size:12px;color:var(--muted);line-height:1.6">В словах урока напрямую не встречается.</p>'}
      </div>`;
  }

  function kanjiWriteHTML(k, rec) {
    const writes = rec ? (rec.writes || 0) : 0;
    const learned = !!(rec && rec.learned);
    const review = learned ? Store.kanjiReview(k.char) : { done: 0, total: 3, complete: false };
    const done = learned ? review.done : Math.min(7, writes);
    const total = learned ? 3 : 7;
    const hint = studyHint(writes, ui.kanjiGuide);
    const guideVisible = hint.opacity > 0;
    return `
      <div class="study-focus">
        <div class="study-char kanji${ui.kanjiCharBlur ? ' blurred' : ''}" data-action="kanji-char-blur" role="button" tabindex="0" title="${ui.kanjiCharBlur ? 'Показать кандзи' : 'Скрыть кандзи'}">${k.char}</div>
        <div class="study-readings">
          <span class="k-reading"><b>音</b>${esc(k.on || '—')}</span>
          <span class="k-reading"><b>訓</b>${esc(k.kun || '—')}</span>
        </div>
        <div class="word-ru">${esc(k.ru)}</div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(k.char)}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
          <button class="btn btn-light btn-sm" data-action="kanji-char-blur">${ui.kanjiCharBlur ? 'Показать кандзи' : 'Скрыть кандзи'}</button>
        </div>
      </div>
      <div class="hw-wrap">
        <div class="hw-toolbar">
          <div>
            <div class="eyebrow">ОБВЕДИ И ПРОПИШИ</div>
            <div class="study-headline">${learned ? `Повторение: ${done} / 3` : `Правильно написано: ${done} / 7`}</div>
            ${studyDots(done, total)}
          </div>
          <div class="typing-actions" style="margin:0">
            <button class="btn btn-sm btn-ghost" data-action="kanji-guide">${guideVisible ? 'Скрыть образец' : 'Показать образец'}</button>
            <button class="btn btn-sm btn-outline" data-action="hw-clear">Очистить</button>
          </div>
        </div>
        <div id="hwGrid" class="study-grid" data-study="kanji">${hwCellHTML(k.char, studyCellSize(), {
          study: 'kanji', opacity: hint.opacity, noArrows: hint.noArrows
        })}</div>
        <div class="typing-actions">
          <button class="btn btn-dark" data-action="hw-check">Проверить написание</button>
        </div>
        <div class="feedback info" id="wordFeedback">${learned
          ? (review.complete ? 'Повторение на сегодня выполнено — красиво.' : `Напиши кандзи правильно ещё ${3 - review.done} ${plural(3 - review.done, 'раз', 'раза', 'раз')}.`)
          : 'Пиши пальцем или мышкой. ● — начало штриха, ▲ — направление. 7 правильных написаний — и кандзи изучен.'}</div>
      </div>`;
  }

  function kanjiCardModeHTML(k) {
    const revealed = ui.kanjiRevealed;
    return `
      <div class="study-focus">
        <div class="study-char kanji">${k.char}</div>
        <div class="study-readings">
          <span class="k-reading"><b>音</b>${esc(k.on || '—')}</span>
          <span class="k-reading"><b>訓</b>${esc(k.kun || '—')}</span>
        </div>
        <div class="word-ru" ${revealed ? '' : 'style="filter:blur(9px);user-select:none"'}>${esc(k.ru)}</div>
        <div class="word-tools">
          <button class="btn btn-outline audio-round" data-speak="${esc(k.char)}" aria-label="Слушать"><svg><use href="#i-sound"/></svg></button>
          <button class="btn btn-light" data-action="kanji-reveal">${revealed ? 'Скрыть значение' : 'Показать значение'}</button>
        </div>
      </div>
      <div class="k-words" style="margin-top:4px">
        ${k.words.map(w => `<div class="k-word"><span><span class="jp">${esc(w.jp)}</span><span class="kana">${esc(w.kana)}</span></span><span class="ru">${esc(w.ru)}</span></div>`).join('')}
      </div>`;
  }

  function buildKanjiQuiz(k) {
    const pool = D.KANJI.filter(x => x.ru !== k.ru);
    const meanings = shuffle([...new Set(pool.map(x => x.ru))]);
    const options = shuffle([k.ru, ...meanings.slice(0, 3)]);
    return { char: k.char, answer: k.ru, options, answered: false, picked: -1 };
  }

  function kanjiQuizHTML(k) {
    let q = ui.kanjiQuiz;
    if (!q || q.char !== k.char || !Array.isArray(q.options)) {
      q = buildKanjiQuiz(k);
      ui.kanjiQuiz = q;
    }
    const correctIndex = q.options.indexOf(q.answer);
    return `
      <div class="study-focus" style="padding-bottom:0">
        <div class="eyebrow">ВЫБЕРИ ПРАВИЛЬНОЕ ЗНАЧЕНИЕ</div>
        <div class="study-char kanji">${q.char}</div>
      </div>
      <div class="option-list study-quiz">
        ${q.options.map((o, i) => {
          let cls = '';
          if (q.answered) {
            if (i === correctIndex) cls = ' correct';
            else if (i === q.picked) cls = ' wrong';
          }
          return `<button class="option-btn${cls}" data-action="kanji-quiz-choice" data-i="${i}" ${q.answered ? 'disabled' : ''}>
            <span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span>
          </button>`;
        }).join('')}
      </div>
      <div class="typing-actions" style="margin-top:16px">
        <button class="btn btn-outline btn-sm" data-action="kanji-say" data-char="${esc(q.char)}">Слушать кандзи</button>
        <button class="btn ${q.answered ? 'btn-dark' : 'btn-light'}" data-action="kanji-quiz-next">${q.answered ? 'Следующий кандзи' : 'Другой кандзи'} <span class="arrow">→</span></button>
      </div>
      ${q.answered ? `<div class="feedback ${q.picked === correctIndex ? 'success' : 'error'}" style="margin-top:14px">${q.picked === correctIndex
        ? `Верно: <span class="answer">${esc(q.answer)}</span>`
        : `Правильно: <span class="answer">${esc(q.answer)}</span>`}</div>` : ''}`;
  }

  function newKanjiQuiz() {
    const list = kanjiList();
    if (!list.length) return;
    let i = Math.floor(Math.random() * list.length);
    let guard = 0;
    while (list.length > 1 && i === ui.kanjiIndex && guard++ < 12) i = Math.floor(Math.random() * list.length);
    ui.kanjiIndex = i;
    ui.kanjiTab = 'quiz';
    ui.kanjiRevealed = false;
    ui.kanjiQuiz = buildKanjiQuiz(list[i]);
    redraw();
  }

  function renderKanji() {
    const list = kanjiList();
    const learned = Object.keys(Store.state.kanji).filter(c => Store.state.kanji[c].learned).length;
    const k = currentKanji();
    const rec = Store.state.kanji[k.char] || null;
    const isLearned = !!(rec && rec.learned);
    const inWork = rec && !rec.learned && (rec.writes || 0) > 0;
    const status = isLearned ? { label: 'Изучен', cls: 'green' } : inWork ? { label: 'В изучении', cls: 'line' } : { label: 'Новый кандзи', cls: 'blue' };
    const numbers = D.KANJI.filter(x => x.group === 'numbers');
    const other = D.KANJI.filter(x => x.group !== 'numbers');
    const card = x => {
      const known = Store.state.kanji[x.char]?.learned;
      return `
      <button class="kanji-card ${known ? 'learned' : ''}" data-action="kanji-select" data-char="${x.char}">
        <span class="k-char">${x.char}</span>
        <span class="k-meaning">${esc(x.ru)}</span>
        <span class="k-read">${esc(x.on || x.kun)}</span>
      </button>`;
    };

    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 5</div>
          <h1>Кандзи<span class="dim">.</span></h1>
          <p class="lead">Пиши кандзи от руки: 7 правильных написаний — и он изучен. Для повторения — 3 написания.</p>
        </div>
        <div class="head-aside"><span class="chip">${learned} / ${D.KANJI.length}</span></div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji" class="active">Кандзи</a>
        <a href="#writing" data-nav="writing">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="kana-toolbar" style="margin-top:0">
        <div class="segmented" role="tablist" aria-label="Режим кандзи">
          <button data-action="kanji-tab" data-tab="write" class="${ui.kanjiTab === 'write' ? 'active' : ''}">Писать</button>
          <button data-action="kanji-tab" data-tab="card" class="${ui.kanjiTab === 'card' ? 'active' : ''}">Карточка</button>
          <button data-action="kanji-tab" data-tab="quiz" class="${ui.kanjiTab === 'quiz' ? 'active' : ''}">Проверка</button>
        </div>
        <div class="segmented" role="tablist" aria-label="Группа кандзи">
          <button data-action="kanji-group" data-group="all" class="${ui.kanjiGroup === 'all' ? 'active' : ''}">Все</button>
          <button data-action="kanji-group" data-group="numbers" class="${ui.kanjiGroup === 'numbers' ? 'active' : ''}">Числа</button>
          <button data-action="kanji-group" data-group="lesson" class="${ui.kanjiGroup === 'lesson' ? 'active' : ''}">Урок</button>
        </div>
        <span class="hint" style="margin-left:auto;color:var(--faint);font-size:11px">7 написаний — изучено · 3 — повторение</span>
      </div>

      <div class="word-rail-wrap">
        <div class="word-rail">${kanjiRailHTML(k)}</div>
      </div>

      <div class="word-layout">
        <div id="kanjiCardWrap">
          <article class="word-card glass" id="kanjiCard">
            <div class="word-card-top">
              <span class="counter">КАНДЗИ ${String(ui.kanjiIndex + 1).padStart(2, '0')} / ${list.length}</span>
              <span class="chip ${status.cls}">${status.label}</span>
            </div>
            ${ui.kanjiTab === 'quiz' ? kanjiQuizHTML(k) : ui.kanjiTab === 'card' ? kanjiCardModeHTML(k) : kanjiWriteHTML(k, rec)}
            <div class="word-bottom">
              <button class="btn btn-outline btn-sm" data-action="kanji-prev">← Назад</button>
              <button class="btn btn-dark" data-action="kanji-next">${ui.kanjiIndex === list.length - 1 ? 'В начало' : 'Следующий кандзи'} <span class="arrow">→</span></button>
            </div>
          </article>
        </div>
        <aside class="word-side">${kanjiSideHTML(k, rec)}</aside>
      </div>

      <div class="kanji-section-title"><h3>Числа</h3><span class="hint" style="color:var(--faint);font-size:11px">1–10</span></div>
      <div class="kanji-grid">${numbers.map(card).join('')}</div>

      <div class="kanji-section-title"><h3>Кандзи урока</h3><span class="hint" style="color:var(--faint);font-size:11px">1–2課</span></div>
      <div class="kanji-grid">${other.map(card).join('')}</div>

      <div class="quote-card" style="margin-top:18px">
        <span class="jp">漢字は少しずつ。</span>
        <span>Выбери кандзи сверху или нажми на карточку — и тренируй написание.</span>
      </div>
      <p class="hint" style="margin-top:14px;color:var(--faint);font-size:11px;line-height:1.6">
        Набор соответствует 漢字練習帳 I, раздел 1・2課: числа, 人 名 方 本 日 何 大 学 社 員 会 先 生 行 来 車.
        Некоторые из них встречаются во втором уроке — это нормально для общего раздела 1–2課.
      </p>
    </section>`;
  }

  function openKanji(char) {
    const k = D.KANJI.find(x => x.char === char);
    if (!k) return;
    let i = kanjiList().findIndex(x => x.char === char);
    if (i < 0) {
      ui.kanjiGroup = 'all';
      i = D.KANJI.findIndex(x => x.char === char);
    }
    ui.kanjiIndex = Math.max(0, i);
    ui.kanjiTab = 'write';
    ui.kanjiQuiz = null;
    ui.kanjiRevealed = false;
    ui.kanjiGuide = null;
    ui.kanjiCharBlur = false;
    redraw();
  }

  /* ========================================================================
     ПИСЬМО
     ======================================================================== */
  function draft() {
    if (ui.writing) return ui.writing;
    try {
      ui.writing = JSON.parse(localStorage.getItem('istudyj.writing') || 'null');
    } catch (e) { ui.writing = null; }
    if (!ui.writing) ui.writing = { name: '', country: 'ロシア', job: 'がくせい' };
    return ui.writing;
  }

  function writerText() {
    const d = draft();
    const name = d.name.trim() || '（名前）';
    return `はじめまして。わたしは ${name} です。\n${d.country}から きました。\n${d.job}です。\nどうぞ よろしく おねがいします。`;
  }

  function renderWriting() {
    const d = draft();
    const done = Store.state.done.writing;
    return `
    <section class="screen">
      <div class="page-head">
        <div class="copy">
          <div class="eyebrow">УРОК 01 · РАЗДЕЛ 6 · СОЧИНЕНИЕ</div>
          <h1>Письмо-эссе<span class="dim">.</span></h1>
          <p class="lead">Это не прописи, а задание из 作文: собрать короткий рассказ о себе по модели урока.</p>
        </div>
        <div class="head-aside"><span class="chip ${done ? 'green' : 'line'}">${done ? '✓ пройдено' : 'не пройдено'}</span></div>
      </div>
      <div class="lesson-tabs">
        <a href="#lesson" data-nav="lesson">Обзор</a>
        <a href="#words" data-nav="words">Слова</a>
        <a href="#grammar" data-nav="grammar">Грамматика</a>
        <a href="#practice" data-nav="practice">Практика</a>
        <a href="#listening" data-nav="listening">Аудио</a>
        <a href="#kanji" data-nav="kanji">Кандзи</a>
        <a href="#writing" data-nav="writing" class="active">Письмо</a>
        <a href="#test" data-nav="test">Тест</a>
      </div>

      <div class="quote-card" style="margin-top:0;margin-bottom:14px">
        <span class="jp">作文 · 自己紹介</span>
        <span>Раздел «Письмо» — это сочинение о себе по модели. Прописи и каллиграфия — в «Азбуке» и «Словах».</span>
      </div>

      <div class="writing-grid">
        <article class="model-card glass">
          <div class="eyebrow">МОДЕЛЬ · 自己紹介</div>
          <div class="model-text" id="modelText">${esc(D.WRITING.model.jp).replace(/\n/g, '<br>')}</div>
          <div class="model-ru">${esc(D.WRITING.model.ru)}</div>
          <div class="typing-actions" style="justify-content:flex-start;margin-top:16px">
            <button class="btn btn-outline btn-sm" data-speak="${esc(D.WRITING.model.kana)}">Слушать модель</button>
          </div>
          <div style="margin-top:22px;padding-top:18px;border-top:1px solid var(--line)">
            <div class="eyebrow">СТРУКТУРА</div>
            <div class="status-row" style="margin-top:10px"><span class="dot" style="background:var(--green)"></span>Приветствие: はじめまして</div>
            <div class="status-row" style="margin-top:8px"><span class="dot" style="background:var(--green)"></span>Имя: わたしは ～です</div>
            <div class="status-row" style="margin-top:8px"><span class="dot" style="background:var(--green)"></span>Страна: ～から きました</div>
            <div class="status-row" style="margin-top:8px"><span class="dot" style="background:var(--green)"></span>Работа: ～です</div>
            <div class="status-row" style="margin-top:8px"><span class="dot" style="background:var(--green)"></span>Завершение: どうぞ よろしく</div>
          </div>
        </article>

        <article class="writer-card glass">
          <div class="eyebrow">СВОЙ ТЕКСТ</div>
          <div class="field" style="margin-top:14px">
            <label for="wName">Имя (катаканой, кандзи или латиницей)</label>
            <input id="wName" autocomplete="off" placeholder="Майк Миллер / ミラー" value="${esc(d.name)}">
          </div>
          <div class="field-row">
            <div class="field">
              <label for="wCountry">Страна</label>
              <select id="wCountry">${D.WRITING.countries.map(c => `<option ${d.country === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label for="wJob">Профессия</label>
              <select id="wJob">${D.WRITING.jobs.map(j => `<option value="${esc(j.kana)}" ${d.job === j.kana ? 'selected' : ''}>${esc(j.kana)} — ${esc(j.ru)}</option>`).join('')}</select>
            </div>
          </div>
          <div class="output-box" id="writerOutput">${esc(writerText()).replace(/\n/g, '<br>')}</div>
          <div class="output-actions">
            <button class="btn btn-outline btn-sm" data-action="writing-speak">Слушать</button>
            <button class="btn btn-outline btn-sm" data-action="writing-copy">Копировать</button>
            <button class="btn btn-dark btn-sm" data-action="writing-done">${done ? '✓ Пройдено' : 'Отметить выполненным'}</button>
          </div>
          <p style="font-size:10.5px;color:var(--faint);margin-top:12px;line-height:1.5">Имя можно вписать каной. Если оставить пустым — появится подсказка-заглушка.</p>
        </article>
      </div>
    </section>`;
  }

  function mountWriting() {
    const d = draft();
    const name = $('#wName');
    const country = $('#wCountry');
    const job = $('#wJob');
    const output = $('#writerOutput');
    const sync = () => {
      d.name = name ? name.value : d.name;
      d.country = country ? country.value : d.country;
      d.job = job ? job.value : d.job;
      localStorage.setItem('istudyj.writing', JSON.stringify(d));
      if (output) output.innerHTML = esc(writerText()).replace(/\n/g, '<br>');
    };
    [name, country, job].forEach(el => { if (el) el.addEventListener('input', sync); });
    [country, job].forEach(el => { if (el) el.addEventListener('change', sync); });
  }

  /* ========================================================================
     ТЕСТ
     ======================================================================== */
  function testQuestionHTML() {
    const t = TEST[ui.test.index];
    if (!t) return '';
    const answered = ui.test.answered;
    const result = ui.test.results.find(r => r.id === t.id);
    let body = '';
    if (t.type === 'choice') {
      body = `<div class="option-list">
        ${t.options.map((o, i) => {
          let cls = '';
          if (answered) {
            if (i === t.answer) cls = ' correct';
            else if (result && result.value === i) cls = ' wrong';
          }
          return `<button class="option-btn${cls}" data-action="test-choice" data-i="${i}" ${answered ? 'disabled' : ''}><span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(o)}</span></button>`;
        }).join('')}
      </div>`;
    } else {
      body = `
        <input class="test-input" id="testInput" value="${esc(ui.test.input)}" placeholder="ответ каной или ромадзи" autocomplete="off" autocapitalize="off" spellcheck="false" ${answered ? 'disabled' : ''}>
        <div class="typing-actions" style="margin-top:10px">
          ${answered ? '' : '<button class="btn btn-dark" data-action="test-check">Проверить</button>'}
        </div>`;
    }
    return `
      <article class="test-card glass">
        <div class="test-top">
          <span class="chip">Вопрос ${ui.test.index + 1} / ${TEST.length}</span>
          <span class="chip line">${answered ? (result && result.ok ? 'верно' : 'ошибка') : '—'}</span>
        </div>
        <div class="progress-line" style="margin-bottom:22px"><div class="track"><i style="width:${Math.round(ui.test.index / TEST.length * 100)}%"></i></div></div>
        <div class="test-q">${t.q}</div>
        ${body}
        ${answered ? `<div class="feedback ${result && result.ok ? 'success' : 'error'}" style="margin-top:16px">${result && result.ok ? 'Верно. ' : 'Правильно: <span class="answer">' + esc(t.type === 'choice' ? t.options[t.answer] : t.answers[0]) + '</span>. '}${esc(t.explain || '')}</div>` : ''}
        <div class="ex-actions">
          ${answered ? `<button class="btn btn-dark" data-action="test-next">${ui.test.index === TEST.length - 1 ? 'Завершить' : 'Дальше'} <span class="arrow">→</span></button>` : ''}
          ${answered ? '' : `<button class="btn btn-ghost" data-action="test-skip">Пропустить</button>`}
        </div>
      </article>`;
  }

  function renderTest() {
    const t = ui.test;
    const best = Store.state.done.test;
    if (!t.started) {
      return `
      <section class="screen">
        <div class="page-head">
          <div class="copy"><div class="eyebrow">УРОК 01 · ФИНАЛ</div><h1>Проверка<span class="dim">.</span></h1><p class="lead">10 вопросов по словам, грамматике, числам и аудированию. 8 из 10 — урок пройден.</p></div>
          <div class="head-aside"><span class="chip">лучший: ${best}/10</span></div>
        </div>
        <article class="test-card glass" style="text-align:center">
          <div style="font-family:var(--font-jp);font-size:72px;line-height:1;color:rgba(29,29,31,.1)">一</div>
          <h2 style="margin:18px 0 8px">Готов проверить урок?</h2>
          <p style="color:var(--muted);font-size:13.5px;line-height:1.6;max-width:420px;margin:0 auto">Это не экзамен. Если ошибёшься — увидишь правильный ответ и сможешь вернуться к слабому месту.</p>
          <div class="typing-actions" style="justify-content:center;margin-top:22px">
            <button class="btn btn-dark" data-action="test-start">Начать тест <span class="arrow">→</span></button>
          </div>
        </article>
        <div class="lesson-tabs" style="margin-top:20px">
          <a href="#lesson" data-nav="lesson">← К уроку</a>
        </div>
      </section>`;
    }
    if (t.finished) {
      const pct = Math.round(t.score / TEST.length * 100);
      const pass = t.score >= 8;
      return `
      <section class="screen">
        <article class="test-card glass">
          <div class="test-result">
            <div class="score">${t.score}<small> / ${TEST.length}</small></div>
            <h2>${pass ? 'Урок 1 пройден' : 'Ещё немного'}</h2>
            <p>${pass ? 'Отличная работа. Возвращайся к словам по интервалам — они останутся.' : 'Посмотри ошибки и вернись к словам или грамматике. Это нормальная часть процесса.'}</p>
            <div class="typing-actions" style="justify-content:center;margin-top:22px">
              <button class="btn btn-dark" data-action="test-restart">Пройти ещё раз</button>
              <button class="btn btn-light" data-nav="lesson">К уроку</button>
              ${!pass ? '<button class="btn btn-outline" data-nav="words">К словам</button>' : ''}
            </div>
            <div class="progress-line" style="max-width:320px;margin:22px auto 0"><div class="track"><i style="width:${pct}%"></i></div><span class="pct">${pct}%</span></div>
          </div>
          <div style="margin-top:22px;border-top:1px solid var(--line);padding-top:16px">
            <div class="eyebrow" style="margin-bottom:10px">РАЗБОР</div>
            ${t.results.map(r => {
              const q = TEST.find(x => x.id === r.id);
              return `<div class="side-row"><span>${r.ok ? '✓' : '✗'} ${esc(q.q)}</span><b>${esc(r.ok ? 'верно' : (q.type === 'choice' ? q.options[q.answer] : q.answers[0]))}</b></div>`;
            }).join('')}
          </div>
        </article>
      </section>`;
    }
    return `
    <section class="screen">
      ${testQuestionHTML()}
    </section>`;
  }

  function mountTest() {
    const input = $('#testInput');
    if (input) {
      input.addEventListener('input', () => { ui.test.input = input.value; });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkTest(); } });
      if (!ui.test.answered) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 100);
    }
  }

  function checkTest() {
    if (ui.test.answered) return;
    const t = TEST[ui.test.index];
    if (!t) return;
    let ok = false;
    let value = null;
    if (t.type === 'choice') {
      // обработка в обработчике кнопки
      return;
    }
    value = ui.test.input;
    if (!value.trim()) { toast('Впиши ответ'); return; }
    ok = t.answers.some(a => answerMatches(value, [a]));
    finishTestQuestion(t, ok, value);
  }

  function finishTestQuestion(t, ok, value) {
    ui.test.answered = true;
    ui.test.results.push({ id: t.id, ok, value });
    if (ok) { ui.test.score += 1; Sound.correct(); } else Sound.wrong();
    redraw();
  }

  function nextTest() {
    if (ui.test.index >= TEST.length - 1) {
      ui.test.finished = true;
      ui.test.started = true;
      Store.state.done.test = Math.max(Store.state.done.test || 0, ui.test.score);
      Store.touch();
      Store.save();
      if (ui.test.score >= 8) { Sound.complete(); confetti(); } else Sound.flip();
    } else {
      ui.test.index += 1;
      ui.test.answered = false;
      ui.test.input = '';
    }
    redraw();
  }

  /* ========================================================================
     ПОВТОРЕНИЕ
     ======================================================================== */
  function reviewQueueStart() {
    const due = Store.dueCards(WORD_IDS);
    const fresh = Store.newCards(WORD_IDS).slice(0, Store.state.settings.dailyNew);
    const queue = [...due, ...fresh];
    ui.review = { started: true, queue, index: 0, correct: 0, answered: false, input: '', repeated: {}, done: 0, results: [] };
    redraw();
  }

  function reviewCardHTML() {
    const r = ui.review;
    const id = r.queue[r.index];
    const word = BY_ID[id];
    if (!word) return '<div class="review-empty">Нет карточек</div>';
    const isNew = !Store.getCard(id) || !Store.getCard(id).seen;
    return `
      <article class="review-card glass">
        <div class="review-top">
          <span class="chip ${isNew ? 'blue' : 'orange'}">${isNew ? 'новое слово' : 'повторение'}</span>
          <span class="chip line">${r.index + 1} / ${r.queue.length}</span>
        </div>
        <div class="queue-strip">${r.queue.map((_, i) => `<i class="${i < r.index ? 'done' : i === r.index ? 'now' : ''}"></i>`).join('')}</div>
        <div class="word-focus" style="padding-top:34px">
          <div class="word-big" style="font-size:clamp(27px,5vw,38px);font-family:var(--font);letter-spacing:-.02em">${esc(word.ru)}</div>
          <div class="word-note">${esc(word.note || '')}</div>
        </div>
        <div class="typing-area">
          <div class="typing-label">ВСПОМНИ И НАПИШИ</div>
          <div class="typing-box-wrap">
            <input class="typing-input" id="reviewInput" value="${esc(r.input)}" placeholder="romaji → かな" autocomplete="off" autocapitalize="off" spellcheck="false">
            <button class="typing-submit" data-action="review-check" aria-label="Проверить"><svg><use href="#i-check"/></svg></button>
          </div>
          <div class="typing-preview" id="reviewPreview">${r.input ? esc(KANA.romajiToKana(r.input)) : '<span class="hint">напиши слово по памяти</span>'}</div>
          <div class="typing-actions">
            <button class="btn btn-outline btn-sm" data-action="review-reveal">Показать ответ</button>
            <button class="btn btn-ghost btn-sm" data-action="review-next">Пропустить</button>
          </div>
          <div class="feedback" id="reviewFeedback"></div>
        </div>
      </article>`;
  }

  function renderReview() {
    const r = ui.review;
    const due = Store.dueTotal(WORD_IDS);
    const fresh = Math.min(Store.state.settings.dailyNew, Store.newCards(WORD_IDS).length);
    if (!r.started) {
      return `
      <section class="screen">
        <div class="page-head">
          <div class="copy"><div class="eyebrow">ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ</div><h1>Повторение<span class="dim">.</span></h1><p class="lead">SM-2: карточка возвращается через 1, 3, 7 дней, затем всё реже. Ошибка — сигнал повторить раньше.</p></div>
          <div class="head-aside"><span class="chip">${due} к повторению</span></div>
        </div>
        <div class="review-wrap">
          <article class="review-card glass">
            ${due + fresh === 0 ? `
              <div class="review-empty">
                <div class="big">完</div>
                <h2>На сегодня всё</h2>
                <p>Нет карточек к повторению. Можно выучить новые слова или отдохнуть — это тоже часть метода.</p>
                <div class="actions">
                  <button class="btn btn-dark" data-nav="words">Учить слова</button>
                  <button class="btn btn-light" data-nav="lesson">К уроку</button>
                </div>
              </div>` : `
              <div class="review-empty">
                <div class="big">${due > 0 ? '繰' : '新'}</div>
                <h2>${due > 0 ? 'Есть что повторить' : 'Можно начать новые'}</h2>
                <p>${due} ${plural(due, 'карточка ждёт', 'карточки ждут', 'карточек ждут')} повторения${fresh ? `, ещё ${fresh} ${plural(fresh, 'новое слово', 'новых слова', 'новых слов')} на сегодня` : ''}.</p>
                <div class="actions">
                  <button class="btn btn-dark" data-action="review-start">Начать <span class="arrow">→</span></button>
                  <button class="btn btn-light" data-nav="words">К словам</button>
                </div>
              </div>`}
          </article>
          <div class="quote-card">
            <span class="jp">復習は力なり。</span>
            <span>Повторение — сила.</span>
          </div>
        </div>
      </section>`;
    }
    if (r.index >= r.queue.length) {
      const total = r.results.length || 1;
      const pct = Math.round(r.correct / total * 100);
      return `
      <section class="screen">
        <div class="review-wrap">
          <article class="review-card glass">
            <div class="test-result">
              <div class="score">${r.correct}<small> / ${r.results.length}</small></div>
              <h2>Повторение завершено</h2>
              <p>${pct >= 80 ? 'Отлично. Следующий раз — по интервалам.' : 'Нормально. Ошибки вернутся раньше — так и работает память.'}</p>
              <div class="progress-line" style="max-width:320px;margin:20px auto 0"><div class="track"><i style="width:${pct}%"></i></div><span class="pct">${pct}%</span></div>
              <div class="typing-actions" style="justify-content:center;margin-top:22px">
                <button class="btn btn-dark" data-nav="lesson">К уроку</button>
                <button class="btn btn-light" data-action="review-restart">Ещё подход</button>
              </div>
            </div>
          </article>
        </div>
      </section>`;
    }
    return `
    <section class="screen">
      <div class="review-wrap">
        <div class="review-top">
          <div><div class="eyebrow">ПОВТОРЕНИЕ</div><h2 style="margin-top:6px;font-size:24px">${r.queue.length} карточек</h2></div>
          <button class="btn btn-ghost btn-sm" data-action="review-exit">Выйти</button>
        </div>
        ${reviewCardHTML()}
      </div>
    </section>`;
  }

  function mountReview() {
    const input = $('#reviewInput');
    if (input) {
      input.addEventListener('input', () => {
        ui.review.input = input.value;
        const p = $('#reviewPreview');
        if (p) p.innerHTML = input.value ? esc(KANA.romajiToKana(input.value)) : '<span class="hint">напиши слово по памяти</span>';
      });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkReview(); } });
      if (!ui.review.answered) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 100);
    }
  }

  function checkReview() {
    const r = ui.review;
    if (r.answered) return;
    const id = r.queue[r.index];
    const word = BY_ID[id];
    if (!word) return;
    const val = r.input;
    if (!val.trim()) return;
    const ok = answerMatches(val, [word.kana]);
    r.answered = true;
    r.results.push({ id, ok });
    if (ok) { r.correct += 1; Sound.correct(); } else { Sound.wrong(); }
    Store.grade(id, ok ? 5 : 1);
    if (!ok && !r.repeated[id]) {
      r.repeated[id] = true;
      r.queue.push(id);
    }
    const fb = $('#reviewFeedback');
    if (fb) {
      fb.className = 'feedback ' + (ok ? 'success' : 'error');
      fb.innerHTML = ok
        ? `Верно. <span class="answer">${esc(word.kana)}</span>`
        : `Правильно: <span class="answer">${esc(word.kana)}</span><span class="small">${esc(word.ru)}</span>`;
    }
    const input = $('#reviewInput');
    if (input) { input.classList.add(ok ? 'good' : 'bad'); input.disabled = true; }
    const actions = $('.typing-actions');
    if (actions) actions.innerHTML = `<button class="btn btn-dark btn-sm" data-action="review-next">Дальше <span class="arrow">→</span></button>`;
    syncChrome();
  }

  /* ========================================================================
     ПРОГРЕСС
     ======================================================================== */
  function renderProgress() {
    const st = Store.state.stats;
    const reviews = st.reviews || 0;
    const acc = reviews ? Math.round(st.correct / reviews * 100) : 0;
    const known = Store.knownCount();
    const seen = WORDS.filter(w => { const c = Store.getCard(w.id); return c && c.seen; }).length;
    const kana = Store.kanaLearned('hiragana') + Store.kanaLearned('katakana');
    const kanji = Object.keys(Store.state.kanji).filter(c => Store.state.kanji[c].learned).length;
    const pct = overallPct();
    const activity = Store.activityLast(14);
    const maxAct = Math.max(1, ...activity.map(a => a.actions));
    const forecast = Store.forecast(WORD_IDS, 7);
    const maxF = Math.max(1, ...forecast.map(f => f.count));

    return `
    <section class="screen">
      <div class="progress-hero glass">
        <div>
          <div class="eyebrow">ТВОЙ ПРОГРЕСС</div>
          <h1>${pct}% <span class="dim" style="font-size:.55em">курса</span></h1>
          <p class="lead">${pct < 25 ? 'Начало положено. Главное — не скорость, а регулярность.' : pct < 70 ? 'Хороший темп. Слова уже начинают возвращаться сами.' : 'Почти всё. Осталось закрепить и проверить себя.'}</p>
        </div>
        <div class="ring" style="--p:${pct}"><b>${pct}%</b></div>
      </div>

      <div class="progress-grid">
        <article class="panel glass">
          <h3>Слова</h3>
          <div class="stat-value" style="font-size:34px;font-weight:700;letter-spacing:-.05em">${seen}<small style="font-size:13px;color:var(--muted)"> / ${WORDS.length}</small></div>
          <p style="font-size:10.5px;color:var(--faint);margin-top:4px">изучено слов · закреплено ${known}</p>
          <div class="srs-bars" style="margin-top:16px">
            <div class="srs-bar"><div class="top"><span>Новые</span><span>${WORDS.length - seen}</span></div><div class="track"><i style="width:${(WORDS.length - seen) / WORDS.length * 100}%;background:var(--blue)"></i></div></div>
            <div class="srs-bar"><div class="top"><span>В изучении</span><span>${seen - known}</span></div><div class="track"><i style="width:${(seen - known) / WORDS.length * 100}%;background:var(--orange)"></i></div></div>
            <div class="srs-bar"><div class="top"><span>Закреплено</span><span>${known}</span></div><div class="track"><i style="width:${known / WORDS.length * 100}%;background:var(--green)"></i></div></div>
          </div>
        </article>
        <article class="panel glass">
          <h3>Азбука и кандзи</h3>
          <div class="side-row"><span>Хирагана</span><b>${Store.kanaLearned('hiragana')} / 46</b></div>
          <div class="side-row"><span>Катакана</span><b>${Store.kanaLearned('katakana')} / 46</b></div>
          <div class="side-row"><span>Кандзи</span><b>${kanji} / ${D.KANJI.length}</b></div>
          <div class="side-row"><span>Точность</span><b>${acc}%</b></div>
          <div class="side-row"><span>Всего повторений</span><b>${reviews}</b></div>
        </article>
        <article class="panel glass">
          <h3>Активность · 14 дней</h3>
          <div class="activity-bars">
            ${activity.map(a => `<div class="bar ${a.date === today() ? 'today' : ''}"><i style="height:${Math.max(3, a.actions / maxAct * 78)}px"></i><span>${a.date.slice(8)}</span></div>`).join('')}
          </div>
        </article>
      </div>

      <div class="progress-grid progress-grid-2">
        <article class="panel glass">
          <h3>Повторения на неделю</h3>
          <div class="forecast">
            ${forecast.map((f, i) => `<div class="fbar"><i style="height:${Math.max(3, f.count / maxF * 60)}px"></i><span>${i === 0 ? 'сег' : formatDate(f.date)}</span></div>`).join('')}
          </div>
        </article>
        <article class="panel glass">
          <h3>Разделы урока</h3>
          <div class="section-status">
            ${SECTIONS.map(s => {
              const stt = sectionStat(s.id);
              return `<div class="status-row ${stt.pct === 100 ? 'done' : ''}"><span class="dot"></span><span>${s.title}</span><b>${stt.done}/${stt.total}</b></div>`;
            }).join('')}
          </div>
        </article>
      </div>

      <div class="danger-zone glass">
        <div><b style="font-size:13px">Настройки и данные</b><p>Звук, показ кандзи, дневная норма и сброс прогресса. Всё хранится только в этом браузере.</p></div>
        <button class="btn btn-outline btn-sm" data-action="open-settings">Настройки</button>
      </div>
    </section>`;
  }

  /* ========================================================================
     SHEET / TOAST / CONFETTI
     ======================================================================== */
  function openSheet(html) {
    const backdrop = $('#sheetBackdrop');
    const sheet = $('#sheet');
    sheet.innerHTML = html;
    backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    const backdrop = $('#sheetBackdrop');
    backdrop.hidden = true;
    document.body.style.overflow = '';
    $('#sheet').innerHTML = '';
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  function confetti() {
    const box = $('#confetti');
    if (!box) return;
    const colors = ['#1d1d1f', '#4c6ef5', '#2d9d6f', '#bd7a2b', '#c7c7cf'];
    for (let i = 0; i < 34; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.top = '-10px';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.35) + 's';
      p.style.transform = `rotate(${Math.random() * 180}deg)`;
      box.appendChild(p);
      setTimeout(() => p.remove(), 1800);
    }
  }

  function openSettings() {
    const s = Store.state.settings;
    openSheet(`
      <div class="sheet-head">
        <h3>Настройки</h3>
        <button class="icon-btn" data-action="close-sheet" aria-label="Закрыть"><svg><use href="#i-close"/></svg></button>
      </div>
      <div class="sheet-row">
        <div><div class="label">Звуки</div><div class="desc">Клик, правильный и неправильный ответ</div></div>
        <label class="switch"><input type="checkbox" id="setSound" ${s.sound ? 'checked' : ''}><span></span></label>
      </div>
      <div class="sheet-row">
        <div><div class="label">Показ кандзи</div><div class="desc">Автоматически — только после прохождения кандзи</div></div>
        <select id="setKanji">
          <option value="auto" ${s.kanji === 'auto' ? 'selected' : ''}>Авто</option>
          <option value="always" ${s.kanji === 'always' ? 'selected' : ''}>Всегда</option>
          <option value="kana" ${s.kanji === 'kana' ? 'selected' : ''}>Только кана</option>
        </select>
      </div>
      <div class="sheet-row">
        <div><div class="label">Новых слов в день</div><div class="desc">Для режима повторения</div></div>
        <select id="setDaily">
          ${[5, 10, 15, 20, 29].map(n => `<option value="${n}" ${Number(s.dailyNew) === n ? 'selected' : ''}>${n}</option>`).join('')}
        </select>
      </div>
      <div class="sheet-row">
        <div><div class="label">Сбросить прогресс</div><div class="desc">Удалит SRS, кандзи и статистику</div></div>
        <button class="btn btn-sm btn-outline" data-action="reset-all" style="color:var(--red);border-color:rgba(207,75,75,.35)">Сбросить</button>
      </div>
      <div class="sheet-foot">
        <button class="btn btn-dark" style="width:100%" data-action="close-sheet">Готово</button>
      </div>
      <p style="font-size:10.5px;color:var(--faint);margin-top:14px;line-height:1.5">Данные хранятся локально (localStorage). Прогресс не синхронизируется между устройствами.</p>
    `);
    const sound = $('#setSound');
    if (sound) sound.addEventListener('change', () => {
      Store.state.settings.sound = sound.checked;
      Store.save();
      syncChrome();
      if (sound.checked) Sound.correct();
    });
    const kanji = $('#setKanji');
    if (kanji) kanji.addEventListener('change', () => {
      Store.state.settings.kanji = kanji.value;
      Store.save();
      redraw();
    });
    const daily = $('#setDaily');
    if (daily) daily.addEventListener('change', () => {
      Store.state.settings.dailyNew = Number(daily.value);
      Store.save();
      redraw();
    });
  }

  /* ========================================================================
     ГЛОБАЛЬНЫЕ ДЕЙСТВИЯ
     ======================================================================== */
  function handleAction(action, ds, el) {
    switch (action) {
      // слова
      case 'word-goto':
        ui.wordIndex = Number(ds.i);
        resetWordState();
        redraw();
        break;
      case 'word-mode':
        ui.wordMode = ds.mode;
        resetWordState();
        redraw();
        break;
      case 'word-next':
        ui.wordIndex = (ui.wordIndex + 1) % WORDS.length;
        resetWordState();
        redraw();
        break;
      case 'word-prev':
        ui.wordIndex = (ui.wordIndex - 1 + WORDS.length) % WORDS.length;
        resetWordState();
        redraw();
        break;
      case 'word-check':
        checkWordTyping();
        break;
      case 'word-reveal': {
        const w = currentWord();
        ui.wordAnswered = true;
        if (ui.wordMode === 'card') {
          ui.wordRevealed = !ui.wordRevealed;
          Sound.flip();
          redraw();
          break;
        }
        if (!ui.wordGraded) gradeWord(0);
        ui.wordRevealed = true;
        ui.wordInput = w.kana;
        const input = $('#wordInput');
        if (input) { input.value = w.kana; input.classList.add('bad'); }
        const p = $('#wordPreview'); if (p) p.textContent = w.kana;
        Sound.flip();
        wordFeedback(`Ответ: <span class="answer">${esc(w.kana)}</span><span class="small">${esc(w.romaji)} · ${esc(w.ru)}</span>`, 'info');
        const side = $('#wordSide');
        if (side) side.innerHTML = wordSideHTML(w);
        break;
      }
      case 'word-hint': {
        const w = currentWord();
        const target = wordTarget(w);
        ui.wordHintCount = Math.min(target.length, ui.wordHintCount + 1);
        wordFeedback(`Подсказка: <span class="answer">${esc(target.slice(0, ui.wordHintCount))}…</span>`, 'info');
        Sound.flip();
        break;
      }
      case 'word-kata':
        ui.wordKata = !ui.wordKata;
        redraw();
        break;
      case 'word-kanji':
        ui.wordForceKanji = !ui.wordForceKanji;
        redraw();
        break;
      case 'word-rate':
        gradeWord(Number(ds.q));
        if (Number(ds.q) >= 4) Sound.correct(); else Sound.wrong();
        toast(Number(ds.q) >= 4 ? 'Запомнилось — карточка вернётся позже' : 'Вернётся скоро');
        ui.wordIndex = (ui.wordIndex + 1) % WORDS.length;
        resetWordState();
        redraw();
        break;

      // письмо от руки
      case 'hw-guide':
        ui.hwGuide = !ui.hwGuide;
        Handwriting.setGuide($('#hwGrid') || $('#wordCardWrap') || APP, ui.hwGuide);
        if (el) el.textContent = ui.hwGuide ? 'Скрыть образец' : 'Показать образец';
        break;
      case 'hw-clear':
        Handwriting.clearAll($('#hwGrid') || $('#wordCardWrap') || APP);
        toast('Очищено');
        break;
      case 'hw-slide':
        moveHwSlide(Number(ds.dir) || 0);
        break;
      case 'hw-check': {
        const root = $('#hwGrid') || $('#wordCardWrap') || APP;
        if (root && root.dataset && root.dataset.study === 'kana') { checkKanaWriting(root); break; }
        if (root && root.dataset && root.dataset.study === 'kanji') { checkKanjiWriting(root); break; }
        const res = Handwriting.checkAll(root);
        if (!res.filled) { toast('Сначала напиши что-нибудь'); break; }
        if (res.good >= Math.max(1, Math.ceil(res.cells * 0.6))) {
          Sound.correct();
          if (ui.page === 'words' && !ui.wordGraded) gradeWord(4);
          ui.wordGraded = true;
          wordFeedback('Похоже на образец. Хорошо.', 'success');
          confetti();
        } else {
          Sound.wrong();
          wordFeedback('Форма пока отличается. Попробуй ещё или открой образец.', 'error');
        }
        break;
      }

      // азбука
      case 'kana-mode':
        ui.kanaMode = ds.mode;
        ui.kanaSelected = ds.mode === 'hiragana' ? 'あ' : 'ア';
        ui.kanaQuiz = null;
        ui.kanaRevealed = false;
        ui.kanaGuide = null;
        ui.kanaCharBlur = false;
        redraw();
        break;
      case 'kana-tab':
        ui.kanaTab = ds.tab;
        ui.kanaQuiz = null;
        ui.kanaRevealed = false;
        ui.kanaGuide = null;
        ui.kanaCharBlur = false;
        redraw();
        break;
      case 'kana-select': {
        ui.kanaSelected = ds.char;
        ui.kanaQuiz = null;
        ui.kanaRevealed = false;
        ui.kanaGuide = null;
        ui.kanaCharBlur = false;
        redraw();
        if (ds.scroll) {
          const card = $('#kanaCard');
          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        break;
      }
      case 'kana-prev':
        stepKana(-1);
        break;
      case 'kana-next':
        stepKana(1);
        break;
      case 'kana-guide': {
        const rec = kanaRec(ui.kanaMode, ui.kanaSelected);
        const hint = studyHint(rec ? rec.writes || 0 : 0, ui.kanaGuide);
        ui.kanaGuide = hint.opacity > 0 ? false : true;
        const grid = $('#hwGrid');
        if (grid) applyStudyGuide(grid, ui.kanaGuide);
        if (el) el.textContent = ui.kanaGuide ? 'Скрыть образец' : 'Показать образец';
        Sound.click();
        break;
      }
      case 'kana-char-blur': {
        ui.kanaCharBlur = !ui.kanaCharBlur;
        const card = $('#kanaCard');
        if (card) {
          const charEl = $('.study-char', card);
          if (charEl) {
            charEl.classList.toggle('blurred', ui.kanaCharBlur);
            charEl.title = ui.kanaCharBlur ? 'Показать знак' : 'Скрыть знак';
          }
          const btn = $('button[data-action="kana-char-blur"]', card);
          if (btn) btn.textContent = ui.kanaCharBlur ? 'Показать знак' : 'Скрыть знак';
        }
        Sound.flip();
        break;
      }
      case 'kana-reveal':
        ui.kanaRevealed = !ui.kanaRevealed;
        Sound.flip();
        redraw();
        break;
      case 'kana-quiz-choice': {
        const q = ui.kanaQuiz;
        if (!q || q.answered) break;
        const i = Number(ds.i);
        q.picked = i;
        q.answered = true;
        const ok = q.options[i] === q.answer;
        Store.kanaQuizMark(ui.kanaMode, q.char, ok);
        Sound[ok ? 'correct' : 'wrong']();
        redraw();
        break;
      }
      case 'kana-quiz-start':
        newKanaQuiz();
        break;
      case 'kana-quiz-next':
        newKanaQuiz();
        break;

      // грамматика
      case 'grammar-select':
        ui.grammarIndex = Number(ds.i);
        redraw();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
      case 'grammar-done':
        Store.markDone('grammar', ds.id);
        Sound.correct();
        toast('Грамматика отмечена');
        redraw();
        break;

      // практика
      case 'practice-set':
        ui.practiceSet = ds.set;
        ui.practiceIndex = 0;
        ui.practiceState = null;
        ui.practiceInput = '';
        ui.practiceHand = false;
        ui.practiceHandFor = null;
        ui.practiceRu = false;
        ui.practiceRuBlur = false;
        ui.hwSlide = 0;
        ui.buildFor = null;
        ui.buildPicked = [];
        redraw();
        break;
      case 'ex-choice': {
        const ex = currentExercise();
        if (!ex || ex.type !== 'choice') break;
        const i = Number(ds.i);
        const ok = i === ex.answer;
        Sound[ok ? 'correct' : 'wrong']();
        if (ok) {
          Store.markDone('exercises', ex.id);
          ui.practiceState = { type: 'success', html: `Верно. <span class="answer">${esc(ex.options[ex.answer])}</span><span class="small">${esc(ex.explain || '')}</span>` };
          confetti();
        } else {
          ui.practiceState = { type: 'error', html: `Неверно. Правильный ответ подсвечен зелёным.` };
          const fb = $('#exFeedback');
          if (fb) { fb.className = 'feedback error'; fb.innerHTML = 'Неверно. Правильный ответ подсвечен зелёным.'; }
          // подсветим правильный вариант и ошибку
          const card = el.closest('.option-list');
          if (card) {
            $$('.option-btn', card).forEach((b, bi) => {
              b.disabled = true;
              if (bi === ex.answer) b.classList.add('correct');
              if (bi === i) b.classList.add('wrong');
            });
          }
        }
        if (ok) redraw();
        break;
      }
      case 'ex-check':
        checkExercise();
        break;
      case 'ex-hand':
        ui.practiceHand = !ui.practiceHand;
        if (!ui.practiceHand) ui.practiceState = null;
        renderPracticeCard();
        break;
      case 'ex-hand-check':
        checkHandParticle();
        break;
      case 'ex-ru': {
        ui.practiceRu = !ui.practiceRu;
        const box = $('#exTranslation');
        if (box) box.hidden = !ui.practiceRu;
        if (el) el.textContent = ui.practiceRu ? 'Скрыть перевод' : 'Перевод';
        break;
      }
      case 'ex-ru-blur': {
        ui.practiceRuBlur = !ui.practiceRuBlur;
        const text = $('#exTranslation .ex-translation-text');
        if (text) text.classList.toggle('blurred', ui.practiceRuBlur);
        if (el) {
          el.textContent = ui.practiceRuBlur ? 'Показать' : 'Размыть';
          el.setAttribute('aria-pressed', String(ui.practiceRuBlur));
        }
        Sound.flip();
        break;
      }
      case 'ex-reveal': {
        const ex = currentExercise();
        if (!ex || ex.type !== 'fill') break;
        ui.practiceState = { type: 'info', html: `Ответ: <span class="answer">${esc(ex.answers[0])}</span><span class="small">${esc(ex.explain || '')}</span>` };
        Sound.flip();
        renderPracticeCard();
        break;
      }
      case 'ex-next':
        goPractice(1);
        break;
      case 'ex-prev':
        goPractice(-1);
        break;
      case 'build-add': {
        const ex = currentExercise();
        if (!ex || ex.type !== 'build') break;
        const idx = Number(ds.idx);
        if (!ui.buildPicked.includes(idx)) {
          ui.buildPicked.push(idx);
          renderPracticeCard();
        }
        break;
      }
      case 'build-remove': {
        ui.buildPicked.splice(Number(ds.pos), 1);
        renderPracticeCard();
        break;
      }

      // аудио
      case 'listen-choice': {
        const task = D.LISTENING.find(t => t.id === ds.task);
        if (!task) break;
        const qi = Number(ds.q), i = Number(ds.i);
        (ui.listen[task.id] || (ui.listen[task.id] = {}))[qi] = i;
        const q = task.questions[qi];
        const ok = i === q.answer;
        Sound[ok ? 'correct' : 'wrong']();
        const wrap = el.parentElement;
        $$('.listen-opt', wrap).forEach((b, bi) => {
          b.classList.remove('correct', 'wrong');
          if (bi === q.answer) b.classList.add('correct');
          if (bi === i && !ok) b.classList.add('wrong');
        });
        if (ok) checkListenCompletion(task);
        break;
      }
      case 'listen-check-num': {
        const task = D.LISTENING.find(t => t.id === ds.task);
        if (!task) break;
        const qi = Number(ds.q);
        const card = el.closest('.listen-q');
        const input = card && card.querySelector('.listen-num');
        if (!input) break;
        const v = input.value.trim();
        (ui.listen[task.id] || (ui.listen[task.id] = {}))[qi] = v;
        const q = task.questions[qi];
        const ok = String(v) === String(q.answer);
        input.classList.remove('good', 'bad');
        input.classList.add(ok ? 'good' : 'bad');
        Sound[ok ? 'correct' : 'wrong']();
        if (!ok) toast('Пока неверно. Послушай ещё раз или открой скрипт.');
        if (ok) checkListenCompletion(task);
        break;
      }
      case 'audio-toggle':
      case 'audio-speed':
      case 'audio-seek':
        // audio mount binds real listeners; here for keyboard/click fallback
        break;

      // кандзи
      case 'kanji-select': {
        let list = kanjiList();
        let i = list.findIndex(x => x.char === ds.char);
        if (i < 0) {
          ui.kanjiGroup = 'all';
          list = kanjiList();
          i = list.findIndex(x => x.char === ds.char);
        }
        ui.kanjiIndex = Math.max(0, i);
        ui.kanjiTab = 'write';
        ui.kanjiQuiz = null;
        ui.kanjiRevealed = false;
        ui.kanjiGuide = null;
        ui.kanjiCharBlur = false;
        redraw();
        if (ds.scroll) {
          const card = $('#kanjiCard');
          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        break;
      }
      case 'kanji-prev':
        stepKanji(-1);
        break;
      case 'kanji-next':
        stepKanji(1);
        break;
      case 'kanji-tab':
        ui.kanjiTab = ds.tab;
        ui.kanjiQuiz = null;
        ui.kanjiRevealed = false;
        ui.kanjiGuide = null;
        ui.kanjiCharBlur = false;
        redraw();
        break;
      case 'kanji-group':
        ui.kanjiGroup = ds.group;
        ui.kanjiIndex = 0;
        ui.kanjiQuiz = null;
        ui.kanjiRevealed = false;
        ui.kanjiGuide = null;
        ui.kanjiCharBlur = false;
        redraw();
        break;
      case 'kanji-guide': {
        const rec = Store.state.kanji[currentKanji().char];
        const hint = studyHint(rec ? rec.writes || 0 : 0, ui.kanjiGuide);
        ui.kanjiGuide = hint.opacity > 0 ? false : true;
        const grid = $('#hwGrid');
        if (grid) applyStudyGuide(grid, ui.kanjiGuide);
        if (el) el.textContent = ui.kanjiGuide ? 'Скрыть образец' : 'Показать образец';
        Sound.click();
        break;
      }
      case 'kanji-char-blur': {
        ui.kanjiCharBlur = !ui.kanjiCharBlur;
        const card = $('#kanjiCard');
        if (card) {
          const charEl = $('.study-char', card);
          if (charEl) {
            charEl.classList.toggle('blurred', ui.kanjiCharBlur);
            charEl.title = ui.kanjiCharBlur ? 'Показать кандзи' : 'Скрыть кандзи';
          }
          const btn = $('button[data-action="kanji-char-blur"]', card);
          if (btn) btn.textContent = ui.kanjiCharBlur ? 'Показать кандзи' : 'Скрыть кандзи';
        }
        Sound.flip();
        break;
      }
      case 'kanji-reveal':
        ui.kanjiRevealed = !ui.kanjiRevealed;
        Sound.flip();
        redraw();
        break;
      case 'kanji-quiz-choice': {
        const q = ui.kanjiQuiz;
        if (!q || q.answered) break;
        const i = Number(ds.i);
        q.picked = i;
        q.answered = true;
        const ok = q.options[i] === q.answer;
        Store.kanjiQuizMark(q.char, ok);
        Sound[ok ? 'correct' : 'wrong']();
        redraw();
        break;
      }
      case 'kanji-quiz-next':
        newKanjiQuiz();
        break;
      case 'kanji-open':
        openKanji(ds.char);
        break;
      case 'kanji-toggle': {
        const known = !!Store.state.kanji[ds.char]?.learned;
        Store.setKanjiLearned(ds.char, !known);
        Sound[known ? 'flip' : 'correct']();
        closeSheet();
        toast(known ? 'Кандзи возвращён в изучение' : 'Кандзи пройден');
        redraw();
        break;
      }
      case 'kanji-say':
        speak(ds.char);
        break;

      // письмо
      case 'writing-speak':
        speak(writerText());
        break;
      case 'writing-copy':
        navigator.clipboard?.writeText(writerText()).then(() => toast('Скопировано')).catch(() => toast('Не удалось скопировать'));
        break;
      case 'writing-done':
        Store.state.done.writing = true;
        Store.touch();
        Store.save();
        Sound.complete();
        confetti();
        toast('Письмо отмечено');
        redraw();
        break;

      // тест
      case 'test-start':
        ui.test = { started: true, index: 0, answers: {}, results: [], answered: false, score: 0, input: '', finished: false };
        redraw();
        break;
      case 'test-choice': {
        if (ui.test.answered) break;
        const q = TEST[ui.test.index];
        const i = Number(ds.i);
        finishTestQuestion(q, i === q.answer, i);
        break;
      }
      case 'test-check':
        checkTest();
        break;
      case 'test-next':
        nextTest();
        break;
      case 'test-skip': {
        const q = TEST[ui.test.index];
        finishTestQuestion(q, false, null);
        break;
      }
      case 'test-restart':
        ui.test = { started: true, index: 0, answers: {}, results: [], answered: false, score: 0, input: '', finished: false };
        redraw();
        break;

      // повторение
      case 'review-start':
        reviewQueueStart();
        break;
      case 'review-check':
        checkReview();
        break;
      case 'review-reveal': {
        const r = ui.review;
        const id = r.queue[r.index];
        const w = BY_ID[id];
        if (!w) break;
        ui.review.answered = true;
        ui.review.input = w.kana;
        const input = $('#reviewInput');
        if (input) { input.value = w.kana; input.classList.add('bad'); input.disabled = true; }
        const p = $('#reviewPreview'); if (p) p.textContent = w.kana;
        Sound.flip();
        Store.grade(id, 1);
        r.results.push({ id, ok: false });
        if (!r.repeated[id]) { r.repeated[id] = true; r.queue.push(id); }
        const fb = $('#reviewFeedback');
        if (fb) { fb.className = 'feedback info'; fb.innerHTML = `Ответ: <span class="answer">${esc(w.kana)}</span><span class="small">${esc(w.ru)}</span>`; }
        const actions = $('.typing-actions');
        if (actions) actions.innerHTML = `<button class="btn btn-dark btn-sm" data-action="review-next">Дальше <span class="arrow">→</span></button>`;
        break;
      }
      case 'review-next':
        ui.review.index += 1;
        ui.review.answered = false;
        ui.review.input = '';
        redraw();
        break;
      case 'review-exit':
        ui.review.started = false;
        redraw();
        break;
      case 'review-restart':
        ui.review.started = false;
        redraw();
        break;

      // настройки
      case 'open-settings':
        openSettings();
        break;
      case 'close-sheet':
        closeSheet();
        break;
      case 'reset-all':
        if (confirm('Удалить весь прогресс? Это действие нельзя отменить.')) {
          Store.resetAll();
          localStorage.removeItem('istudyj.writing');
          ui.writing = null;
          closeSheet();
          toast('Прогресс сброшен');
          ui.wordIndex = 0;
          ui.grammarIndex = 0;
          ui.test = { started: false, index: 0, answers: {}, results: [], answered: false, score: 0, input: '' };
          ui.review.started = false;
          redraw();
        }
        break;
      default:
        break;
    }
  }

  /* ========================================================================
     ГЛОБАЛЬНЫЕ СОБЫТИЯ
     ======================================================================== */
  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      Sound.click();
      navigate(nav.dataset.nav);
      return;
    }
    const speakEl = e.target.closest('[data-speak]');
    if (speakEl) {
      e.preventDefault();
      Sound.listen();
      speak(speakEl.dataset.speak);
      return;
    }
    if (e.target.closest('input, select, textarea, label')) return;
    const act = e.target.closest('[data-action]');
    if (act) {
      e.preventDefault();
      if (!['listen-choice', 'listen-check-num', 'ex-choice', 'word-rate', 'test-choice', 'writing-copy'].includes(act.dataset.action)) Sound.click();
      handleAction(act.dataset.action, act.dataset, act);
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#sheetBackdrop').hidden) closeSheet();
    }
    if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('input, textarea, select, button, a')) {
      const navEl = e.target.closest('[data-nav]');
      if (navEl) {
        e.preventDefault();
        Sound.click();
        navigate(navEl.dataset.nav);
        return;
      }
    }
    if (ui.page === 'kana' && !e.target.closest('input, textarea, select') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      stepKana(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  $('#sheetBackdrop').addEventListener('click', e => {
    if (e.target.id === 'sheetBackdrop') closeSheet();
  });

  $('#soundBtn').addEventListener('click', () => {
    const s = Store.state.settings;
    s.sound = !s.sound;
    Store.save();
    syncChrome();
    if (s.sound) Sound.correct();
    toast(s.sound ? 'Звук включён' : 'Звук выключен');
  });

  $('#settingsBtn').addEventListener('click', () => { Sound.click(); openSettings(); });

  window.addEventListener('hashchange', () => {
    if (!$('#sheetBackdrop').hidden) closeSheet();
    redraw();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Старт
  redraw();
})();
