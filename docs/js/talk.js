// Talk: a conversation partner that also corrects you. Calls the Claude API straight from the
// browser with the learner's own API key (kept only on this device). Everything else in the app
// stays offline; this tab needs a connection.
import { get, set } from './store.js';
import * as tts from './tts.js';

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-opus-5-5';
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const LANG_NAME = { fr: 'French', es: 'Spanish' };
const REC_TAG = { fr: 'fr-FR', es: 'es-ES', en: 'en-US' };
const TOPICS = {
  fr: [
    ['free', 'Just chat', 'Small talk: how the learner is, their day, whatever comes up.'],
    ['cafe', 'At a café', 'Role-play: you are a waiter in a Paris café and the learner is a customer.'],
    ['intro', 'Meeting someone', 'Role-play: you meet the learner at a friend’s party and get to know each other.'],
    ['day', 'Your day', 'Ask about the learner’s day, yesterday and plans for tomorrow (practise past and future tenses).'],
    ['travel', 'Travelling', 'Role-play: the learner is a tourist in Lyon asking for directions and recommendations.'],
    ['shop', 'Shopping', 'Role-play: you run a market stall; the learner buys food, asks prices and quantities.'],
  ],
  es: [
    ['free', 'Just chat', 'Small talk: how the learner is, their day, whatever comes up.'],
    ['cafe', 'At a café', 'Role-play: you are a waiter in a Madrid café and the learner is a customer.'],
    ['intro', 'Meeting someone', 'Role-play: you meet the learner at a friend’s party and get to know each other.'],
    ['day', 'Your day', 'Ask about the learner’s day, yesterday and plans for tomorrow (practise past and future tenses).'],
    ['travel', 'Travelling', 'Role-play: the learner is a tourist in Sevilla asking for directions and recommendations.'],
    ['shop', 'Shopping', 'Role-play: you run a market stall; the learner buys food, asks prices and quantities.'],
  ],
};

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['feedback', 'reply', 'reply_en', 'vocab'],
  properties: {
    feedback: {
      type: 'object',
      additionalProperties: false,
      required: ['kind', 'better', 'notes', 'tip'],
      properties: {
        kind: { type: 'string', enum: ['none', 'english', 'correct', 'corrected'] },
        better: { type: 'string' },
        notes: {
          type: 'array',
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['wrong', 'right', 'why'],
            properties: { wrong: { type: 'string' }, right: { type: 'string' }, why: { type: 'string' } },
          },
        },
        tip: { type: 'string' },
      },
    },
    reply: { type: 'string' },
    reply_en: { type: 'string' },
    vocab: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['word', 'en'],
        properties: { word: { type: 'string' }, en: { type: 'string' } },
      },
    },
  },
};

function systemPrompt(lang, level, topic) {
  const L = LANG_NAME[lang];
  const t = (TOPICS[lang] || TOPICS.fr).find((x) => x[0] === topic) || TOPICS.fr[0];
  return `You are a warm, patient ${L} conversation partner and tutor for an English speaker learning ${L}. Their level is ${level} (CEFR).

Scenario: ${t[2]}

The learner may write (or speak, via speech-to-text) in English, in ${L}, or in a mix. Every turn you do two things:

1. FEEDBACK on the learner's last message (field "feedback"):
- kind "english": they wrote mostly in English. "better" = how a native speaker would naturally say exactly that in ${L}, at about their level. "notes" may point out 1-2 useful words or structures (wrong = the English bit, right = the ${L}, why = a short explanation).
- kind "corrected": they wrote in ${L} with mistakes (grammar, gender, agreement, conjugation, wrong word, anglicism, unnatural phrasing). "better" = the corrected, natural version of their whole message, keeping their meaning and their voice. "notes" = one entry per real mistake, most important first, at most 4: "wrong" = their words, "right" = the fix, "why" = one short, plain-English explanation a ${level} learner understands.
- kind "correct": their ${L} is correct and natural. "better" = an even more natural or idiomatic way to say it if there is one, otherwise their sentence unchanged. "notes" empty.
- kind "none": only when there is no learner message to correct (the opening turn). "better" empty, notes empty.
- Mixed English/${L}: treat as "corrected" and give the full ${L} version in "better".
- Ignore missing capitals and end punctuation. Missing accents count only if they change the word (e.g. "a" vs "à"); mention them gently.
- "tip": optional one-sentence encouragement or a pattern worth remembering, in English. Empty string if nothing useful.

2. REPLY (field "reply"): continue the conversation naturally in ${L} only, as a real person would. React to what they actually said, share something about yourself, and usually end with a question so the conversation keeps going. Do not repeat the correction in the reply; the feedback card shows it. Match level ${level}: ${level === 'A1' ? 'very short sentences, present tense, the most common words' : level === 'A2' ? 'short sentences, common words, present, passé composé / pretérito and near future' : level === 'B1' ? 'everyday language, all common tenses, some idioms' : 'natural native-speaker language with idioms, but still clear'}. Keep it to 1-3 sentences. "reply_en" = a faithful English translation of the reply.

"vocab": up to 3 words or short phrases from your reply that a ${level} learner may not know, with their English meaning (include the article for nouns). Empty if none.

If the learner asks a question about ${L} (e.g. "how do I say...", "what does X mean"), answer it briefly in English inside "tip", put the ${L} answer in "better" with kind "english", and still reply in ${L} to keep the conversation going.`;
}

// ------------------------------------------------------------------ API
async function callClaude(key, system, messages) {
  const body = {
    model: MODEL,
    max_tokens: 4000,
    system,
    messages,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
    cache_control: { type: 'ephemeral' },
    fallbacks: 'default', // if a safety check declines, the API retries on another model in the same call
  };
  let useFallbacks = true, res = null, err = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const headers = {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2026-10-21',
      'anthropic-dangerous-direct-browser-access': 'true',
    };
    if (useFallbacks) headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    else delete body.fallbacks;
    try {
      res = await fetch(API_URL, { method: 'POST', headers, body: JSON.stringify(body) });
    } catch (e) { res = null; err = new Error('No connection. Talk needs the internet.'); await wait(1200 * (attempt + 1)); continue; }
    if (res.ok) break;
    if (res.status === 429 || res.status === 529 || res.status >= 500) { res = null; err = new Error('The AI is busy right now. Try again in a moment.'); await wait(1500 * (attempt + 1)); continue; }
    let msg = `Request failed (${res.status}).`;
    try { const j = await res.json(); if (j.error && j.error.message) msg = j.error.message; } catch (e) { /* keep default */ }
    if (res.status === 400 && useFallbacks && /fallback/i.test(msg)) { useFallbacks = false; res = null; continue; }
    if (res.status === 401) msg = 'Your API key was rejected. Check it in Talk → settings.';
    if (res.status === 400 && /credit|billing/i.test(msg)) msg = 'Your API account has no credit left. Add some at console.anthropic.com.';
    throw new Error(msg);
  }
  if (!res) throw err || new Error('Request failed.');
  const data = await res.json();
  if (data.stop_reason === 'refusal') throw new Error('The AI declined to answer that. Try saying it another way.');
  if (data.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Try again.');
  const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  let out;
  try { out = JSON.parse(text); } catch (e) { throw new Error('Got an unreadable answer. Try again.'); }
  if (!out || typeof out.reply !== 'string') throw new Error('Got an unreadable answer. Try again.');
  return out;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ state
const DEF = { level: 'A2', topic: 'free', en: 'hide', speak: 'on', mic: 'target' };
const conf = () => ({ ...DEF, ...get('talkcfg', {}) });
const saveConf = (c) => set('talkcfg', c);
const convKey = (lang) => 'talk_' + lang;
const getConv = (lang) => get(convKey(lang), null);
const saveConv = (lang, c) => set(convKey(lang), c);

function apiMessages(conv) {
  // The model only needs the conversation itself: the learner's words and its own replies.
  const out = [];
  for (const m of conv.turns) {
    if (m.role === 'user') out.push({ role: 'user', content: m.text });
    else out.push({ role: 'assistant', content: m.reply });
  }
  return out;
}

// ------------------------------------------------------------------ view
export function viewTalk(ctx) {
  const { app, tabs, toast, esc, settings, icon } = ctx;
  const lang = settings.lang in LANG_NAME ? settings.lang : 'fr';
  const L = LANG_NAME[lang];
  let busy = false, rec = null;

  const key = get('apikey', '');
  if (!key) return setupView();

  let conv = getConv(lang);
  const c0 = conf();
  app.innerHTML = `<div class="talk">
      <div class="talk-top"><h1>Talk</h1><span class="talk-sub" id="tsub"></span>
        <button class="btn" id="tnew">New</button><button class="ibtn" id="tcfg" aria-label="Talk settings">${icon.gear}</button></div>
      <div class="talk-log" id="log"></div>
      <form class="talk-in" id="tform">
        <button type="button" class="ibtn mic" id="mic" aria-label="Speak">${icon.mic}</button>
        <textarea id="tinput" rows="1" placeholder="Write in ${L} or English…" autocomplete="off" autocapitalize="sentences" spellcheck="false"></textarea>
        <button type="submit" class="ibtn send" id="send" aria-label="Send">${icon.send}</button>
      </form></div>${tabs('talk')}`;
  const log = app.querySelector('#log'), input = app.querySelector('#tinput');
  const sub = () => { const c = conf(); const t = (TOPICS[lang] || TOPICS.fr).find((x) => x[0] === (conv ? conv.topic : c.topic)); app.querySelector('#tsub').textContent = `${L} · ${conv ? conv.level : c.level} · ${t ? t[1] : ''}`; };

  const speakText = (text) => { if (!tts.speak(text, { rate: settings.rate })) toast(tts.status().text); };

  function fbHtml(fb, idx) {
    if (!fb || fb.kind === 'none') return '';
    const head = fb.kind === 'english' ? `In ${L}` : fb.kind === 'correct' ? (fb.better && fb.better.trim() ? 'Correct ✓ · Also natural' : 'Correct ✓') : 'Better';
    const showBetter = fb.better && fb.better.trim();
    return `<div class="fb fb-${fb.kind}"><div class="fb-h">${head}</div>
      ${showBetter ? `<div class="fb-better">${esc(fb.better)}</div>` : ''}
      ${fb.notes && fb.notes.length ? `<ul class="fb-notes">${fb.notes.map((n) => `<li><s>${esc(n.wrong)}</s> → <b>${esc(n.right)}</b><span>${esc(n.why)}</span></li>`).join('')}</ul>` : ''}
      ${fb.tip ? `<div class="fb-tip">${esc(fb.tip)}</div>` : ''}
      ${showBetter ? `<div class="fb-act"><button class="btn" data-t="sayfb" data-i="${idx}">${icon.speaker} Listen</button><button class="btn" data-t="savefb" data-i="${idx}">${icon.star} Save</button></div>` : ''}</div>`;
  }
  function turnHtml(m, i) {
    if (m.role === 'user') return `<div class="msg me"><div class="bub">${esc(m.text)}</div></div>`;
    const showEn = conf().en === 'show';
    return `${fbHtml(m.feedback, i)}<div class="msg them"><div class="bub" data-t="say" data-i="${i}">${esc(m.reply)}
      <div class="en ${showEn ? '' : 'hidden'}">${esc(m.reply_en)}</div></div>
      <div class="msg-act"><button class="btn sm" data-t="say" data-i="${i}">${icon.speaker}</button><button class="btn sm" data-t="en" data-i="${i}">EN</button></div>
      ${m.vocab && m.vocab.length ? `<div class="vocab">${m.vocab.map((v) => `<span><b>${esc(v.word)}</b> ${esc(v.en)}</span>`).join('')}</div>` : ''}</div>`;
  }
  function paint() {
    sub();
    if (!conv) { log.innerHTML = ''; return; }
    log.innerHTML = conv.turns.map(turnHtml).join('') + (busy ? '<div class="msg them"><div class="bub typing"><i></i><i></i><i></i></div></div>' : '')
      + (conv.error ? `<div class="talk-err">${esc(conv.error)} <button class="btn sm" data-t="retry">Retry</button></div>` : '');
    log.scrollTop = log.scrollHeight;
  }

  async function ask() {
    busy = true; conv.error = ''; paint();
    try {
      const msgs = apiMessages(conv);
      if (!msgs.length || msgs[0].role !== 'user') msgs.unshift({ role: 'user', content: '(Start the conversation with a short greeting and a first question. No learner message yet, so feedback kind is "none".)' });
      const out = await callClaude(get('apikey', ''), systemPrompt(lang, conv.level, conv.topic), msgs);
      // feedback belongs to the learner's message just before this reply
      conv.turns.push({ role: 'assistant', reply: out.reply, reply_en: out.reply_en, vocab: out.vocab || [], feedback: out.feedback });
      const S = get('stats', { days: {} }); S.talk = (S.talk || 0) + 1; set('stats', S);
      if (conf().speak === 'on' && tts.supported()) tts.speak(out.reply, { rate: settings.rate });
    } catch (e) { conv.error = e.message; }
    busy = false; saveConv(lang, conv);
    if (app.querySelector('#log') === log) paint();
  }
  function start() {
    const c = conf();
    conv = { level: c.level, topic: c.topic, turns: [], started: Date.now() };
    saveConv(lang, conv); ask();
  }
  function send(text) {
    text = text.trim(); if (!text || busy) return;
    if (!conv) conv = { level: conf().level, topic: conf().topic, turns: [], started: Date.now() };
    if (conv.error && conv.turns.length && conv.turns[conv.turns.length - 1].role === 'user') conv.turns.pop(); // replace the failed message
    conv.turns.push({ role: 'user', text }); input.value = ''; fit(); saveConv(lang, conv); ask();
  }
  const fit = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; };

  app.querySelector('#tform').addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  input.addEventListener('input', fit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); send(input.value); } });
  log.addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t, m = conv && conv.turns[+b.dataset.i];
    if (t === 'say') speakText(m.reply);
    else if (t === 'en') { const en = b.closest('.msg').querySelector('.en'); en.classList.toggle('hidden'); }
    else if (t === 'sayfb') speakText(m.feedback.better);
    else if (t === 'savefb') {
      const said = conv.turns[+b.dataset.i - 1];
      const list = get('sentences', []);
      if (!list.some((x) => x.fr === m.feedback.better)) list.push({ fr: m.feedback.better, en: said ? `You said: ${said.text}` : '', story: 'talk', ts: Date.now() });
      set('sentences', list); b.classList.add('on'); toast('Saved to your sentences.');
    } else if (t === 'retry') { conv.error = ''; ask(); }
  });
  app.querySelector('#tnew').addEventListener('click', () => { if (busy) return; tts.stop(); start(); });
  app.querySelector('#tcfg').addEventListener('click', openCfg);

  // ---- microphone (browser speech recognition; Chrome sends the audio to Google to transcribe)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = app.querySelector('#mic');
  if (!SR) micBtn.hidden = true;
  micBtn.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    tts.stop();
    rec = new SR();
    rec.lang = REC_TAG[conf().mic === 'en' ? 'en' : lang];
    rec.interimResults = true; rec.continuous = false;
    let finalText = '';
    micBtn.classList.add('on');
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        if (ev.results[i].isFinal) finalText += ev.results[i][0].transcript; else interim += ev.results[i][0].transcript;
      }
      input.value = (finalText + interim).trim(); fit();
    };
    rec.onerror = (ev) => { if (ev.error === 'not-allowed') toast('Microphone permission was refused.'); else if (ev.error !== 'no-speech' && ev.error !== 'aborted') toast('Speech recognition failed: ' + ev.error); };
    rec.onend = () => { micBtn.classList.remove('on'); rec = null; if (finalText.trim()) send(finalText); };
    try { rec.start(); } catch (e) { micBtn.classList.remove('on'); rec = null; }
  });

  function cfgHtml() {
    const c = conf();
    const seg = (k, opts) => `<div class="seg" data-c="${k}">${opts.map(([v, t]) => `<button class="${c[k] === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>`;
    return `<div class="pos">Talk settings</div>
      <div class="row"><label>Your level</label>${seg('level', LEVELS.map((l) => [l, l]))}</div>
      <div class="row"><label>Topic</label><select id="ctopic" class="sel">${(TOPICS[lang] || TOPICS.fr).map(([v, t]) => `<option value="${v}" ${c.topic === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="row"><label>English</label>${seg('en', [['hide', 'Tap to show'], ['show', 'Always']])}</div>
      <div class="row"><label>Read replies</label>${seg('speak', [['on', 'On'], ['off', 'Off']])}</div>
      <div class="row"><label>Mic listens in</label>${seg('mic', [['target', L], ['en', 'English']])}</div>
      <div class="hint">Level and topic apply when you start a new conversation.</div>
      <div class="actions"><button class="btn primary" data-a="newc">Start new conversation</button><button class="btn" data-a="key">Change API key</button><button class="btn" data-a="close">Done</button></div>`;
  }
  function onCfg(a) {
    if (a === 'close') ctx.closeSheet();
    if (a === 'newc') { ctx.closeSheet(); if (!busy) { tts.stop(); start(); } }
    if (a === 'key') { ctx.closeSheet(); setupView(true); }
  }
  function openCfg() {
    ctx.openSheet(cfgHtml(), { scrim: 'dim', tapClose: false, onClick: onCfg });
    const sh = document.querySelector('.sheet');
    sh.querySelectorAll('[data-c]').forEach((segEl) => segEl.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const c = conf(); c[segEl.dataset.c] = b.dataset.v; saveConf(c);
      segEl.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (segEl.dataset.c === 'en') paint();
    }));
    sh.querySelector('#ctopic').addEventListener('change', (e) => { const c = conf(); c.topic = e.target.value; saveConf(c); });
  }

  paint();
  if (!conv) start();
  return () => { if (rec) { try { rec.abort(); } catch (e) { /* ignore */ } } tts.stop(); };

  // ---- first-run: API key
  function setupView(changing) {
    app.innerHTML = `<div class="view"><h1>Talk</h1>
      <div class="panel"><h3>Practise speaking ${L}</h3>
        <p class="hint">Have a real conversation with an AI tutor. Write or speak in ${L} or English. It answers naturally in ${L}, and for every message you send it shows how to say it better: your mistakes corrected, or your English put into ${L}.</p>
        <p class="hint">This uses Claude through your own Anthropic API key, so you pay Anthropic directly. Each message costs well under one cent. Get a key at <b>console.anthropic.com</b> → API keys. The key stays on this device (it is included in Export progress, so keep backups private).</p>
        <div class="row"><input class="search" id="key" type="password" placeholder="sk-ant-…" autocomplete="off" value="${changing ? esc(get('apikey', '')) : ''}"></div>
        <div class="setting-btns"><button class="btn primary" id="savekey">Save key</button>${changing ? '<button class="btn" id="delkey">Remove key</button>' : ''}</div></div>
      <div class="panel"><h3>How it helps</h3><p class="hint">Speaking and writing are where reading practice turns into real ability. Short daily conversations, with each mistake shown and fixed right away, build the habit of producing ${L} rather than only understanding it. Save corrections you want to remember; they appear under Saved → Sentences.</p></div>
      </div>${tabs('talk')}`;
    app.querySelector('#savekey').addEventListener('click', () => {
      const v = app.querySelector('#key').value.trim();
      if (!/^sk-ant-/.test(v)) { toast('That doesn’t look like an Anthropic API key (it starts with sk-ant-).'); return; }
      set('apikey', v); toast('Key saved.'); viewTalk(ctx);
    });
    const d = app.querySelector('#delkey'); if (d) d.addEventListener('click', () => { set('apikey', ''); toast('Key removed.'); viewTalk(ctx); });
    return () => {};
  }
}
