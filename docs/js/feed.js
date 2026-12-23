// The feed: short swipeable cards, plus interactive text-message stories.
const TYPE = {
  fact: ['Weird but true', '#1f5a5e'], idiom: ['What does it really mean?', '#6a3560'], slang: ['What people actually say', '#2f4a3a'],
  trap: ['Careful with this one', '#8a3d1e'], joke: ['Bad joke', '#94601a'], riddle: ['Riddle', '#3c4488'], twist: ['Two-line story', '#17181c'],
  dilemma: ['Pick a side', '#8a2f4b'], review: ['You looked this up', '#2c4a72'], listen: ['Listen', '#235565'],
};
const CYCLE = [['chat'], ['fact'], ['joke', 'riddle'], ['review'], ['idiom'], ['dilemma'], ['twist'], ['chat'], ['slang', 'trap'], ['story'], ['review'], ['listen']];
const GOAL = 10;
const STEPS = [10 * 60e3, 864e5, 3 * 864e5, 7 * 864e5, 21 * 864e5];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) { /* unsupported */ } };

export function createFeed({ app, $, esc, get, set, tts, tabs, toast, wordSheet, words, today, streak, settings, save, ICON }) {
  let D = null;
  const st = () => { const f = get('feed', {}); f.seen = f.seen || {}; f.days = f.days || {}; f.chat = f.chat || {}; f.likes = f.likes || {}; return f; };
  const load = async () => { if (!D) D = await (await fetch('data/feed.json')).json(); return D; };
  const nb = (s) => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // same length, so offsets hold
  const sound = () => settings().auto === 'on' && tts.supported();
  const say = (text, pitch = 1) => tts.speak(text, { rate: settings().rate, pitch });

  // sentences on screen, looked up by index when a word is tapped
  let sents = [];
  function tok(s) {
    const n = sents.push(s) - 1; let out = '', at = 0; const fr = nb(s.fr);
    s.tk.forEach((t, i) => { out += esc(fr.slice(at, t.s)) + `<span class="fw" data-s="${n}" data-i="${i}">${esc(fr.slice(t.s, t.e))}</span>`; at = t.e; });
    return out + esc(fr.slice(at));
  }
  const line = (s, cls = '') => `<div class="fl ${cls}"><div class="ff">${tok(s)}</div><div class="fe">${esc(s.en)}</div></div>`;
  function tapWord(e) {
    const w = e.target.closest('.fw'); if (!w) return false;
    const s = sents[+w.dataset.s], tk = s.tk[+w.dataset.i];
    document.querySelectorAll('.fw.hl').forEach((x) => x.classList.remove('hl')); w.classList.add('hl');
    wordSheet({ tk, info: D.lemmas[tk.l], surface: s.fr.slice(tk.s, tk.e), sent: s, src: 'feed', onClose: () => w.classList.remove('hl') });
    return true;
  }
  function clock() { // feed time counts towards the streak
    return setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const S = get('stats', { days: {} }); S.days[today()] = (S.days[today()] || 0) + 5; set('stats', S);
    }, 5000);
  }

  // ---------------------------------------------------------------- choosing cards
  function nextChat(skip) {
    const c = st().chat, open = D.chats.filter((s) => (c[s.id] || 0) < s.eps.length && !skip.has(s.id));
    const started = open.filter((s) => c[s.id]);
    const s = started[0] || open[0];
    return s ? { t: 'chat', id: `chat-${s.id}-${(c[s.id] || 0) + 1}`, s, ep: (c[s.id] || 0) + 1 } : null;
  }
  function options(right, pool) {
    const wrong = shuffle(pool.filter((x) => x && x !== right)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 2);
    const o = shuffle([right, ...wrong]); return { o, a: o.indexOf(right) };
  }
  function dealer() {
    const used = new Set(), chats = new Set(); let queue = [], told = false;
    const seen = st().seen, order = {};
    D.cards.forEach((c) => { (order[c.t] = order[c.t] || []).push(c); });
    Object.values(order).forEach((l) => { shuffle(l); l.sort((a, b) => (a.lv < b.lv ? -1 : a.lv > b.lv ? 1 : 0)); });
    const fresh = (t) => (order[t] || []).find((c) => !used.has(c.id) && !seen[c.id]);
    const make = {
      chat: () => { const c = nextChat(chats); if (c) chats.add(c.s.id); return c; },
      review: () => {
        const due = Object.entries(words()).filter(([l, r]) => r.cue && !r.known && (r.due || 0) <= Date.now() && !used.has('w-' + l)).sort((a, b) => a[1].due - b[1].due)[0];
        if (!due) return null;
        const [l, r] = due;
        return { t: 'review', id: 'w-' + l, l, cue: r.cue, ...options(r.cue.g, Object.values(D.lemmas).filter((x) => x.p === r.cue.p).map((x) => x.g)) };
      },
      listen: () => {
        if (!tts.supported() || !tts.status().ok) return null;
        const s = shuffle(D.listen.slice()).find((x) => !used.has('l-' + x.fr) && !seen['l-' + x.fr]);
        return s ? { t: 'listen', id: 'l-' + s.fr, s, ...options(s.en, D.listen.map((x) => x.en)) } : null;
      },
    };
    const get1 = (t) => (make[t] ? make[t]() : fresh(t));
    return function next() {
      for (let tries = 0; tries < 30; tries++) {
        if (!queue.length) {
          queue = CYCLE.slice();
          const fav = Object.entries(st().likes).sort((a, b) => b[1] - a[1])[0];
          if (fav && fav[1] > 1) queue.splice(6, 0, [fav[0]]); // more of what you like
        }
        for (const t of shuffle(queue.shift().slice())) { const c = get1(t); if (c) { used.add(c.id); return c; } }
      }
      if (!told) { told = true; return { t: 'end', id: 'end' }; }
      const old = D.cards.filter((c) => c.t !== 'story').sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0)).filter((c) => !used.has(c.id + '#2'));
      const c = old[Math.floor(Math.random() * Math.min(8, old.length))]; if (!c) return null;
      used.add(c.id + '#2'); return c;
    };
  }

  // ---------------------------------------------------------------- card markup
  const tools = (en = true) => `<div class="ft"><button data-f="say" aria-label="Listen">${ICON.speaker}</button>${en ? '<button data-f="en" class="ten">English</button>' : ''}<button data-f="like" aria-label="More like this">${ICON.heart}</button></div>`;
  const opts = (o) => `<div class="fo">${o.map((x, i) => `<button data-f="opt" data-i="${i}">${esc(x)}</button>`).join('')}</div>`;
  function html(c) {
    if (c.t === 'end') return `<div class="fc" style="--c:#2b2d33"><div class="fb"><div class="fem">🏁</div><div class="ff">C'est tout !</div><div class="fsub">You've seen every new card. Keep swiping for repeats, or finish a story while the words are fresh.</div><a class="fbtn" href="#/library">Open the library</a></div></div>`;
    if (c.t === 'chat') {
      const prev = c.ep > 1 ? c.s.eps[c.ep - 2].m.filter((m) => m.fr && m.w !== 'me').slice(-1)[0] : null;
      return `<div class="fc chatc"><div class="fk">${esc(c.s.genre)} · Episode ${c.ep} of ${c.s.eps.length}</div><div class="fb"><div class="fem">${c.s.em}</div><div class="fh">${esc(c.s.title)}</div>
        <div class="fsub">${prev ? 'Previously…' : esc(c.s.hook)}</div>${prev ? `<div class="fbub">${esc(nb(prev.fr))}</div>` : ''}
        <a class="fbtn" href="#/chat/${c.s.id}/${c.ep}">${c.ep > 1 ? 'Continue' : 'Open the chat'}</a></div></div>`;
    }
    if (c.t === 'story') return `<div class="fc storyc"><div class="fpic" ${c.img ? `style="background-image:url('${esc(c.img)}')"` : ''}></div><div class="fk">Story · ${c.lv} · ${c.min} min</div><div class="fb"><div class="fh">${esc(c.title)}</div>${c.front.map((s) => line(s)).join('')}<a class="fbtn" href="#/read/${c.sid}">Keep reading</a></div>${tools()}</div>`;
    const [label, color] = TYPE[c.t];
    let b = '';
    if (c.t === 'review') b = `<div class="ff">${esc(nb(c.cue.fr)).replace(new RegExp('(^|[^\\p{L}])(' + c.cue.form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\p{L}])', 'iu'), '$1<mark>$2</mark>')}</div>${opts(c.o)}<div class="fn" hidden>${esc(c.cue.en)}</div>`;
    else if (c.t === 'listen') b = `<button class="fplay" data-f="say" aria-label="Play">${ICON.speaker}</button><div class="fsub">What did you hear?</div>${opts(c.o)}<div class="fn" hidden><b>${esc(nb(c.s.fr))}</b></div>`;
    else {
      b = `<div class="fem">${c.em}</div>${c.front.map((s) => line(s)).join('')}`;
      if (c.o) b += opts(c.o);
      if (c.pick) b += `<div class="fo">${c.pick.map((p, i) => `<button data-f="pick" data-i="${i}">${esc(nb(p.q.fr))}<small>${esc(p.q.en)}</small></button>`).join('')}</div><div class="freact"></div>`;
      if (c.back) b += `<button class="fbtn" data-f="flip">${c.t === 'twist' ? 'And then…' : 'Answer'}</button><div class="fback" hidden>${c.back.map((s) => line(s)).join('')}</div>`;
      if (c.t === 'slang' || c.t === 'trap') b += '<button class="fbtn" data-f="flip">What does it mean?</button>';
      if (c.n) b += `<div class="fn" hidden>${esc(c.n)}</div>`;
    }
    return `<div class="fc" style="--c:${color}"><div class="fk">${label}</div><div class="fb">${b}</div>${c.t === 'review' || c.t === 'listen' ? '' : tools(c.t !== 'idiom' && c.t !== 'slang' && c.t !== 'trap')}</div>`;
  }
  const speech = (c) => (c.t === 'review' ? c.cue.fr : c.t === 'listen' ? c.s.fr : c.front ? c.front.map((s) => s.fr).join(' ') + (c.flipped && c.back ? ' ' + c.back.map((s) => s.fr).join(' ') : '') : '');

  // ---------------------------------------------------------------- feed screen
  function view() {
    let alive = true, io = null; sents = [];
    app.innerHTML = `<div class="feed" id="feed"></div><div class="fbar"><span id="fgoal"></span><button id="fsnd"></button></div>${tabs('feed')}`;
    const timer = clock();
    load().then(() => { if (alive) start(); }).catch(() => { if (alive) app.innerHTML = `<div class="view"><p class="empty">Couldn’t load the feed. Check your connection and reload.</p></div>${tabs('feed')}`; });
    function bar() {
      const n = st().days[today()] || 0, k = streak(get('stats', { days: {} }).days);
      $('#fgoal').textContent = (n >= GOAL ? `${n} today ✓` : `${n} / ${GOAL} today`) + (k > 1 ? ` · ${k} days` : '');
      $('#fsnd').textContent = settings().auto === 'on' ? 'Sound on' : 'Sound off';
    }
    function start() {
      const box = $('#feed'), next = dealer(), cards = [];
      const add = (n) => { for (let i = 0; i < n; i++) { const c = next(); if (!c) return; const d = document.createElement('section'); d.className = 'fs'; d.dataset.n = cards.push({ ...c }) - 1; d.innerHTML = html(c); box.append(d); io.observe(d); } };
      io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        const n = +e.target.dataset.n, c = cards[n];
        if (n >= cards.length - 4) add(5);
        if (!c.hit) {
          c.hit = true; const f = st();
          if (c.t !== 'chat' && c.t !== 'review' && c.t !== 'end') f.seen[c.id] = Date.now();
          f.days[today()] = (f.days[today()] || 0) + 1; set('feed', f); bar();
          if (f.days[today()] === GOAL) { buzz(30); toast(`${GOAL} cards today. That counts.`); }
        }
        tts.stop(); if (sound() && speech(c)) say(speech(c));
      }), { root: box, threshold: 0.6 });
      add(6); bar();
      $('#fsnd').addEventListener('click', () => { settings().auto = settings().auto === 'on' ? 'off' : 'on'; save(); bar(); if (settings().auto === 'off') tts.stop(); else if (!tts.status().ok) toast(tts.status().text); });
      box.addEventListener('click', (e) => {
        if (tapWord(e)) return;
        const b = e.target.closest('[data-f]'); if (!b) return;
        const sec = b.closest('.fs'), c = cards[+sec.dataset.n], q = (s) => sec.querySelector(s), a = b.dataset.f;
        const reveal = () => { const n = q('.fn'); if (n) n.hidden = false; };
        if (a === 'say') { if (!say(speech(c)) || !tts.status().ok) toast(tts.status().text); }
        if (a === 'en') sec.classList.toggle('en');
        if (a === 'like') { const f = st(); const on = b.classList.toggle('on'); f.likes[c.t] = Math.max(0, (f.likes[c.t] || 0) + (on ? 1 : -1)); set('feed', f); buzz(12); if (on) toast('More like this.'); }
        if (a === 'flip') { c.flipped = true; b.remove(); const k = q('.fback'); if (k) { k.hidden = false; if (sound()) say(c.back.map((s) => s.fr).join(' ')); } if (c.t === 'slang' || c.t === 'trap') sec.classList.add('en'); reveal(); }
        if (a === 'pick' && !c.done) {
          c.done = true; b.classList.add('chosen'); buzz(12); const p = c.pick[+b.dataset.i];
          q('.freact').innerHTML = line(p.r); if (sound()) say(p.r.fr);
        }
        if (a === 'opt' && !c.done) {
          c.done = true; const i = +b.dataset.i, ok = i === c.a;
          sec.querySelectorAll('[data-f=opt]').forEach((x, k) => x.classList.add(k === c.a ? 'right' : k === i ? 'wrong' : 'dim'));
          buzz(ok ? 15 : [20, 60, 20]); reveal();
          if (c.t === 'review') {
            const W = words(), r = W[c.l]; if (r) { r.box = ok ? (r.box || 0) + 1 : 0; r.due = Date.now() + STEPS[Math.min(r.box, STEPS.length - 1)]; if (r.box >= STEPS.length) r.known = true; set('words', W); }
          }
        }
      });
    }
    return () => { alive = false; clearInterval(timer); if (io) io.disconnect(); tts.stop(); };
  }

  // ---------------------------------------------------------------- text-message story
  function chat(id, n) {
    let alive = true, wait = null; sents = [];
    const timer = clock();
    app.innerHTML = '<div class="chat"></div>';
    load().then(() => { if (alive) start(); }).catch(() => { location.hash = '#/'; });
    function start() {
      const s = D.chats.find((x) => x.id === id), ep = s && s.eps[n - 1];
      if (!ep) { location.hash = '#/'; return; }
      const names = Object.keys(s.who), solo = names.length === 1 || id === 'inconnu';
      app.firstChild.innerHTML = `<header><a href="#/" aria-label="Back">${ICON.back}</a><div><b>${s.em} ${esc(s.title)}</b><small>Episode ${n} · ${esc(ep.title)}</small></div><button id="csnd">${settings().auto === 'on' ? 'Sound on' : 'Sound off'}</button></header>
        <div class="cb" id="cb"><div class="chint">Tap a word for its meaning. Tap a bubble for the English.</div></div><footer id="cf"></footer>`;
      const body = $('#cb'), foot = $('#cf'); let i = 0, busy = false;
      const push = (m) => {
        const d = document.createElement('div'); const me = m.w === 'me';
        d.className = 'cm ' + (m.w === '*' ? 'nar' : me ? 'me' : 'them');
        d.innerHTML = `${!me && m.w !== '*' && !solo ? `<small class="cn c${names.indexOf(m.w)}">${esc(s.who[m.w])}</small>` : m.w === 'H' ? `<small class="cn c1">${esc(s.who.H)}</small>` : ''}<div class="ff">${tok(m)}</div><div class="fe">${esc(m.en)}</div>`;
        body.append(d); body.scrollTop = body.scrollHeight;
        if (sound()) say(m.fr, me || m.w === '*' ? 1 : [0.75, 1.25, 1.45, 0.9][names.indexOf(m.w)] || 1);
      };
      const typed = (m, then) => {
        if (m.w === 'me' || m.w === '*') { push(m); return then(); }
        busy = true; foot.innerHTML = ''; const d = document.createElement('div'); d.className = 'cm them typing'; d.innerHTML = '<i></i><i></i><i></i>';
        body.append(d); body.scrollTop = body.scrollHeight;
        wait = setTimeout(() => { d.remove(); busy = false; push(m); buzz(8); then(); }, 450 + Math.min(700, m.fr.length * 12));
      };
      const ready = () => {
        const m = ep.m[i];
        if (!m) return finish();
        if (!m.pick) { foot.innerHTML = '<button class="cnext" data-c="next">Tap to continue</button>'; return; }
        foot.innerHTML = `<div class="creply"><span>Your reply</span><button data-c="en">English</button></div>${m.pick.map((p, k) => `<button class="copt" data-c="pick" data-k="${k}">${esc(nb(p.q.fr))}<small>${esc(p.q.en)}</small></button>`).join('')}`;
        body.scrollTop = body.scrollHeight;
      };
      const step = () => { if (busy || !ep.m[i] || ep.m[i].pick) return; typed(ep.m[i++], ready); };
      const finish = () => {
        const f = st(); f.chat[id] = Math.max(f.chat[id] || 0, n); set('feed', f); buzz(25);
        const more = s.eps[n];
        foot.innerHTML = `<div class="cend">${more ? `Next: ${esc(more.title)}` : 'Fin. You just read a whole story in French.'}</div>${more ? `<a class="cnext" href="#/chat/${id}/${n + 1}">Next episode</a>` : ''}<a class="cback" href="#/">Back to the feed</a>`;
        body.scrollTop = body.scrollHeight;
      };
      app.firstChild.addEventListener('click', (e) => {
        if (tapWord(e)) return;
        if (e.target.closest('#csnd')) { settings().auto = settings().auto === 'on' ? 'off' : 'on'; save(); $('#csnd').textContent = settings().auto === 'on' ? 'Sound on' : 'Sound off'; if (settings().auto === 'off') tts.stop(); else if (!tts.status().ok) toast(tts.status().text); return; }
        const b = e.target.closest('[data-c]');
        if (b && b.dataset.c === 'en') { foot.classList.toggle('en'); return; }
        if (b && b.dataset.c === 'pick') { if (busy) return; const p = ep.m[i++].pick[+b.dataset.k]; push({ w: 'me', ...p.q }); foot.innerHTML = ''; typed(p.r, ready); return; }
        const m = e.target.closest('.cm'); if (m && !m.classList.contains('typing')) { m.classList.toggle('en'); return; }
        if ((b && b.dataset.c === 'next') || e.target === body) step();
      });
      step();
    }
    return () => { alive = false; clearTimeout(wait); clearInterval(timer); tts.stop(); };
  }
  return { view, chat };
}
