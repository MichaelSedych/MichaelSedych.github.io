/* iStudyJ — кана, ромадзи → кана, нормализация ответов. */
(function () {
  'use strict';

  const H_ROWS = [
    [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']],
    [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']],
    [['さ', 'sa'], ['し', 'shi'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']],
    [['た', 'ta'], ['ち', 'chi'], ['つ', 'tsu'], ['て', 'te'], ['と', 'to']],
    [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']],
    [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu'], ['へ', 'he'], ['ほ', 'ho']],
    [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']],
    [['や', 'ya'], null, ['ゆ', 'yu'], null, ['よ', 'yo']],
    [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']],
    [['わ', 'wa'], null, null, null, ['を', 'wo']],
    [['ん', 'n'], null, null, null, null]
  ];

  const K_ROWS = [
    [['ア', 'a'], ['イ', 'i'], ['ウ', 'u'], ['エ', 'e'], ['オ', 'o']],
    [['カ', 'ka'], ['キ', 'ki'], ['ク', 'ku'], ['ケ', 'ke'], ['コ', 'ko']],
    [['サ', 'sa'], ['シ', 'shi'], ['ス', 'su'], ['セ', 'se'], ['ソ', 'so']],
    [['タ', 'ta'], ['チ', 'chi'], ['ツ', 'tsu'], ['テ', 'te'], ['ト', 'to']],
    [['ナ', 'na'], ['ニ', 'ni'], ['ヌ', 'nu'], ['ネ', 'ne'], ['ノ', 'no']],
    [['ハ', 'ha'], ['ヒ', 'hi'], ['フ', 'fu'], ['ヘ', 'he'], ['ホ', 'ho']],
    [['マ', 'ma'], ['ミ', 'mi'], ['ム', 'mu'], ['メ', 'me'], ['モ', 'mo']],
    [['ヤ', 'ya'], null, ['ユ', 'yu'], null, ['ヨ', 'yo']],
    [['ラ', 'ra'], ['リ', 'ri'], ['ル', 'ru'], ['レ', 're'], ['ロ', 'ro']],
    [['ワ', 'wa'], null, null, null, ['ヲ', 'wo']],
    [['ン', 'n'], null, null, null, null]
  ];

  const H_VOICED = [
    [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']],
    [['ざ', 'za'], ['じ', 'ji'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']],
    [['だ', 'da'], ['ぢ', 'ji'], ['づ', 'zu'], ['で', 'de'], ['ど', 'do']],
    [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']],
    [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']]
  ];

  const K_VOICED = [
    [['ガ', 'ga'], ['ギ', 'gi'], ['グ', 'gu'], ['ゲ', 'ge'], ['ゴ', 'go']],
    [['ザ', 'za'], ['ジ', 'ji'], ['ズ', 'zu'], ['ゼ', 'ze'], ['ゾ', 'zo']],
    [['ダ', 'da'], ['ヂ', 'ji'], ['ヅ', 'zu'], ['デ', 'de'], ['ド', 'do']],
    [['バ', 'ba'], ['ビ', 'bi'], ['ブ', 'bu'], ['ベ', 'be'], ['ボ', 'bo']],
    [['パ', 'pa'], ['ピ', 'pi'], ['プ', 'pu'], ['ペ', 'pe'], ['ポ', 'po']]
  ];

  const H_COMBOS = [
    ['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo'],
    ['しゃ', 'sha'], ['しゅ', 'shu'], ['しょ', 'sho'],
    ['ちゃ', 'cha'], ['ちゅ', 'chu'], ['ちょ', 'cho'],
    ['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo'],
    ['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo'],
    ['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo'],
    ['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo'],
    ['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo'],
    ['じゃ', 'ja'], ['じゅ', 'ju'], ['じょ', 'jo'],
    ['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo'],
    ['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo']
  ];

  const K_COMBOS = H_COMBOS.map(([k, r]) => [k.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60)), r]);

  const MAP = {};
  function add(r, k) { MAP[r] = k; }
  [H_ROWS, H_VOICED].forEach(rows => rows.forEach(row => row.forEach(x => x && add(x[1], x[0]))));
  H_COMBOS.forEach(x => add(x[1], x[0]));

  // Популярные альтернативные записи ромадзи.
  const ALIASES = {
    si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ',
    sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
    cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
    zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', dya: 'ぢゃ', dyu: 'ぢゅ', dyo: 'ぢょ',
    fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
    tcha: 'っちゃ', tchi: 'っち', tchu: 'っちゅ', tche: 'っちぇ', tcho: 'っちょ',
    xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ',
    la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ',
    xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ',
    xtu: 'っ', xtsu: 'っ', ltu: 'っ', ltsu: 'っ',
    vyi: 'ゔぃ', vye: 'ゔぇ', vya: 'ゔゃ', vyu: 'ゔゅ', vyo: 'ゔょ'
  };
  Object.keys(ALIASES).forEach(k => add(k, ALIASES[k]));

  function romajiToKana(input) {
    let s = String(input || '').toLowerCase();
    let out = '';
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      const next = s[i + 1];
      if (c === ' ') { out += ' '; i++; continue; }
      if (c === '-' || c === 'ー') { out += 'ー'; i++; continue; }
      if (c === "'") { i++; continue; }
      if (/[bcdfghjklmpqrstvwxyz]/.test(c) && next === c && c !== 'n') {
        out += 'っ'; i++; continue;
      }
      if (c === 'n') {
        if (!next) { out += 'ん'; i++; continue; }
        if (next === "'") { out += 'ん'; i += 2; continue; }
        if (next === 'n') {
          const after = s[i + 2];
          if (after && /[aiueoy]/.test(after)) { out += 'ん'; i += 1; }
          else { out += 'ん'; i += 2; }
          continue;
        }
        if (!/[aiueoy]/.test(next)) { out += 'ん'; i++; continue; }
      }
      let matched = false;
      for (let len = 4; len >= 1; len--) {
        const chunk = s.substr(i, len);
        if (MAP[chunk]) { out += MAP[chunk]; i += len; matched = true; break; }
      }
      if (!matched) { out += c; i++; }
    }
    return out;
  }

  function toHiragana(s) {
    return String(s || '').replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  }
  function toKatakana(s) {
    return String(s || '').replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  }

  const VOWELS = {};
  const VOWEL_GROUPS = {
    a: 'あかさたなはまやらわがざだばぱぁゃゎ',
    i: 'いきしちにひみりゐぎじぢびぴぃ',
    u: 'うくすつぬふむゆるぐずづぶぷぅゅゔ',
    e: 'えけせてねへめれゑげぜでべぺぇ',
    o: 'おこそとのほもよろをごぞどぼぽぉょ'
  };
  Object.keys(VOWEL_GROUPS).forEach(v => [...VOWEL_GROUPS[v]].forEach(c => VOWELS[c] = v));

  function normalizeKana(raw) {
    let s = toHiragana(String(raw || '').toLowerCase());
    s = s.replace(/[～~〜]/g, '');
    s = s.replace(/[\s\u3000]/g, '');
    s = s.replace(/[。、,.!?！？「」『』（）()・…:：;；]/g, '');
    s = s.replace(/[ー－—–]/g, 'ー');
    s = s.replace(/ー/g, (m, offset, str) => {
      const prev = str[offset - 1] || '';
      return VOWELS[prev] ? { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' }[VOWELS[prev]] : '';
    });
    s = s.replace(/(.)う/g, (m, prev) => VOWELS[prev] === 'o' ? prev + 'お' : m);
    s = s.replace(/(.)い/g, (m, prev) => VOWELS[prev] === 'e' ? prev + 'え' : m);
    return s;
  }

  function kanaVariants(raw) {
    const n = normalizeKana(raw);
    const out = [n];
    const alt1 = n.replace(/づ/g, 'ず').replace(/ぢ/g, 'じ');
    const alt2 = n.replace(/を/g, 'お');
    const alt3 = n.replace(/は/g, 'わ');
    if (!out.includes(alt1)) out.push(alt1);
    if (!out.includes(alt2)) out.push(alt2);
    if (!out.includes(alt3)) out.push(alt3);
    return out;
  }

  function matchKana(input, target) {
    const a = kanaVariants(input);
    const b = kanaVariants(target);
    return a.some(x => b.includes(x));
  }

  window.KANA = {
    H_ROWS, K_ROWS, H_VOICED, K_VOICED, H_COMBOS, K_COMBOS,
    romajiToKana, toHiragana, toKatakana, normalizeKana, matchKana,
    rowsFor: mode => mode === 'katakana' ? K_ROWS : H_ROWS,
    voicedFor: mode => mode === 'katakana' ? K_VOICED : H_VOICED,
    combosFor: mode => mode === 'katakana' ? K_COMBOS : H_COMBOS
  };
})();
