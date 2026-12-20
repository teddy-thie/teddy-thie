/* Sikiza · Day 14 Lab concept on tedthie.cc
   Plays the scripted calls in calls.js on two screens at once: the front desk console and the
   caller's phone. Nothing is listened to; the browser's own voices read the lines aloud when Sound is on. */
(function () {
  "use strict";
  var D = window.SIKIZA;
  if (!D) return;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var MARK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38.74 13.68A18 18 0 1 0 38.74 34.32" fill="none" stroke="currentColor" stroke-width="5"/><rect x="15" y="19" width="4" height="10" rx="2" fill="currentColor"/><rect x="21.5" y="15" width="4" height="18" rx="2" fill="currentColor"/><rect x="28" y="18" width="4" height="12" rx="2" fill="currentColor"/></svg>';
  var PLAY = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>';
  var I = {
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    keypad: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="18" cy="5" r="1.6"/><circle cx="6" cy="11" r="1.6"/><circle cx="12" cy="11" r="1.6"/><circle cx="18" cy="11" r="1.6"/><circle cx="6" cy="17" r="1.6"/><circle cx="12" cy="17" r="1.6"/><circle cx="18" cy="17" r="1.6"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    end: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.2 13.6c4.9-4.4 12.7-4.4 17.6 0 .5.5.6 1.3.1 1.8l-1.6 1.7c-.4.4-1.1.5-1.6.2l-2.2-1.4c-.4-.3-.6-.8-.5-1.3l.3-1.4a12 12 0 0 0-6.6 0l.3 1.4c.1.5-.1 1-.5 1.3l-2.2 1.4c-.5.3-1.2.2-1.6-.2l-1.6-1.7c-.5-.5-.4-1.3.1-1.8z"/></svg>'
  };
  var FIELDS = [["visit", "Visit"], ["name", "Name"], ["date", "Day"], ["time", "Time"], ["phone", "SMS goes to"]];
  var KIND = {
    booked: ["Booked", "booked"], moved: ["Moved", "moved"], link: ["Link sent", "link"],
    handoff: ["Put through", "handoff"], urgent: ["Urgent · nurse", "urgent"], takeover: ["Taken over", "takeover"]
  };
  var LANG = { en: "EN", sw: "SW", mix: "SW + EN" };

  /* ---------- State ---------- */
  var S = null;               // the call being played
  var speed = 1;
  var sound = !!window.speechSynthesis;
  var played = [];            // calls played in this visit, for the numbers at the top
  var playedIds = {};
  var deskMinutes = 10 * 60 + 42;
  var STOP = { stop: true };

  function conf(c) { return c >= 0.85 ? "sure" : (c >= 0.6 ? "check" : "unsure"); }
  var CONF_LABEL = { sure: "Sure", check: "Check", unsure: "Unsure" };
  function fmt(t) { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function clockOf(mins) { return Math.floor(mins / 60) + ":" + ("0" + (mins % 60)).slice(-2); }

  /* ---------- Voices ---------- */
  var voices = { a: null, c: null, s: null };
  /* Joke voices and male voices are left out: the callers, Grace and Esther are all women. */
  var SKIP = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandpa|Grandma|Rocko|Eddy|Reed|Daniel|Rishi|Aaron|Arthur|Gordon|Oliver|Thomas|Guy|Ryan|David|Mark|George|Male/i;
  function pickVoices() {
    if (!window.speechSynthesis) return;
    var list = window.speechSynthesis.getVoices() || [];
    if (!list.length) return;
    var pool = list.filter(function (v) { return /^(en|sw)/i.test(v.lang) && !SKIP.test(v.name); });
    if (!pool.length) pool = list.filter(function (v) { return /^en/i.test(v.lang); });
    function find(tests, not) {
      for (var i = 0; i < tests.length; i++) {
        for (var j = 0; j < pool.length; j++) if (not.indexOf(pool[j]) < 0 && tests[i](pool[j])) return pool[j];
      }
      return null;
    }
    function lang(re) { return function (v) { return re.test(v.lang); }; }
    function name(re) { return function (v) { return re.test(v.name); }; }
    voices.a = find([lang(/^(en-KE|sw)/i), name(/Tessa/), name(/Libby|Sonia|Serena|Google UK English Female/), lang(/en-GB/), name(/Samantha/), function () { return true; }], []);
    voices.c = find([name(/Samantha|Karen|Shelley|Sandy|Flo|Zira|Aria|Jenny|Google US English/), lang(/en-(US|AU|IE|ZA|IN)/), function () { return true; }], [voices.a]) || voices.a;
    voices.s = find([name(/Moira|Karen|Kate|Serena|Shelley|Google UK English Female/), function () { return true; }], [voices.a, voices.c]) || voices.c;
  }
  if (window.speechSynthesis) {
    pickVoices();
    if ("onvoiceschanged" in window.speechSynthesis) window.speechSynthesis.onvoiceschanged = pickVoices;
  }

  /* ---------- Waiting, with pause, skip and stop ---------- */
  function guard(tok) { if (!S || tok !== S.token) throw STOP; }
  function wait(sec, tok) {
    return new Promise(function (res, rej) {
      if (!S || tok !== S.token) return rej(STOP);
      if (S.skip) { S.t += sec; return res(); }
      var left = sec;
      var last = performance.now();
      (function tick() {
        if (!S || tok !== S.token) return rej(STOP);
        var now = performance.now();
        var dt = (now - last) / 1000; last = now;
        if (!S.paused) { var step = Math.min(left, dt * speed); left -= step; S.t += step; }
        if (left <= 0.0001 || S.skip) { if (S.skip && left > 0) S.t += left; return res(); }
        setTimeout(tick, 40);
      })();
    });
  }
  function lineSeconds(text) { return Math.max(1.1, text.length / 14); }

  function speak(text, who, tok) {
    var syn = window.speechSynthesis;
    var est = lineSeconds(text);
    if (!sound || !syn || S.skip || !text.trim() || !(syn.getVoices() || []).length) return wait(est, tok);
    return new Promise(function (res, rej) {
      var u = new SpeechSynthesisUtterance(text);
      var v = voices[who] || voices.a;
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = (speed > 1 ? 1.45 : 1.02) * (who === "c" ? 1.04 : 1);
      u.pitch = who === "c" ? 1.05 : 1;
      var done = false, last = performance.now();
      var spoken = 0, limit = est * 2.2 + 3;
      function finish(ok) {
        if (done) return; done = true;
        if (!ok) return rej(STOP);
        /* A voice that fails or stops early falls back to the line's normal timing. */
        if (spoken < est * 0.3 && !S.skip) return wait(est - spoken, tok).then(res, rej);
        res();
      }
      u.onend = function () { finish(true); };
      u.onerror = function () { finish(true); };
      (function tick() {
        if (done) return;
        if (!S || tok !== S.token) { syn.cancel(); return finish(false); }
        if (S.skip) { syn.cancel(); return finish(true); }
        var now = performance.now(), dt = (now - last) / 1000; last = now;
        if (!S.paused) { S.t += dt * (speed > 1 ? 1.4 : 1); spoken += dt; }
        if (spoken > limit) { syn.cancel(); return finish(true); }
        setTimeout(tick, 60);
      })();
      syn.speak(u);
    });
  }

  /* ---------- Parsing a caller's line ---------- */
  var MARK_RE = /\{\{(.+?)\|([\d.]+)\|(.+?)\}\}/g;
  function parseLine(str) {
    var marks = [];
    var html = esc(str).replace(/\{\{(.+?)\|([\d.]+)\|(.+?)\}\}/g, function (_, w, c, n) {
      var cl = conf(+c);
      marks.push({ w: w, c: +c, n: n });
      return '<span class="mark mark--' + cl + '" title="' + Math.round(c * 100) + '% · ' + n + '">' + w + '</span>';
    });
    var plain = str.replace(MARK_RE, "$1");
    return { html: html, plain: plain, marks: marks };
  }

  /* ---------- Top of the console ---------- */
  function allCalls() {
    var list = D.EARLIER.map(function (e) { return { time: e[0], who: e[1], kind: e[2], dur: e[3], fix: e[4], rb: e[2] === "booked" || e[2] === "moved" }; });
    return list.concat(played);
  }
  function renderToday(bump) {
    var list = allCalls(), n = list.length;
    var handled = list.filter(function (c) { return c.kind === "booked" || c.kind === "moved"; }).length;
    var handed = list.filter(function (c) { return c.kind === "handoff" || c.kind === "urgent" || c.kind === "takeover"; }).length;
    var rb = list.filter(function (c) { return c.rb; });
    var fixed = rb.filter(function (c) { return c.fix > 0; }).length;
    var avg = list.reduce(function (a, c) { return a + c.dur; }, 0) / n;
    var cells = [
      ["Calls today", String(n)],
      ["Sikiza alone", Math.round(handled / n * 100) + "%"],
      ["Put through", Math.round(handed / n * 100) + "%"],
      ["Read-back fixed", Math.round(fixed / Math.max(1, rb.length) * 100) + "%"],
      ["Average call", fmt(avg)]
    ];
    $("today").innerHTML = cells.map(function (c) { return '<div' + (bump ? ' class="bump"' : '') + '><dt>' + c[0] + '</dt><dd>' + c[1] + '</dd></div>'; }).join("");
    $("desk-clock").textContent = clockOf(deskMinutes);
  }
  function renderEarlier(newOne) {
    var list = allCalls().slice().reverse();
    $("earlier").innerHTML = list.map(function (c, i) {
      var k = KIND[c.kind];
      return '<li' + (newOne && i === 0 ? ' class="new"' : '') + '><span class="t">' + esc(c.time) + '</span><span class="n">' + esc(c.who) + '</span><span class="chip chip--' + k[1] + '">' + k[0] + '</span></li>';
    }).join("");
  }

  /* ---------- Lines ---------- */
  function renderLines() {
    var l1 = $("line1"), l2 = $("line2");
    if (!S || (S.ended && !S.handed)) {
      l1.className = "line line--idle";
      l1.innerHTML = '<div class="line__top"><span class="line__n">Line 1</span></div><p class="line__who">Free</p><p class="line__state"><span class="dot"></span>Answered by Sikiza</p>';
    } else {
      var who = S.call.caller.name || "•••• " + S.call.caller.phone;
      var staff = !!S.handed;
      l1.className = "line line--live" + (staff ? " line--with-staff" : "");
      l1.innerHTML = '<div class="line__top"><span class="line__n">Line 1</span><span class="line__time" data-clock>' + fmt(S.t) + '</span></div>' +
        '<p class="line__who">' + esc(who) + '</p><p class="line__state"><span class="dot"></span>' + esc(S.status || "Ringing") + '</p>';
    }
    if (S && S.line2) {
      l2.className = "line line--other";
      l2.innerHTML = '<div class="line__top"><span class="line__n">Line 2</span><span class="line__time">Sikiza</span></div><p class="line__who">•••• 7140</p><p class="line__state"><span class="dot"></span>' + esc(S.line2.replace(/^Line 2 · /, "")) + '</p>';
    } else {
      l2.className = "line line--idle";
      l2.innerHTML = '<div class="line__top"><span class="line__n">Line 2</span></div><p class="line__who">Free</p><p class="line__state"><span class="dot"></span>Answered by Sikiza</p>';
    }
  }
  function setStatus(s) { if (!S) return; S.status = s; renderLines(); }

  /* ---------- What Sikiza understood ---------- */
  var lastFieldHtml = {};
  function renderFields(flash) {
    var f = S ? S.fields : {};
    $("fields").innerHTML = FIELDS.map(function (d) {
      var k = d[0], v = f[k];
      var chip = "", meter = "", why = "", was = "";
      if (v) {
        var cl = conf(v.c);
        if (v.st === "confirmed") chip = '<span class="chip chip--sure">Confirmed ✓</span>';
        else if (v.st === "checking") chip = '<span class="chip chip--check">Reading back</span>';
        else if (v.st === "corrected") chip = '<span class="chip chip--check">Corrected by caller</span>';
        else if (v.st === "known") chip = '<span class="chip chip--sure">' + (k === "phone" ? "Caller ID" : "On file") + '</span>';
        else chip = '<span class="chip chip--' + cl + '">' + CONF_LABEL[cl] + '</span>';
        meter = '<div class="meter meter--' + cl + '"><div class="meter__bar"><div class="meter__fill" style="width:' + Math.round(v.c * 100) + '%"></div></div><span class="meter__pc">' + Math.round(v.c * 100) + '%</span></div>';
        if (v.was) was = '<p class="field__v was">' + esc(v.was) + '</p>';
        if (v.why && v.c < 0.85 && v.st !== "confirmed") why = '<p class="field__why">' + esc(v.why) + '</p>';
      }
      var html = '<div class="field__top"><span class="field__k">' + d[1] + '</span>' + chip + '</div>' + was +
        '<p class="field__v' + (v ? "" : " empty") + '">' + (v ? esc(v.v) : emptyLabel()) + '</p>' + meter + why;
      var changed = flash && lastFieldHtml[k] !== html;
      lastFieldHtml[k] = html;
      return '<div class="field' + (changed ? " flash" : "") + '" data-field="' + k + '">' + html + '</div>';
    }).join("");
  }
  function emptyLabel() {
    if (!S) return "Listening for it";
    if (S.urgent) return "Not asked: the nurse came first";
    if (S.takeover) return "Not asked yet";
    if (S.handed) return "Not needed for this call";
    return S.ended ? "Not given" : "Listening for it";
  }
  function renderSlots() {
    var el = $("slots");
    if (!S || !S.slots) { el.hidden = true; return; }
    el.hidden = false;
    var held = null;
    var row = S.slots.times.map(function (t) {
      var st = S.slots.state[t] || "free";
      if (st === "held") held = t;
      return '<span class="slot slot--' + st + '">' + t + (st === "booked" ? " ✓" : "") + '</span>';
    }).join("");
    var note = S.slots.last ? "The last free time this day." : "Free times Sikiza can offer.";
    if (held) note = held + " is held for this caller for 2 minutes, so no other line can take it.";
    if (S.slots.done) note = "Booked. " + (S.slots.last ? "The day is now full; line 2 is on the waiting list." : "The time is now taken.");
    el.innerHTML = '<p class="lbl">Times</p><p class="slots__day">' + esc(S.slots.day) + '</p><div class="slots__row">' + row + '</div><p class="slots__note">' + esc(note) + '</p>';
  }
  function renderTake() {
    var b = $("btn-take");
    var live = S && !S.ended && !S.handed;
    b.disabled = !live;
    b.classList.toggle("is-urgent", !!(S && S.urgent && live));
    b.classList.toggle("done", !!(S && S.handed));
    var sub = $("take-sub"), lab = b.querySelector(".take__label");
    if (S && S.handed) { lab.textContent = "With " + S.handed.split(" · ")[0]; sub.textContent = S.handed.split(" · ")[1] || "On the line"; }
    else if (S && S.urgent && live) { lab.textContent = "Take over now"; sub.textContent = "Or let Sikiza put the caller through to the nurse"; }
    else if (live) { lab.textContent = "Take over the call"; sub.textContent = "Sikiza goes quiet and you're on the line, with everything it heard"; }
    else { lab.textContent = "Take over the call"; sub.textContent = S && S.ended ? "The call has ended" : "Play a call to try it"; }
  }

  /* ---------- Map and phrasebook ---------- */
  function renderMap() {
    var v = S ? S.visited : {}, now = S && !S.ended ? S.node : null;
    var main = D.MAP.main.map(function (n, i) {
      var cl = "node" + (v[n.id] ? " visited" : "") + (now === n.id ? " now" : "");
      return '<div class="' + cl + '"><span class="node__n">0' + (i + 1) + '</span><p class="node__t">' + esc(n.title) + '</p><p class="node__x">' + esc(n.text) + '</p></div>';
    }).join("");
    var reps = D.MAP.repairs.map(function (r) {
      var cl = "rep" + (v[r.id] ? " visited" : "") + (now === r.id ? " now" : "");
      return '<div class="' + cl + '"><span class="rep__after">' + esc(r.after) + '</span><span class="rep__k">When</span><span class="rep__v">' + esc(r.when) + '</span><span class="rep__k">Then</span><span class="rep__v">' + esc(r.then) + '</span></div>';
    }).join("");
    $("pane-map").innerHTML = '<p class="map__intro">Every call follows the six steps along the top. The rules below are the repairs Sikiza can make from any step. While a call plays, the step it\'s on is dark and the ones it has passed are ticked.</p><div class="map__main">' + main + '</div><p class="lbl" style="margin-bottom:8px">Repairs</p><div class="map__repairs">' + reps + '</div>';
  }
  function renderPhrases() {
    var rows = D.PHRASES.map(function (p) {
      var cl = p[3] === "handover" ? "unsure" : p[3];
      var lab = p[3] === "handover" ? "Put through" : CONF_LABEL[p[3]];
      return '<tr><td>' + esc(p[0]) + '<small>' + esc(p[1]) + '</small></td><td>' + esc(p[2]) + '</td><td><span class="chip chip--' + cl + '">' + lab + '</span></td><td>' + esc(p[4]) + '</td></tr>';
    }).join("");
    $("pane-phrases").innerHTML = '<p class="phr__intro">Ten ways callers ask, in the mix of Swahili and English the clinic hears every day, and what Sikiza does with each. “Check” means it says the detail back before going on.</p><table class="phr"><thead><tr><th>The caller says</th><th>Sikiza reads it as</th><th>How sure</th><th>Then</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---------- The start screen ---------- */
  function renderPick() {
    var groups = ["Book", "Repair", "Hand over"];
    var html = '<div class="pick__head"><h2 class="pick__title">Pick a call to <em>listen in on.</em></h2><p class="pick__note">Each call plays on the front desk console and on the caller\'s phone at once. Take over at any moment.</p></div>';
    groups.forEach(function (g) {
      html += '<p class="lbl pick__group">' + g + '</p><div class="pick__grid">' + D.CALLS.filter(function (c) { return c.group === g; }).map(function (c) {
        return '<button type="button" class="card-call' + (playedIds[c.id] ? " played" : "") + '" data-play="' + c.id + '"><p class="card-call__t">' + esc(c.title) + '</p><p class="card-call__b">' + esc(c.blurb) + '</p><span class="card-call__go">' + PLAY + 'Play</span></button>';
      }).join("") + '</div>';
    });
    $("pane-call").innerHTML = html;
  }

  /* ---------- Phone ---------- */
  function phoneIdle() {
    $("screen").innerHTML = '<div class="scr scr--idle"><p class="scr__time">' + clockOf(deskMinutes) + '</p><p class="scr__date">' + esc(D.TODAY.label) + '</p><p class="scr__hint">Pick a call on the front desk to hear it from the caller\'s side.</p></div>';
  }
  function phoneCall() {
    var name = S.handed ? S.handed.split(" · ")[0] : "Upendo Health Centre";
    var sub = S.handed ? (S.handed.split(" · ")[1] || "") + " · Upendo Health Centre" : "Booking line · answered by Sikiza";
    $("screen").innerHTML = '<div class="scr scr--call"><p class="call__sub">Booking line</p><p class="call__name" id="ph-name">' + esc(name) + '</p><p class="call__sub" id="ph-sub">' + esc(sub) + '</p><p class="call__time" data-clock>' + fmt(S.t) + '</p>' +
      '<div class="orb" id="orb"><div class="orb__ring"></div><div class="orb__core"></div></div>' +
      '<div class="cap" id="cap" aria-hidden="true"></div>' +
      '<div class="keys"><span class="key"><i>' + I.mute + '</i>Mute</span><span class="key"><i>' + I.keypad + '</i>Keypad</span><span class="key"><i>' + I.speaker + '</i>Speaker</span><span class="key key--end"><i>' + I.end + '</i>End</span></div></div>';
  }
  function phoneSays(who, text) {
    var orb = $("orb"), cap = $("cap");
    if (!orb) return;
    orb.className = "orb" + (who === "a" ? " is-agent" : who === "c" ? " is-caller" : who === "s" ? " is-staff" : " is-silent");
    if (cap) {
      var lab = who === "a" ? "Sikiza" : who === "c" ? "You" : who === "s" ? (S.handed ? S.handed.split(" · ")[0] : "Grace") : "";
      cap.innerHTML = lab ? '<small>' + esc(lab) + '</small><p>' + esc(text) + '</p>' : '<small>Silence</small><p>…</p>';
    }
  }
  function phoneEnd() {
    if (S.handed) {
      var name = $("ph-name"), sub = $("ph-sub");
      if (name) name.textContent = S.handed.split(" · ")[0];
      if (sub) sub.textContent = "Call carries on · Upendo Health Centre";
      phoneSays("", "");
      var cap = $("cap"); if (cap) cap.innerHTML = '<small>On the line</small><p>The call carries on with ' + esc(S.handed.split(" · ")[0]) + '. Sikiza has left the call.</p>';
      var orb = $("orb"); if (orb) orb.className = "orb is-staff";
      return;
    }
    var tok = S.token;
    $("screen").innerHTML = '<div class="scr scr--ended"><p class="call__sub">Call ended</p><p class="call__name">Upendo Health Centre</p><p class="call__time">' + fmt(S.t) + '</p></div>';
    if (S.sms) {
      var text = S.sms;
      setTimeout(function () {
        if (!S || S.token !== tok) return;
        $("screen").innerHTML = '<div class="scr scr--sms"><div class="sms__bar"><span class="sms__av">' + MARK + '</span><span class="sms__from">UPENDO-HC</span></div><div class="sms__list"><span class="sms__when">Today ' + clockOf(deskMinutes) + '</span><div class="sms__msg">' + esc(text) + '</div></div></div>';
        pingPhone();
      }, 1400);
    }
  }

  /* ---------- Transcript rows ---------- */
  function tx() { return $("tx"); }
  function scrollDown() {
    var p = $("pane-call");
    if (p.scrollHeight > p.clientHeight + 4) { p.scrollTop = p.scrollHeight; return; }
    /* On a phone the page itself scrolls: follow the call only if the reader is already at the bottom. */
    var st = $("stage");
    if (st.scrollHeight - st.scrollTop - st.clientHeight < 320) st.scrollTop = st.scrollHeight;
  }
  function addRow(html) {
    var t = tx(); if (!t) return null;
    var wrap = document.createElement("div");
    wrap.innerHTML = html;
    var el = wrap.firstChild;
    t.appendChild(el);
    scrollDown();
    return el;
  }
  function whoLabel(who, turn) {
    if (who === "a") return "Sikiza";
    if (who === "s") return turn.who || "Grace";
    return S.call.caller.name ? S.call.caller.name.split(" ")[0] : "Caller";
  }
  function sysRow(text, kind) { addRow('<div class="sysrow' + (kind ? " sysrow--" + kind : "") + '">' + esc(text) + '</div>'); $("sr-live").textContent = text; }

  /* Reveals Sikiza's or staff lines word by word while they're spoken. */
  function revealer(bubble, text) {
    var words = text.split(" "), shown = 0, timer = null, start = performance.now(), dur = lineSeconds(text) * 1000;
    function draw(n) { bubble.innerHTML = esc(words.slice(0, n).join(" ")) + (n < words.length ? '<span class="caret"></span>' : ""); }
    draw(0);
    (function tick() {
      if (!S) return;
      var p = Math.min(1, (performance.now() - start) * speed / dur);
      if (S.paused) { start += 60; }
      var n = Math.max(1, Math.round(p * words.length));
      if (n !== shown) { shown = n; draw(n); }
      if (p < 1) timer = setTimeout(tick, 60);
    })();
    return function stop() { clearTimeout(timer); };
  }

  /* ---------- Playing one turn ---------- */
  function applyEffects(turn, marks) {
    var flash = false;
    if (turn.set) {
      Object.keys(turn.set).forEach(function (k) {
        var x = turn.set[k], old = S.fields[k];
        var why = null;
        if (marks && marks.length) { var low = marks.slice().sort(function (a, b) { return a.c - b.c; })[0]; if (low.c < 0.85) why = low.n; }
        S.fields[k] = { v: x[0], c: x[1], st: x[2], why: why, was: x[2] === "corrected" && old ? old.v : null };
      });
      flash = true;
    }
    if (turn.correction) S.corrections++;
    if (turn.confirm) {
      turn.confirm.forEach(function (k) { if (S.fields[k]) { S.fields[k].st = "confirmed"; S.fields[k].c = Math.max(S.fields[k].c, 0.99); S.fields[k].was = null; } });
      flash = true;
    }
    if (turn.slot && S.slots) {
      S.slots.state[turn.slot.t] = turn.slot.state;
      if (turn.slot.state === "booked") S.slots.done = true;
      renderSlots();
    }
    if (turn.line2) { S.line2 = turn.line2; renderLines(); }
    if (turn.urgent) { S.urgent = turn.urgent; showUrgent(); renderTake(); }
    if (flash) renderFields(true);
  }

  async function playTurn(turn, tok) {
    if (turn.node) { S.node = turn.node; S.visited[turn.node] = true; renderMap(); }
    if (turn.checking) {
      S.readback = true;
      turn.checking.forEach(function (k) { if (S.fields[k] && S.fields[k].st !== "confirmed") S.fields[k].st = "checking"; });
      renderFields(true);
    }
    var who = turn.a ? "a" : turn.c ? "c" : turn.s ? "s" : null;
    if (who) {
      var raw = turn.a || turn.c || turn.s;
      var parsed = parseLine(raw);
      var spokenText = turn.spoken || parsed.plain.replace(/\[unclear\]/g, "mm");
      if (turn.l) S.langs[turn.l] = true;
      setStatus(who === "a" ? (turn.node === "readback" ? "Reading back" : "Sikiza speaking") : who === "c" ? "Caller speaking" : "With " + (turn.who || "Grace"));
      var row = addRow('<div class="turn turn--' + who + '"><div class="turn__who">' + esc(whoLabel(who, turn)) + '<small>' + fmt(S.t) + '</small></div><div class="turn__body"><div class="bubble"></div><div class="turn__meta"></div></div></div>');
      var bubble = row.querySelector(".bubble"), meta = row.querySelector(".turn__meta");
      if (who === "c") {
        bubble.innerHTML = '<span class="t-muted">Listening</span><span class="caret"></span>';
        phoneSays("c", spokenText);
        await speak(spokenText, "c", tok);
        guard(tok);
        bubble.innerHTML = parsed.html;
        var metaHtml = '<span class="chip chip--lang">' + (LANG[turn.l] || "") + '</span>';
        if (turn.correction) metaHtml += '<span class="chip chip--check">Caller corrected Sikiza</span>';
        meta.innerHTML = metaHtml;
        parsed.marks.forEach(function (m) {
          var n = document.createElement("div");
          n.className = "note";
          n.innerHTML = '<b>' + esc(m.w) + '</b><span>' + Math.round(m.c * 100) + '% · ' + esc(m.n) + '</span>';
          row.querySelector(".turn__body").appendChild(n);
        });
      } else {
        var full = parsed.plain, said = full, rest = "";
        if (turn.cut) {
          var at = full.lastIndexOf(" ", turn.cut);
          said = full.slice(0, at); rest = full.slice(at);
        }
        phoneSays(who, said + (rest ? " —" : ""));
        var stopReveal = revealer(bubble, said);
        await speak(said, who, tok);
        stopReveal();
        guard(tok);
        bubble.innerHTML = esc(said) + (rest ? ' —<span class="cut">' + esc(rest) + '</span>' : "");
        var m2 = rest ? '<span class="chip chip--check">Stopped: the caller spoke</span>' : "";
        meta.innerHTML = m2;
      }
      scrollDown();
      applyEffects(turn, parsed.marks);
    } else if (turn.silence) {
      setStatus("Silence");
      phoneSays("", "");
      var row2 = addRow('<div class="sysrow sysrow--silence">No speech · <span data-sil>0</span>s</div>');
      var start = S.t;
      var iv = setInterval(function () { var el = row2 && row2.querySelector("[data-sil]"); if (el && S) el.textContent = Math.min(turn.silence, Math.floor(S.t - start)); }, 120);
      try { await wait(turn.silence, tok); } finally { clearInterval(iv); }
      var el2 = row2 && row2.querySelector("[data-sil]"); if (el2) el2.textContent = turn.silence;
    } else if (turn.sys) {
      sysRow(turn.sys, turn.handoff ? "staff" : "");
    }
    if (turn.handoff) {
      S.handed = turn.handoff.to;
      S.handKind = turn.handoff.kind;
      setStatus("With " + turn.handoff.to.split(" · ")[0]);
      renderTake();
      var nm = $("ph-name"), sb = $("ph-sub");
      if (nm) nm.textContent = turn.handoff.to.split(" · ")[0];
      if (sb) sb.textContent = (turn.handoff.to.split(" · ")[1] || "") + " · Upendo Health Centre";
      await wait(0.8, tok);
    }
    if (turn.sms) {
      S.sms = turn.sms;
      sysRow("SMS sent to •••• " + S.call.caller.phone, "sms");
    }
    await wait(turn.end ? 0.3 : 0.55, tok);
  }

  function showUrgent() {
    var u = $("urgent");
    u.hidden = false;
    u.innerHTML = '<p><b>Urgent</b>' + esc(S.urgent) + '</p>';
  }

  /* ---------- A whole call ---------- */
  function newRun(call) {
    var slots = call.slots ? { day: call.slots.day, times: call.slots.times.slice(), last: !!call.slots.last, state: {}, done: false } : null;
    return {
      call: call, token: 1, t: 0, i: 0, paused: false, skip: false, ended: false,
      fields: { phone: { v: "•••• " + call.caller.phone, c: 1, st: "known" } },
      corrections: 0, readback: false, node: null, visited: {}, slots: slots, line2: null,
      handed: null, handKind: null, urgent: null, sms: null, status: "Ringing", langs: {}, takeover: false
    };
  }

  function start(id) {
    var call = D.CALLS.filter(function (c) { return c.id === id; })[0];
    if (!call) return;
    stopAll();
    if (sound && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {}
      pickVoices();
    }
    S = newRun(call);
    lastFieldHtml = {};
    $("urgent").hidden = true;
    $("pane-call").innerHTML = '<div class="tx" id="tx" aria-live="polite"></div>';
    showTab("call");
    $("player").hidden = false;
    $("btn-pause").textContent = "Pause";
    renderLines(); renderFields(false); renderSlots(); renderTake(); renderMap();
    phoneCall();
    pingPhone();
    run(S.token);
  }

  async function run(tok) {
    try {
      sysRow("Call from •••• " + S.call.caller.phone + " · Sikiza answered on the first ring");
      await wait(0.6, tok);
      var turns = S.call.turns;
      for (; S.i < turns.length; S.i++) {
        guard(tok);
        await playTurn(turns[S.i], tok);
      }
      finish(S.call.outcome);
    } catch (e) {
      if (e !== STOP) throw e;
    }
  }

  async function takeOver() {
    if (!S || S.ended || S.handed) return;
    S.token++;
    var tok = S.token;
    S.skip = false; S.paused = false;
    $("btn-pause").textContent = "Pause";
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    S.takeover = true;
    S.handed = "Grace · front desk";
    S.handKind = "takeover";
    renderTake();
    sysRow("Grace took over. Sikiza stopped speaking and left the call, and passed on what it heard", "staff");
    setStatus("With Grace");
    var nm = $("ph-name"), sb = $("ph-sub");
    if (nm) nm.textContent = "Grace"; if (sb) sb.textContent = "Front desk · Upendo Health Centre";
    var f = S.fields, bits = [];
    if (f.visit) bits.push("about " + lower(f.visit.v));
    if (f.date) bits.push("for " + f.date.v + (f.time && /\d/.test(f.time.v) ? " at " + f.time.v : ""));
    var name = f.name ? f.name.v.split(" ")[0] : null;
    var line = "Hi" + (name ? " " + name : "") + ", this is Grace at the front desk, taking over from the assistant. " +
      (bits.length ? "I can see you're calling " + bits.join(", ") + ", so you don't need to repeat anything. Let's finish this together." : "How can I help you today?");
    try {
      await wait(0.5, tok);
      await playTurn({ s: line, who: "Grace", l: "en", end: true }, tok);
      var detail = "The call carries on with the front desk";
      if (f.visit) detail = f.visit.v + " · " + detail.toLowerCase();
      finish({ kind: "takeover", head: "Taken over by Grace", detail: detail });
    } catch (e) { if (e !== STOP) throw e; }
  }
  function lower(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  function finish(out) {
    S.ended = true;
    S.outcome = out;
    S.node = null;
    setStatus(S.handed ? "With " + S.handed.split(" · ")[0] : "Ended");
    var dur = Math.round(S.t);
    var who = S.call.caller.name || "•••• " + S.call.caller.phone;
    played.push({ time: clockOf(deskMinutes), who: who, kind: out.kind, dur: dur, fix: S.corrections, rb: S.readback });
    playedIds[S.call.id] = true;
    deskMinutes += Math.max(1, Math.round(dur / 60));
    renderToday(true); renderEarlier(true); renderLines(); renderFields(false); renderTake(); renderMap();
    $("player").hidden = true;
    phoneEnd();
    var k = KIND[out.kind];
    var by = out.kind === "urgent" ? "Esther, the nurse" : out.kind === "handoff" ? "Grace, front desk" : out.kind === "takeover" ? "Grace took over" : "Sikiza alone";
    var sw = S.langs.sw || S.langs.mix, en = S.langs.en || S.langs.mix;
    var langs = sw && en ? "Swahili and English" : sw ? "Swahili" : en ? "English" : "—";
    var html = '<div class="sum"><p class="sum__kind"><span class="chip chip--' + k[1] + '">' + k[0] + '</span></p>' +
      '<h2 class="sum__head">' + esc(out.head) + '</h2><p class="sum__detail">' + esc(out.detail) + '</p>' +
      '<dl class="sum__grid"><div><dt>Call length</dt><dd>' + fmt(dur) + '</dd></div><div><dt>Handled by</dt><dd>' + esc(by) + '</dd></div>' +
      '<div><dt>Read-back fixes</dt><dd>' + S.corrections + '</dd></div><div><dt>Languages</dt><dd>' + esc(langs) + '</dd></div></dl>' +
      (S.sms ? '<p class="sum__sms"><b>SMS sent</b> · ' + esc(S.sms) + '</p>' : "") +
      '<div class="sum__actions"><button type="button" class="pill" data-again>Play another call</button><button type="button" class="pill pill--ghost" data-replay="' + S.call.id + '">Replay this call</button></div></div>';
    var t = tx();
    if (t) t.insertAdjacentHTML("beforebegin", html);
    var p = $("pane-call"); p.scrollTop = 0;
    $("sr-live").textContent = out.head + ". " + out.detail;
  }

  function stopAll() {
    if (S) { S.token++; }
    if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  function reset() {
    stopAll();
    S = null;
    $("urgent").hidden = true;
    $("player").hidden = true;
    renderPick(); renderLines(); renderFields(false); renderSlots(); renderTake(); renderMap();
    phoneIdle();
    showTab("call");
  }

  /* ---------- Tabs, switch, controls ---------- */
  function showTab(name) {
    document.querySelectorAll(".tabs [role=tab]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false"); });
    ["call", "map", "phrases"].forEach(function (n) { $("pane-" + n).hidden = n !== name; });
  }
  function setView(v) {
    $("sk").dataset.view = v;
    $("stage").scrollTop = 0;
    document.querySelectorAll(".switch [data-view]").forEach(function (b) {
      b.setAttribute("aria-selected", b.dataset.view === v ? "true" : "false");
      if (b.dataset.view === v) b.classList.remove("ping");
    });
  }
  function pingPhone() {
    var b = document.querySelector('.switch [data-view="phone"]');
    if (b && $("sk").dataset.view !== "phone") b.classList.add("ping");
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-play],[data-replay],[data-again],[data-tab],[data-view],[data-reset]");
    if (!t) return;
    if (t.dataset.play || t.dataset.replay) start(t.dataset.play || t.dataset.replay);
    else if (t.hasAttribute("data-again")) { reset(); }
    else if (t.dataset.tab) showTab(t.dataset.tab);
    else if (t.dataset.view) setView(t.dataset.view);
    else if (t.hasAttribute("data-reset")) {
      played = []; playedIds = {}; deskMinutes = 10 * 60 + 42;
      renderToday(false); renderEarlier(false); reset();
    }
  });
  $("btn-take").addEventListener("click", takeOver);
  $("btn-pause").addEventListener("click", function () {
    if (!S || S.ended) return;
    S.paused = !S.paused;
    this.textContent = S.paused ? "Play" : "Pause";
    if (window.speechSynthesis) { try { if (S.paused) window.speechSynthesis.pause(); else window.speechSynthesis.resume(); } catch (e) {} }
  });
  $("btn-skip").addEventListener("click", function () {
    if (!S || S.ended) return;
    S.skip = true; S.paused = false;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  });
  var bs = $("btn-sound");
  function drawSound() { bs.setAttribute("aria-pressed", sound ? "true" : "false"); bs.textContent = sound ? "Sound on" : "Sound off"; }
  if (!window.speechSynthesis) { bs.disabled = true; bs.textContent = "No browser voice"; } else drawSound();
  bs.addEventListener("click", function () {
    sound = !sound; drawSound();
    if (!sound && window.speechSynthesis) window.speechSynthesis.cancel();
  });
  $("btn-speed").addEventListener("click", function () {
    speed = speed === 1 ? 2 : 1;
    this.textContent = speed + "×";
  });
  document.addEventListener("keydown", function (e) {
    if (e.target.closest("input,select,textarea")) return;
    if (e.key === " " && S && !S.ended && document.activeElement === document.body) { e.preventDefault(); $("btn-pause").click(); }
  });

  /* Clocks tick on screen while a call plays. */
  setInterval(function () {
    if (!S) return;
    var c = fmt(S.t);
    document.querySelectorAll("[data-clock]").forEach(function (el) { if (!S.ended || S.handed) el.textContent = c; });
    $("clock").textContent = c;
  }, 200);

  document.querySelectorAll("[data-mark]").forEach(function (el) { el.innerHTML = MARK; });
  renderToday(false); renderEarlier(false); renderPhrases();
  reset();
  if (window.matchMedia && window.matchMedia("(max-width: 1279px)").matches) setView("desk");
})();
