/* Sikiza Visits · Day 15 Lab concept on tedthie.cc
   Rehema's app (Today, patient profile, consent, recording, review, sync) and the clinic's view of what arrives.
   The narration is scripted in visits.js. Nothing is listened to; the browser's voice reads it aloud when Sound is on. */
(function () {
  "use strict";
  var D = window.VISITS;
  if (!D) return;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function fmt(t) { t = Math.max(0, Math.round(t)); return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2); }
  function hhmm(m) { return Math.floor(m / 60) + ":" + ("0" + (m % 60)).slice(-2); }
  function pat(id) { return D.PATIENTS.filter(function (p) { return p.id === id; })[0]; }
  function tplOf(p) { return D.TEMPLATES[p.template]; }
  function allFields(tpl) { var a = []; tpl.sections.forEach(function (s) { s.fields.forEach(function (f) { a.push(f); }); }); return a; }

  var MARK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38.74 13.68A18 18 0 1 0 38.74 34.32" fill="none" stroke="currentColor" stroke-width="5"/><rect x="15" y="19" width="4" height="10" rx="2" fill="currentColor"/><rect x="21.5" y="15" width="4" height="18" rx="2" fill="currentColor"/><rect x="28" y="18" width="4" height="12" rx="2" fill="currentColor"/></svg>';
  var IC = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    play: '<svg viewBox="0 0 12 12"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>'
  };

  /* ---------- State ---------- */
  var sound = !!window.speechSynthesis, speed = 1;
  var G;          // the app
  var V = null;   // the visit being recorded
  function fresh() {
    G = {
      route: { name: "today" }, armed: null, signal: "none", clock: 10 * 60 + 5,
      status: { faith: "done", joyce: "next", mzee: "later", zuri: "later", paul: "later" },
      queue: [], reports: D.EARLIER.map(function (r, i) { return Object.assign({ id: "e" + i }, r); }), selected: null, lastSync: "08:55",
      token: 0
    };
    V = null;
  }

  /* ---------- Voice ---------- */
  var SKIP = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandpa|Grandma|Rocko|Eddy|Reed|Daniel|Rishi|Aaron|Arthur|Gordon|Oliver|Thomas|Guy|Ryan|David|Mark|George|Male/i;
  var voice = null, voices = { p: null, pm: null, f: null };
  var MALE = /Daniel|Rishi|Aaron|Arthur|Gordon|Oliver|Thomas|Google UK English Male|Microsoft (David|Mark|George|Guy|Ryan)|\bMale\b/i;
  var JOKE = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandpa|Grandma|Rocko|Eddy|Reed/i;
  function pickVoice() {
    if (!window.speechSynthesis) return;
    var all = (window.speechSynthesis.getVoices() || []).filter(function (v) { return /^(en|sw)/i.test(v.lang) && !JOKE.test(v.name); });
    var women = all.filter(function (v) { return !SKIP.test(v.name); }), men = all.filter(function (v) { return MALE.test(v.name); });
    function find(pool, tests, not) {
      for (var i = 0; i < tests.length; i++) for (var j = 0; j < pool.length; j++) if (not.indexOf(pool[j]) < 0 && tests[i](pool[j])) return pool[j];
      return null;
    }
    var any = function () { return true; };
    voice = find(women, [function (v) { return /^(en-KE|sw)/i.test(v.lang); }, function (v) { return /Tessa/.test(v.name); },
      function (v) { return /Karen|Moira|Libby|Sonia|Google UK English Female/.test(v.name); }, function (v) { return /en-GB/.test(v.lang); }, any], []);
    voices.p = find(women, [function (v) { return /Samantha|Shelley|Sandy|Flo|Zira|Aria|Jenny|Google US English/.test(v.name); }, any], [voice]) || voice;
    voices.f = find(women, [function (v) { return /Moira|Karen|Kate|Serena/.test(v.name); }, any], [voice, voices.p]) || voices.p;
    voices.pm = find(men, [function (v) { return /^(en-KE|en-IN|en-ZA)/i.test(v.lang); }, function (v) { return /Daniel|Google UK English Male/.test(v.name); }, any], []) || null;
  }
  if (window.speechSynthesis) { pickVoice(); if ("onvoiceschanged" in window.speechSynthesis) window.speechSynthesis.onvoiceschanged = pickVoice; }

  var STOP = { stop: true };
  function lineSec(text) { return Math.max(1.2, text.length / 13); }
  function guard(tok) { if (!V || tok !== V.token) throw STOP; }
  function wait(sec, tok) {
    return new Promise(function (res, rej) {
      if (!V || tok !== V.token) return rej(STOP);
      if (V.skip) { V.t += sec; return res(); }
      var left = sec, last = performance.now();
      (function tick() {
        if (!V || tok !== V.token) return rej(STOP);
        var now = performance.now(), dt = (now - last) / 1000; last = now;
        if (!V.paused) { var st = Math.min(left, dt * speed); left -= st; V.t += st; }
        if (left <= 0.0001 || V.skip) return res();
        setTimeout(tick, 40);
      })();
    });
  }
  function voiceFor(who) {
    if (who === "f") return { v: voices.f, pitch: 1.08 };
    if (who === "p") return V && V.pid === "mzee" ? (voices.pm ? { v: voices.pm, pitch: 0.92 } : { v: voices.p, pitch: 0.7 }) : { v: voices.p, pitch: 1.05 };
    return { v: voice, pitch: 1 };
  }
  function speak(text, tok, who) {
    var syn = window.speechSynthesis, est = lineSec(text);
    if (!sound || !syn || V.skip || !(syn.getVoices() || []).length) return wait(est, tok);
    return new Promise(function (res, rej) {
      var u = new SpeechSynthesisUtterance(text), vf = voiceFor(who);
      if (vf.v) { u.voice = vf.v; u.lang = vf.v.lang; }
      u.pitch = vf.pitch;
      u.rate = speed > 1 ? 1.45 : 1.0;
      var done = false, last = performance.now(), spoken = 0, limit = est * 2.2 + 3;
      function fin(ok) {
        if (done) return; done = true;
        if (!ok) return rej(STOP);
        if (spoken < est * 0.3 && V && !V.skip) return wait(est - spoken, tok).then(res, rej);
        res();
      }
      u.onend = function () { fin(true); };
      u.onerror = function () { fin(true); };
      (function tick() {
        if (done) return;
        if (!V || tok !== V.token) { syn.cancel(); return fin(false); }
        if (V.skip) { syn.cancel(); return fin(true); }
        var now = performance.now(), dt = (now - last) / 1000; last = now;
        if (!V.paused) { V.t += dt; spoken += dt; }
        if (spoken > limit) { syn.cancel(); return fin(true); }
        setTimeout(tick, 60);
      })();
      syn.speak(u);
    });
  }
  function sayOnce(text, app) {
    var syn = window.speechSynthesis;
    if (!syn || !sound) { if (!app) toast("Turn Sound on to hear it read back."); return; }
    syn.cancel();
    var u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    if (app) { u.pitch = 1.2; u.rate = 1.05; }
    syn.speak(u);
  }

  /* ---------- Fields, rules and checks ---------- */
  function speaker(pid, who) { var p = pat(pid); return who === "r" || !who ? D.WORKER.first : (p.speakers && p.speakers[who]) || "Patient"; }
  function setField(fields, id, arr, at, quote, pid) {
    var x = arr[3] || {};
    var old = fields[id];
    var rec = { v: arr[0], heard: arr[1], c: arr[2], at: at || 0, st: "heard", was: x.was || null, reported: !!x.reported, assigned: x.assigned || null, fixed: !!x.fixed, spoken: !!x.spoken,
      from: x.from || null, who: x.from && pid ? speaker(pid, x.from) : null, quote: x.from ? quote || arr[1] : null };
    if (old && !x.was && old.v !== arr[0]) {
      if (x.from && old.from && old.from !== x.from) rec.also = old.who + " said “" + old.quote + "”";
      else rec.was = old.v;
    }
    fields[id] = rec;
  }
  function saidBy(v) {
    if (v.from) return v.who.split(",")[0] + ": “" + v.quote + "”" + (v.also ? " · " + v.also : "");
    if (v.reported) return "Said by the patient";
    return null;
  }
  function rulesFor(pid, fields) {
    var p = pat(pid);
    return D.RULES.filter(function (r) { return r.template === p.template && r.test(fields); });
  }
  function urgentRule(pid, fields) { return rulesFor(pid, fields).filter(function (r) { return r.urgent; })[0] || null; }
  function softRules(pid, fields) { return rulesFor(pid, fields).filter(function (r) { return !r.urgent; }); }

  /* Things Rehema must look at before she can submit. */
  function checksFor(pid, fields) {
    var tpl = tplOf(pat(pid)), out = [];
    allFields(tpl).forEach(function (f) {
      var v = fields[f.id];
      if (!v) return;
      if (v.st === "checked" || v.st === "changed" || v.st === "skipped" || v.st === "asked") return;
      if (f.kind === "num" && f.last != null && Math.abs(parseFloat(v.v) - f.last) > 3) {
        var d = Math.round((parseFloat(v.v) - f.last) * 10) / 10;
        out.push({ f: f, why: (d > 0 ? d + " " + f.unit + " more" : -d + " " + f.unit + " less") + " than on " + f.lastWhen + " (" + f.last + " " + f.unit + "). A different scale, or a mishear?", red: false });
      } else if (f.kind === "num" && (parseFloat(v.v) < f.min || parseFloat(v.v) > f.max)) {
        out.push({ f: f, why: "Outside " + f.min + "–" + f.max + " " + f.unit + ".", red: true });
      } else if (v.c < 0.85) {
        out.push({ f: f, why: "Less sure of this one. Listen to what was heard.", red: false });
      }
    });
    return out;
  }
  function missingFor(pid, fields) {
    return allFields(tplOf(pat(pid))).filter(function (f) { return !fields[f.id]; });
  }
  function shortLabel(f, tpl) {
    var s = f.label.replace(" talked about", "").replace(", 5 minutes later", " (2nd)").replace(", first reading", " (1st)");
    var sec = tpl.sections.filter(function (x) { return x.fields.indexOf(f) >= 0; })[0];
    if (sec && (sec.id === "mother" || sec.id === "baby")) s = sec.title + "'s " + s.charAt(0).toLowerCase() + s.slice(1);
    return s;
  }

  /* All fields a scripted visit ends with, taking the first answer at each question. Used for the sync demo. */
  function scriptedFields(vid) {
    var out = {};
    D.V[vid].lines.forEach(function (l) {
      Object.keys(l.set || {}).forEach(function (k) { setField(out, k, l.set[k], 0, l.r || l.p || l.f, D.V[vid].patient); });
      if (l.hold) { var o = l.hold.options[0]; Object.keys(o.set || {}).forEach(function (k) { setField(out, k, o.set[k]); }); }
    });
    Object.keys(out).forEach(function (k) { out[k].st = "checked"; });
    return out;
  }

  /* ---------- Status bar and nav ---------- */
  function renderBar() {
    var on = G.signal === "good" ? 4 : G.signal === "weak" ? 1 : 0;
    var bars = '<span class="bars" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= on ? ' class="on"' : "") + '></i>'; }).join("") + '</span>';
    var txt = G.signal === "good" ? "Safaricom" : G.signal === "weak" ? "Weak signal" : "No signal";
    var mins = G.clock + (V && !V.ended ? Math.floor(V.t / 60) : 0);
    var el = $("statusbar");
    el.className = "bar" + (G.route.name === "record" || G.route.name === "gaps" ? " bar--dark" : "");
    el.innerHTML = '<span>' + hhmm(mins) + '</span><span class="bar__sig">' + txt + ' ' + bars + ' 78%</span>';
  }
  function pending() { return G.queue.filter(function (q) { return q.state !== "sent"; }).length; }
  function renderNav() {
    var nav = $("nav");
    nav.hidden = G.route.name === "record" || G.route.name === "gaps";
    var cur = G.route.name === "sync" || G.route.name === "conflict" ? "sync" : "today";
    var n = pending();
    nav.innerHTML = '<button type="button" data-go="today"' + (cur === "today" ? ' aria-current="true"' : "") + '>' + IC.today + 'Today</button>' +
      '<button type="button" data-go="sync"' + (cur === "sync" ? ' aria-current="true"' : "") + '>' + IC.sync + 'Sync' + (n ? '<span class="badge">' + n + '</span>' : "") + '</button>';
  }

  /* ---------- Screens ---------- */
  function go(name, extra) {
    if (V && !V.ended && G.route.name === "record" && name !== "record" && name !== "review" && name !== "gaps") stopVisit();
    G.route = Object.assign({ name: name }, extra || {});
    render();
    var app = $("app"); app.scrollTop = 0;
  }
  function render() {
    renderBar(); renderNav();
    var r = G.route, html = "";
    if (r.name === "today") html = scrToday();
    else if (r.name === "profile") html = scrProfile(r.pid);
    else if (r.name === "consent") html = scrConsent(r.pid);
    else if (r.name === "record") html = scrRecord();
    else if (r.name === "review") html = scrReview();
    else if (r.name === "gaps") html = scrGaps();
    else if (r.name === "done") html = scrDone();
    else if (r.name === "sync") html = scrSync();
    else if (r.name === "conflict") html = scrConflict();
    $("app").innerHTML = html;
    renderTry();
  }

  function scrToday() {
    var rows = D.PATIENTS.map(function (p, i) {
      var st = G.status[p.id];
      var q = G.queue.filter(function (x) { return x.pid === p.id; }).slice(-1)[0];
      var tag = st === "done" ? (q && q.state !== "sent" ? '<span class="chip chip--check">Waiting to send</span>' : '<span class="chip chip--sure">Sent</span>')
        : st === "next" ? '<span class="chip chip--ink">Next</span>' : '<span class="chip">Later</span>';
      var flag = p.flag && st !== "done" ? '<span class="visit__flag"><span class="chip chip--unsure">' + esc(p.flag) + '</span></span>' : "";
      return '<li><button type="button" class="visit visit--' + st + '" data-open="' + p.id + '"><span class="visit__n">' + (st === "done" ? "✓" : i + 1) + '</span>' +
        '<p class="visit__name">' + esc(p.name) + '</p><span class="visit__tag">' + tag + '</span>' +
        '<p class="visit__sub">' + esc(p.sub) + ' · ' + esc(p.area.split(",")[0]) + '</p>' + flag + '</button></li>';
    }).join("");
    var done = D.PATIENTS.filter(function (p) { return G.status[p.id] === "done"; }).length;
    var sig = G.signal === "none" ? '<p class="note note--wait">' + IC.info + '<span>No signal here. Visits save on this phone and send by themselves when you\'re back in range.</span></p>' : "";
    return '<div class="scr"><p class="sub" style="margin-top:6px">' + esc(D.TODAY.label) + ' · ' + esc(D.WORKER.unit) + '</p><h2 class="h1">Habari, ' + esc(D.WORKER.first) + '</h2>' +
      '<p class="sub">' + done + ' of ' + D.PATIENTS.length + ' visits done. In the order you\'ll walk them.</p>' + sig +
      '<ol class="visits">' + rows + '</ol><button type="button" class="other" data-toast="Not part of this demo. Unplanned visits use the same form.">+ Visit someone not on the list</button></div>';
  }

  function trendSvg(t) {
    var w = 280, h = 70, pad = 22, vals = t.points.map(function (p) { return p[1]; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), span = (mx - mn) || 1;
    var pts = t.points.map(function (p, i) {
      var x = pad + i * ((w - pad * 2) / Math.max(1, t.points.length - 1));
      var y = 14 + (1 - (p[1] - mn) / span) * (h - 34);
      return [x, y, p];
    });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(t.label) + ': ' + t.points.map(function (p) { return p[0] + " " + p[1]; }).join(", ") + '">' +
      '<polyline points="' + pts.map(function (q) { return q[0] + "," + q[1]; }).join(" ") + '" fill="none" stroke="#FF4F2E" stroke-width="2"/>' +
      pts.map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" fill="#0F0F10"/><text class="trend__val" x="' + q[0] + '" y="' + (q[1] - 7) + '" text-anchor="middle">' + q[2][1] + '</text><text class="trend__lab" x="' + q[0] + '" y="' + (h - 4) + '" text-anchor="middle">' + esc(q[2][0]) + '</text>'; }).join("") + '</svg>';
  }
  function scrProfile(pid) {
    var p = pat(pid);
    var head = '<div class="top"><button type="button" class="back" data-go="today" aria-label="Back to today">' + IC.back + '</button><div><p class="top__t">Patient</p><p class="top__s">' + esc(p.area) + '</p></div></div>';
    if (p.demo === false) {
      return '<div class="scr">' + head + '<p class="p-name">' + esc(p.name) + '</p><p class="sub">' + esc(p.sub) + '</p><p class="note">' + IC.info + '<span>' + esc(p.note) + '</span></p></div>';
    }
    var vid = G.armed && D.V[G.armed].patient === pid ? G.armed : (pid === "joyce" ? "clean" : "correct");
    var done = G.status[pid] === "done";
    var html = head + '<div class="p-head"><span class="av">' + esc(p.initials) + '</span><div><p class="p-name">' + esc(p.name) + '</p><p class="sub">' + esc(p.sub) + '</p></div></div>' +
      '<div class="tags">' + p.tags.map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join("") + '</div>' +
      '<p class="formline">Form: <b>' + esc(tplOf(p).name) + '</b> · set up by ' + esc(D.FACILITY) + ', with its own rules</p>' +
      (done ? '<p class="note note--ok">' + IC.check + '<span>Visited today. Start again to replay a visit.</span></p>' : "") +
      '<div class="card"><h3>About</h3><p>' + esc(p.about) + '</p></div>' +
      '<div class="card"><h3>This visit</h3><ul>' + p.plan.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>' +
      '<div class="card trend"><h3>' + esc(p.trend.label) + ' (' + esc(p.trend.unit) + ')</h3>' + trendSvg(p.trend) + '<p class="sub">' + esc(p.trend.note) + '</p></div>' +
      '<div class="card"><h3>Medicines</h3><ul>' + p.meds.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>' +
      '<div class="card"><h3>Last visit</h3><p>' + esc(p.last) + '</p></div>' +
      '<div class="cta"><button type="button" class="btn" data-consent="' + pid + '" data-vid="' + vid + '">' + IC.mic + 'Start visit</button></div>';
    return '<div class="scr">' + html + '</div>';
  }

  function scrConsent(pid) {
    var p = pat(pid), who = p.short.split(" ")[0] === "Mzee" ? "Mzee" : p.short;
    return '<div class="scr"><div class="top"><button type="button" class="back" data-open="' + pid + '" aria-label="Back to the patient">' + IC.back + '</button><div><p class="top__t">Before you start</p><p class="top__s">' + esc(p.name) + '</p></div></div>' +
      '<div class="consent"><p class="lbl">Ask, out loud</p><p class="consent__say">“' + esc(who) + ', nitarekodi mazungumzo yetu nikijaza fomu ya leo. Rekodi inafutwa nikimaliza. Ni sawa?”</p>' +
      '<p class="consent__en">' + esc(who) + ', I\'ll record our conversation while I fill in today\'s form. The recording is deleted when I finish. Is that okay?</p>' +
      '<ul><li>' + IC.check + '<span>Readings come only from you. What ' + esc(who) + ' says goes in as their own words, quoted.</span></li>' +
      '<li>' + IC.check + '<span>Only what the form asks for is kept. Everything else is deleted with the recording.</span></li><li>' + IC.check + '<span>Pause any time. ' + esc(who) + ' can ask you to stop.</span></li>' +
      '<li>' + IC.check + '<span>The recording is deleted when you submit. Only the form is kept.</span></li></ul></div>' +
      '<div class="cta"><button type="button" class="btn" data-record="' + pid + '">' + esc(who) + ' agreed. Start recording</button>' +
      '<button type="button" class="btn btn--ghost" data-byhand="' + pid + '">Fill the form by hand</button></div></div>';
  }

  /* Recording */
  function fieldRow(f, v, live) {
    if (!v) return '<div class="fl"><span class="fl__k">' + esc(f.label) + '</span><span class="fl__v empty">—</span></div>';
    var meta = [], said = saidBy(v);
    if (said) meta.push(said);
    if (v.assigned) meta.push(v.assigned);
    if (v.fixed && v.was) meta.push("Fixed when asked");
    if (v.spoken && v.was) meta.push("Corrected out loud");
    if (v.st === "asked") meta.push(v.was ? "Fixed at the end" : "Answered at the end");
    else if (live && V && checksFor(V.pid, V.fields).some(function (c) { return c.f.id === f.id; })) meta.push("Doesn't fit. Asked at the end");
    else if (!said && !v.assigned && v.c < 0.85) meta.push("Heard “" + v.heard + "” · " + Math.round(v.c * 100) + "% sure");
    var red = live && V && urgentRule(V.pid, V.fields) && /b_temp|b_feed|b_danger/.test(f.id) && (f.id !== "b_temp" || parseFloat(v.v) >= 37.5) && (f.id !== "b_feed" || v.v === "Poorly");
    return '<div class="fl' + (v.from ? " fl--rep" : "") + (red ? " fl--red" : "") + '" data-fl="' + f.id + '"><span class="fl__k">' + esc(f.label) + '</span><span class="fl__v">' + (v.was ? '<s>' + esc(v.was) + '</s>' : "") + esc(v.v) + (f.unit && f.kind !== "text" ? ' <small>' + esc(f.unit) + '</small>' : "") + '</span>' +
      (meta.length ? '<span class="fl__m">' + esc(meta.join(" · ")) + '</span>' : "") + '</div>';
  }
  function fieldById(tpl, id) { return allFields(tpl).filter(function (f) { return f.id === id; })[0]; }
  function fillChip(tpl, id, v) {
    var f = fieldById(tpl, id);
    return '<span class="fill">' + esc(f.label) + ': ' + esc(v.v) + (f.unit && f.kind !== "text" && f.kind !== "choice" ? " " + esc(f.unit) : "") + '</span>';
  }
  function chatHtml(tpl) {
    return V.chat.map(function (m, i) {
      var live = i === V.chat.length - 1 && m.live;
      var extras = (m.fills || []).map(function (x) { return x; }).join("") + (m.extra || "");
      return '<div class="msg msg--' + m.who + '"><span class="msg__who">' + esc(m.name) + '</span><p class="msg__b"' + (live ? ' id="chat-live"' : "") + '>' + esc(live ? m.shown || "" : m.text) + (live ? '<span class="caret"></span>' : "") + '</p>' + (extras ? '<div class="msg__x">' + extras + '</div>' : "") + '</div>';
    }).join("");
  }
  function scrRecord() {
    if (!V) return "";
    var p = pat(V.pid), tpl = tplOf(p);
    var miss = missingFor(V.pid, V.fields), filled = allFields(tpl).length - miss.length;
    var ur = urgentRule(V.pid, V.fields), soft = softRules(V.pid, V.fields);
    var rule = !ur && soft.length ? '<div class="rule rule--soft"><b>' + esc(soft[0].title) + '</b><p>' + esc(soft[0].why) + '</p></div>' : "";
    var urgent = ur ? '<div class="rule rule--top"><b>Clinic rule: ' + esc(ur.title.toLowerCase()) + '</b><p>' + esc(ur.why) + '</p></div>' : "";
    var later = V.holds.map(function (h) { return h.q; }).concat(checksFor(V.pid, V.fields).map(function (c) { var v = V.fields[c.f.id]; return c.f.label + ": " + v.v + " " + (c.f.unit || "") + "?"; }));
    var listening = V.listen ? '<span class="lis on">Listening for: ' + esc(shortLabel(fieldById(tpl, V.listen), tpl)) + '</span>' : '<span class="lis">Listening to the conversation</span>';
    var bar = '<div class="rbar"><button type="button" class="rbar__b' + (V.tab === "form" ? "" : " on") + '" data-rtab="chat">Conversation</button><button type="button" class="rbar__b' + (V.tab === "form" ? " on" : "") + '" data-rtab="form">Form · ' + filled + ' of ' + allFields(tpl).length + '</button></div>' +
      '<div class="rcount"><button type="button" class="chip" data-rtab="form">' + (miss.length ? miss.length + " still needed" : "All covered ✓") + '</button>' + (later.length ? '<span class="chip chip--check">' + later.length + ' for the end</span>' : "") + (V.notes.length ? '<span class="chip">' + V.notes.length + ' note' + (V.notes.length > 1 ? "s" : "") + '</span>' : "") + '</div>';
    var body;
    if (V.tab === "form") {
      var need = miss.length ? '<div class="need">' + miss.map(function (f) { return '<span class="chip">' + esc(shortLabel(f, tpl)) + '</span>'; }).join("") + '</div>' : "";
      var ask = later.length ? '<div class="later"><p class="lbl">Asked at the end</p><ul>' + later.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>' : "";
      var notes = V.notes.length ? '<div class="later later--note"><p class="lbl">Notes from the conversation</p><ul>' + V.notes.map(function (n) { return '<li>' + esc(n.text) + '</li>'; }).join("") + '</ul></div>' : "";
      body = need + ask + notes + tpl.sections.map(function (s) {
        return '<div class="sec' + (V.section === s.id ? " sec--now" : "") + '"><p class="sec__t">' + esc(s.title) + '</p>' + s.fields.map(function (f) { return fieldRow(f, V.fields[f.id], true); }).join("") + '</div>';
      }).join("");
    } else {
      body = '<div class="chat" id="chat">' + (V.chat.length ? chatHtml(tpl) : '<p class="chat__empty">Talk as you normally would. Say what you\'re about to check, then read out the result.</p>') + '</div>';
    }
    var end = V.finished ? '<p class="chat__end">' + esc(V.line) + '</p>' : "";
    return '<div class="rec"><div class="rec__top"><div class="rec__row"><span class="rec__who">' + esc(tpl.name) + ' · ' + esc(p.short) + '</span><span class="rec__time"><span class="rec__dot' + (V.paused ? " paused" : "") + '" id="recdot"></span><span id="rectime">' + fmt(V.t) + '</span></span></div>' +
      '<div class="wave" id="wave" aria-hidden="true">' + new Array(28).join("<i></i>") + '</div>' + listening +
      '<div class="rec__ctrl"><button type="button" id="btn-recpause">' + (V.paused ? "Resume" : "Pause") + '</button><button type="button" id="btn-recdone" class="' + (V.finished ? "done" : "") + '">' + (V.finished ? nextLabel() : "Finish early") + '</button></div>' + urgent + '</div>' +
      '<div class="rec__body">' + rule + bar + body + end + '</div></div>';
  }
  /* Repaint the recording screen; the line being spoken keeps revealing because its timer looks it up by id. */
  function refreshRecord(flashIds) {
    if (G.route.name !== "record" || !V) return;
    var keep = $("app").scrollTop, atEnd = $("app").scrollHeight - keep - $("app").clientHeight < 80;
    $("app").innerHTML = scrRecord();
    (flashIds || []).forEach(function (id) { var el = document.querySelector('[data-fl="' + id + '"]'); if (el) el.classList.add("flash"); });
    $("app").scrollTop = V.tab === "form" ? keep : (atEnd || !keep ? $("app").scrollHeight : keep);
  }

  /* ---------- Playing a visit ---------- */
  function startVisit(pid, vid) {
    stopVisit();
    if (sound && window.speechSynthesis) { try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(new SpeechSynthesisUtterance("")); } catch (e) {} pickVoice(); }
    var vis = D.V[vid];
    G.signal = vis.signal || G.signal;
    V = { pid: pid, vid: vid, token: 1, t: 0, fields: {}, section: null, line: "", paused: false, skip: false, holds: [], answers: vis.answers || {}, finished: false, ended: false, referred: false, byHand: false,
      chat: [], notes: [], listen: null, tab: "chat" };
    go("record");
    run(V.token);
  }
  function stopVisit() {
    if (V) V.token++;
    if (window.speechSynthesis) try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  var waveTimer = null;
  function wave(on) {
    clearInterval(waveTimer);
    var w = $("wave"); if (!w) return;
    w.classList.toggle("on", on);
    var bars = w.querySelectorAll("i");
    if (!on) { bars.forEach(function (b) { b.style.height = "4px"; }); return; }
    waveTimer = setInterval(function () {
      var ww = $("wave"); if (!ww) return;
      ww.classList.add("on");
      ww.querySelectorAll("i").forEach(function (b) { b.style.height = (4 + Math.round(Math.random() * 24)) + "px"; });
    }, 110);
  }
  async function playLine(line, tok) {
    var who = line.r ? "r" : line.p ? "p" : "f", text = line.r || line.p || line.f, tpl = tplOf(pat(V.pid));
    if (line.section) V.section = line.section;
    var m = { who: who, name: speaker(V.pid, who), text: text, shown: "", live: true, fills: [], extra: "" };
    V.chat.push(m);
    if (line.listen) V.listen = line.listen;
    refreshRecord();
    var words = text.split(" "), start = performance.now(), dur = lineSec(text) * 1000;
    var rev = setInterval(function () {
      if (!V) return;
      var n = Math.min(words.length, Math.max(1, Math.round((performance.now() - start) * speed / dur * words.length)));
      m.shown = words.slice(0, n).join(" ");
      var e = $("chat-live"); if (e) e.innerHTML = esc(m.shown) + '<span class="caret"></span>';
    }, 70);
    wave(true);
    try { await speak(text, tok, who); } finally { clearInterval(rev); wave(false); }
    guard(tok);
    m.live = false;
    var ids = Object.keys(line.set || {});
    ids.forEach(function (k) { setField(V.fields, k, line.set[k], V.t, text, V.pid); m.fills.push(fillChip(tpl, k, V.fields[k])); if (V.listen === k) V.listen = null; });
    if (line.note) { V.notes.push({ who: who, text: line.note, quote: text }); m.extra += '<span class="fill fill--note">Kept as a note, not a reading</span>'; }
    if (line.hold) { V.holds.push(Object.assign({}, line.hold, { at: V.t })); m.extra += '<span class="fill fill--end">Not placed: asked at the end</span>'; if (V.listen) V.listen = null; }
    var ur = urgentRule(V.pid, V.fields);
    if (ur && !V.urgentShown) { V.urgentShown = true; $("sr-live").textContent = "Clinic rule: " + ur.title; }
    refreshRecord(ids);
    await wait(0.5, tok);
  }
  async function run(tok) {
    try {
      await wait(0.5, tok);
      var lines = D.V[V.vid].lines;
      for (var i = 0; i < lines.length; i++) { guard(tok); await playLine(lines[i], tok); }
      V.finished = true;
      V.listen = null;
      V.line = stepsLeft() ? "That's the visit. A few quick questions next, one at a time." : "That's the visit. Nothing to ask: check the form, then submit.";
      refreshRecord();
    } catch (e) { if (e !== STOP) throw e; }
  }

  /* ---------- Questions at the end, one at a time ---------- */
  function nextStep() {
    var h = V.holds.filter(function (x) { return !x.done; })[0];
    if (h) return { type: "hold", h: h, key: "hold:" + h.key };
    var c = checksFor(V.pid, V.fields)[0];
    if (c) { var cv = V.fields[c.f.id]; return { type: "check", f: c.f, why: c.why, red: c.red, key: c.f.id, heard: cv.heard, at: cv.at, q: c.f.label + ": " + cv.v + " " + (c.f.unit || "") + "?" }; }
    var m = missingFor(V.pid, V.fields)[0];
    if (m) return { type: "missing", f: m, key: m.id };
    return null;
  }
  /* A reading waiting to be placed (whose temperature?) will fill one of the empty fields, so those aren't counted twice. */
  function heldKeys() {
    var k = {};
    V.holds.filter(function (x) { return !x.done; }).forEach(function (h) { h.options.forEach(function (o) { Object.keys(o.set || {}).forEach(function (f) { k[f] = 1; }); }); });
    return k;
  }
  function stepsLeft() {
    var hk = heldKeys();
    return V.holds.filter(function (x) { return !x.done; }).length + checksFor(V.pid, V.fields).length +
      missingFor(V.pid, V.fields).filter(function (f) { return !hk[f.id]; }).length;
  }
  function nextLabel() { var n = stepsLeft(); return n ? "Next: " + n + " question" + (n > 1 ? "s" : "") : "Review the form"; }
  function enterGaps() {
    V.gDone = V.gDone || 0; V.gTyping = false; V.gGot = null;
    if (!nextStep()) return go("review");
    go("gaps");
    askAloud();
  }
  function askAloud() { var st = nextStep(); if (st) sayOnce(stepQ(st), true); }
  function stepQ(st) {
    if (st.type === "hold") return st.h.q;
    if (st.type === "check") return st.q;
    return st.f.q || st.f.label + "?";
  }
  function scrGaps() {
    var st = V.gGot && V.gFrozen ? V.gFrozen : nextStep(), p = pat(V.pid);
    if (!st) return "";
    var total = V.gDone + stepsLeft() + (V.gGot ? 0 : 0);
    var cur = V.gGot ? V.gDone - 1 : V.gDone;
    var dots = ""; for (var i = 0; i < total; i++) dots += '<i' + (i < V.gDone ? ' class="d"' : i === cur ? ' class="c"' : "") + '></i>';
    var kind = st.type === "hold" ? "Couldn't place this" : st.type === "check" ? "Doesn't fit" : "Not covered yet";
    var why = st.type === "hold" ? st.h.why : st.type === "check" ? st.why : "You didn't mention this during the visit.";
    var heard = st.type === "hold" ? st.h.heard : st.type === "check" ? st.heard : null;
    var at = st.type === "hold" ? st.h.at : st.type === "check" ? st.at : null;
    var ans = V.answers[st.key];
    var opts = [];
    if (st.type === "hold") st.h.options.forEach(function (o, i) { opts.push('<button type="button" data-gopt="' + i + '">' + esc(o.label) + '</button>'); });
    if (st.type === "check" && !st.red) opts.push('<button type="button" data-gopt="-1">Looks right</button>');
    if (st.type === "missing" && st.f.kind === "choice") st.f.options.forEach(function (o, i) { opts.push('<button type="button" data-gopt="' + i + '">' + esc(o) + '</button>'); });
    if (st.type !== "hold" && !(st.type === "missing" && st.f.kind === "choice")) opts.push('<button type="button" data-gtype>Type it</button>');
    if (st.type === "missing") opts.push('<button type="button" data-gskip>Didn\'t check</button>');
    var answer = V.gGot ? '<p class="gq__got">' + IC.check + '<span>' + esc(V.gGot) + '</span></p>'
      : V.gListening ? '<p class="gq__said" id="gsaid">' + esc(V.gSaid || "") + '<span class="caret"></span></p>' : "";
    var mic = ans && !V.gGot ? '<button type="button" class="gq__mic' + (V.gListening ? " on" : "") + '" data-gvoice aria-label="Answer by voice">' + IC.mic + '</button><p class="gq__hint">' + (V.gListening ? "Listening…" : "Tap and answer out loud") + '</p>' : "";
    var typing = V.gTyping ? '<div class="edit">' + (st.type === "missing" || st.type === "check" ? '<input id="edit-in" placeholder="' + esc(st.f.kind === "bp" ? "e.g. 120/80" : st.f.unit || "Type it") + '" aria-label="' + esc(st.f.label) + '">' : "") + '<button type="button" data-gsave>Save</button></div>' : "";
    return '<div class="gq"><div class="gq__top"><div class="rec__row"><span class="rec__who">A few questions · ' + esc(p.short) + '</span><span class="gq__n">' + (cur + 1) + ' of ' + total + '</span></div><div class="gq__dots">' + dots + '</div></div>' +
      '<div class="gq__card"><p class="lbl">' + kind + '</p><h2 class="gq__q">' + esc(stepQ(st)) + '</h2><p class="gq__why">' + esc(why) + '</p>' +
      (heard ? '<p class="chk__heard"><button type="button" class="play" data-hear="' + esc(heard) + '" aria-label="Hear what was heard">' + IC.play + '</button>Heard “' + esc(heard) + '”' + (at != null ? " at " + fmt(at) : "") + '</p>' : "") +
      '<div class="gq__voice">' + mic + answer + '</div>' +
      (V.gGot || V.gListening ? "" : '<div class="gq__opts">' + opts.join("") + '</div>' + typing) + '</div>' +
      '<p class="gq__foot">One at a time, out loud. She answers by voice or taps. Then the whole form is shown to check.</p></div>';
  }
  async function gVoice() {
    var st = nextStep(), ans = st && V.answers[st.key];
    if (!ans || V.gListening) return;
    V.token++; var tok = V.token;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    V.gListening = true; V.gSaid = ""; render();
    var words = ans.say.split(" "), start = performance.now(), dur = lineSec(ans.say) * 1000;
    var rev = setInterval(function () { var e = $("gsaid"); if (!e) return; var n = Math.min(words.length, Math.max(1, Math.round((performance.now() - start) * speed / dur * words.length))); e.innerHTML = esc(words.slice(0, n).join(" ")) + '<span class="caret"></span>'; }, 70);
    try { await speak(ans.say, tok); } catch (e) { clearInterval(rev); V.gListening = false; return; }
    clearInterval(rev);
    V.gListening = false;
    if (ans.pick != null) gApply({ opt: ans.pick, said: ans.say });
    else gApply({ v: ans.v, said: ans.say, reported: ans.reported });
  }
  function gApply(a) {
    var st = nextStep(); if (!st) return;
    V.gFrozen = st;
    var got = "";
    if (st.type === "hold") {
      var o = st.h.options[a.opt]; st.h.done = true;
      Object.keys(o.set).forEach(function (k) { setField(V.fields, k, o.set[k], st.h.at); V.fields[k].st = "asked"; if (!V.fields[k].was) V.fields[k].was = null; });
      got = o.label;
    } else if (st.type === "check") {
      var cur = V.fields[st.f.id];
      if (a.opt === -1) { cur.st = "checked"; got = "Kept " + cur.v + " " + (st.f.unit || ""); }
      else { V.fields[st.f.id] = { v: a.v, heard: a.said || cur.heard, c: 0.97, at: cur.at, st: "asked", was: cur.v, reported: cur.reported }; got = st.f.label + ": " + a.v + " " + (st.f.unit || ""); }
    } else {
      var val = a.skip ? "Not checked" : a.opt != null ? st.f.options[a.opt] : a.v;
      V.fields[st.f.id] = { v: val, heard: a.said || "", c: 0.97, at: V.t, st: a.skip ? "skipped" : "asked", was: null, reported: !!a.reported };
      got = a.skip ? st.f.label + ": not checked" : st.f.label + ": " + val + (st.f.unit && st.f.kind !== "text" && st.f.kind !== "choice" ? " " + st.f.unit : "");
    }
    V.gDone++; V.gTyping = false; V.gGot = got; render();
    var tok = V.token;
    setTimeout(function () {
      if (!V || V.token !== tok || G.route.name !== "gaps") return;
      V.gGot = null; V.gFrozen = null;
      if (nextStep()) { render(); askAloud(); } else go("review");
    }, 1100 / speed);
  }

  /* ---------- Review ---------- */
  function scrReview() {
    var p = pat(V.pid), tpl = tplOf(p), f = V.fields;
    var checks = checksFor(V.pid, f), miss = missingFor(V.pid, f), ur = urgentRule(V.pid, f), soft = softRules(V.pid, f);
    var open = checks.length + miss.length + (ur && !V.referred ? 1 : 0);
    var sum = [];
    if (checks.length) sum.push('<span class="chip chip--check">' + checks.length + ' to check</span>');
    if (miss.length) sum.push('<span class="chip chip--check">' + miss.length + ' not covered</span>');
    if (ur) sum.push('<span class="chip ' + (V.referred ? "chip--sure" : "chip--unsure") + '">' + (V.referred ? "Referred" : "Referral needed") + '</span>');
    if (!sum.length) sum.push('<span class="chip chip--sure">All checked</span>');
    var html = '<div class="top"><button type="button" class="back" data-go="today" aria-label="Back to today">' + IC.back + '</button><div><p class="top__t">Review the visit</p><p class="top__s">' + esc(p.name) + (V.byHand ? " · filled by hand" : " · " + fmt(V.t) + " recorded") + '</p></div></div>' +
      '<div class="rv-sum">' + sum.join("") + '</div>';
    if (ur) {
      html += V.referred ? '<div class="refer done"><b>Referred to Upendo Health Centre</b><p>It goes first when the visit sends. The clinic expects Joyce and the baby today.</p></div>'
        : '<div class="refer"><b>' + esc(ur.title) + '</b><p>' + esc(ur.why) + '</p><button type="button" class="btn" data-refer>Refer to Upendo Health Centre</button></div>';
    }
    soft.forEach(function (r) { html += '<div class="refer refer--soft"><b>' + esc(r.title) + '</b><p>' + esc(r.why) + ' It goes with the report.</p></div>'; });
    if (checks.length) {
      html += '<p class="rv-h">Check these first</p>' + checks.map(function (c) {
        var v = f[c.f.id], editing = G.route.edit === c.f.id;
        return '<div class="chk' + (c.red ? " chk--red" : "") + '"><span class="chk__k">' + esc(c.f.label) + '</span><p class="chk__v">' + esc(v.v) + ' ' + esc(c.f.unit || "") + '</p>' +
          '<p class="chk__why">' + esc(c.why) + '</p><p class="chk__heard"><button type="button" class="play" data-hear="' + esc(v.heard) + '" aria-label="Hear what was heard">' + IC.play + '</button>Heard “' + esc(v.heard) + '” at ' + fmt(v.at) + '</p>' +
          (editing ? editor(c.f, v) : '<div class="chk__act"><button type="button" class="ok" data-ok="' + c.f.id + '">Looks right</button><button type="button" data-edit="' + c.f.id + '">Change</button></div>') + '</div>';
      }).join("");
    }
    if (miss.length) {
      html += '<p class="rv-h">Not covered</p>' + miss.map(function (mf) {
        var editing = G.route.edit === mf.id;
        return '<div class="chk"><span class="chk__k">' + esc(tpl.sections.filter(function (s) { return s.fields.indexOf(mf) >= 0; })[0].title) + '</span><p class="chk__v">' + esc(mf.label) + '</p>' +
          (editing ? editor(mf, null) : '<div class="chk__act"><button type="button" class="ok" data-edit="' + mf.id + '">Add it</button><button type="button" data-skipf="' + mf.id + '">Didn\'t check</button></div>') + '</div>';
      }).join("");
    }
    var flagged = {}; checks.forEach(function (c) { flagged[c.f.id] = 1; }); miss.forEach(function (m) { flagged[m.id] = 1; });
    tpl.sections.forEach(function (s) {
      var rows = s.fields.filter(function (x) { return !flagged[x.id] && f[x.id]; });
      if (!rows.length) return;
      html += '<p class="rv-h">' + esc(s.title) + '</p>' + rows.map(function (x) {
        var v = f[x.id];
        if (G.route.edit === x.id) return '<div class="chk">' + '<span class="chk__k">' + esc(x.label) + '</span>' + editor(x, v) + '</div>';
        var meta = [];
        var sb = saidBy(v); if (sb) meta.push(sb);
        if (v.st === "changed") meta.push("Changed by you");
        else if (v.st === "skipped") meta.push("Marked as not checked");
        else if (v.st === "asked") meta.push(v.was ? "Fixed at the end" : "Answered at the end");
        else if (v.fixed || v.spoken) meta.push("Fixed while recording");
        else if (v.st === "checked") meta.push("Checked by you");
        else if (!V.byHand && !v.from) meta.push("Heard “" + v.heard + "”");
        return '<button type="button" class="rvf' + (v.reported ? " rvf--rep" : "") + '" data-edit="' + x.id + '"><span class="rvf__k">' + esc(x.label) + '</span><span class="rvf__v">' + (v.was ? '<s>' + esc(v.was) + '</s>' : "") + esc(v.v) + (x.unit && x.kind !== "text" && v.st !== "skipped" ? " " + esc(x.unit) : "") + '</span>' + (meta.length ? '<span class="rvf__m">' + esc(meta.join(" · ")) + '</span>' : "") + '</button>';
      }).join("");
    });
    if (V.notes && V.notes.length) html += '<p class="rv-h">Notes from the conversation</p>' + V.notes.map(function (n) { return '<div class="rvf rvf--note"><span class="rvf__k">' + esc(n.text) + '</span><span class="rvf__m">' + esc(speaker(V.pid, n.who).split(",")[0]) + ': “' + esc(n.quote) + '”</span></div>'; }).join("");
    html += V.byHand ? "" : '<p class="note">' + IC.info + '<span>The recording is deleted when you submit. Only this form is kept: the fields, the words patients said that filled them, and the notes.</span></p>';
    html += '<div class="cta"><button type="button" class="btn" data-submit' + (open ? " disabled" : "") + '>' + (open ? "Check " + open + " thing" + (open > 1 ? "s" : "") + " first" : "Submit visit") + '</button></div>';
    return '<div class="scr">' + html + '</div>';
  }
  function editor(f, v) {
    var cur = v ? v.v : "";
    var input = f.kind === "choice" ? '<select id="edit-in">' + f.options.map(function (o) { return '<option' + (o === cur ? " selected" : "") + '>' + esc(o) + '</option>'; }).join("") + '</select>'
      : '<input id="edit-in" value="' + esc(cur) + '" inputmode="' + (f.kind === "num" ? "decimal" : "text") + '" placeholder="' + (f.kind === "bp" ? "e.g. 120/80" : f.unit ? f.unit : "Type it") + '" aria-label="' + esc(f.label) + '">';
    return '<div class="edit">' + input + '<button type="button" data-save="' + f.id + '">Save</button></div>';
  }

  function submitVisit() {
    var p = pat(V.pid), f = V.fields, tpl = tplOf(p);
    stopVisit();
    V.ended = true;
    var total = allFields(tpl).length;
    var changed = Object.keys(f).filter(function (k) { return f[k].st === "changed" || f[k].fixed || f[k].spoken || (f[k].st === "asked" && f[k].was); }).length;
    var ur = urgentRule(V.pid, f), soft = softRules(V.pid, f);
    var flags = [];
    if (ur) flags.push({ kind: "urgent", text: ur.title });
    soft.forEach(function (r) { flags.push({ kind: "review", text: r.title }); });
    var item = { id: "q" + Date.now(), pid: V.pid, label: p.name, type: tpl.name, fields: JSON.parse(JSON.stringify(f)), notes: (V.notes || []).map(function (n) { return { text: n.text, quote: n.quote, who: speaker(V.pid, n.who) }; }), flags: flags, changed: changed, total: total,
      state: "waiting", pct: 0, urgent: !!ur, byHand: V.byHand, doneAt: hhmm(G.clock + Math.max(4, Math.round(V.t / 60) + 3)) };
    G.clock += Math.max(8, Math.round(V.t / 60) + 6);
    G.queue.push(item);
    G.status[V.pid] = "done";
    var nextP = D.PATIENTS.filter(function (x) { return G.status[x.id] !== "done" && x.demo !== false; })[0];
    if (nextP) G.status[nextP.id] = "next";
    G.route = { name: "done", qid: item.id };
    render();
    var vis = D.V[V.vid];
    if (G.signal === "good" || (G.signal === "weak" && item.urgent)) sendQueue();
    else if (vis && vis.signalBack) setTimeout(function () { if (G.queue.indexOf(item) >= 0 && item.state === "waiting") { G.signal = "good"; toast("Back in range. Sending…"); renderBar(); sendQueue(); } }, vis.signalBack * 1000 / speed);
  }
  function scrDone() {
    var item = G.queue.filter(function (q) { return q.id === G.route.qid; })[0];
    if (!item) return scrToday();
    var sent = item.state === "sent", p = pat(item.pid);
    var title = sent ? "Sent to the clinic" : item.state === "sending" ? "Sending…" : "Saved on this phone";
    var sub = sent ? "Upendo has the report" + (item.urgent ? ", and the referral went first." : ".") :
      item.state === "sending" ? "Hold on, this takes a moment on a weak signal." : "No signal here. It sends by itself when you're back in range, even if you close the app.";
    var nextP = D.PATIENTS.filter(function (x) { return G.status[x.id] === "next"; })[0];
    return '<div class="scr"><span class="big-ok' + (sent ? "" : " big-ok--wait") + '">' + (sent ? IC.check : IC.clock) + '</span><h2 class="h1">' + title + '</h2><p class="sub">' + esc(sub) + '</p>' +
      '<div class="card"><h3>' + esc(item.type) + '</h3><p>' + esc(p.name) + ' · ' + item.total + ' fields' + (item.changed ? ', ' + item.changed + ' fixed by you' : "") + (item.urgent ? " · referral" : "") + '</p>' +
      (item.state === "sending" ? '<div class="prog"><i style="width:' + item.pct + '%"></i></div>' : "") + '</div>' +
      '<div class="cta">' + (nextP ? '<button type="button" class="btn" data-open="' + nextP.id + '">Next: ' + esc(nextP.name) + '</button>' : "") +
      '<button type="button" class="btn btn--ghost" data-go="today">Back to today</button></div></div>';
  }

  /* ---------- Sync ---------- */
  var syncing = false;
  function sendQueue() {
    if (syncing) return;
    syncing = true;
    var tok = G.token;
    (function next() {
      if (tok !== G.token) { syncing = false; return; }
      var item = G.queue.filter(function (q) { return q.state === "waiting" || q.state === "retry"; })
        .sort(function (a, b) { return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0); })[0];
      if (!item || G.signal === "none") { syncing = false; render(); return; }
      var failAt = item.failAt && !item.failedOnce ? item.failAt : null;
      item.state = "sending"; item.pct = 0;
      (function step() {
        if (tok !== G.token) { syncing = false; return; }
        item.pct += G.signal === "weak" ? 6 : 14;
        if (failAt && item.pct >= failAt) { item.pct = failAt; item.state = "failed"; item.failedOnce = true; syncing = false; render(); return; }
        if (item.pct >= 100) {
          item.pct = 100;
          if (item.conflict && !item.resolved) { item.state = "conflict"; syncing = false; render(); toast("The clinic's record changed while you were offline."); return; }
          item.state = "sent"; item.sentAt = hhmm(G.clock); G.lastSync = item.sentAt;
          receive(item);
          render();
          setTimeout(next, 500 / speed);
          return;
        }
        refreshProgress(item);
        setTimeout(step, 180 / speed);
      })();
    })();
  }
  function refreshProgress(item) {
    var r = G.route.name;
    if (r === "sync" || r === "done" || r === "today") { var keepScroll = $("app").scrollTop; render(); $("app").scrollTop = keepScroll; }
  }
  function scrSync() {
    var rows = G.queue.slice().reverse().map(function (q) {
      var st = { waiting: ["Waiting for signal", "chip--check"], sending: ["Sending " + q.pct + "%", "chip--ink"], sent: ["Sent " + (q.sentAt || ""), "chip--sure"],
        failed: ["Didn't send", "chip--unsure"], retry: ["Trying again", "chip--ink"], conflict: ["Needs you", "chip--unsure"] }[q.state];
      var body = "";
      if (q.state === "sending" || q.state === "failed") body += '<div class="prog' + (q.state === "failed" ? " prog--fail" : "") + '"><i style="width:' + q.pct + '%"></i></div>';
      if (q.state === "failed") body += '<p class="q__s" style="margin-top:8px">The signal dropped at ' + q.pct + '%. Nothing is lost: the visit is still on this phone.</p><div class="q__act"><button type="button" class="ok" data-retry="' + q.id + '">Try again</button></div>';
      if (q.state === "conflict") body += '<p class="q__s" style="margin-top:8px">The clinic changed his record while you were offline. Nothing has been overwritten.</p><div class="q__act"><button type="button" class="ok" data-conflict="' + q.id + '">Look at it</button></div>';
      return '<li><div class="q__top"><div><p class="q__n">' + esc(q.label) + '</p><p class="q__s">' + esc(q.type) + ' · done ' + esc(q.doneAt) + (q.urgent ? " · referral first" : "") + '</p></div><span class="chip ' + st[1] + '">' + esc(st[0]) + '</span></div>' + body + '</li>';
    }).join("");
    var waiting = G.queue.filter(function (q) { return q.state === "waiting"; }).length;
    var head = G.signal === "none" ? '<p class="note note--wait">' + IC.info + '<span>No signal. ' + (waiting ? waiting + " visit" + (waiting > 1 ? "s" : "") + " will send" : "Visits send") + ' by themselves when you\'re back in range. Referrals always go first.</span></p>'
      : '<p class="note">' + IC.info + '<span>' + (G.signal === "weak" ? "Weak signal: sending slowly. " : "") + 'Referrals always go first. Last sent ' + esc(G.lastSync) + '.</span></p>';
    return '<div class="scr"><h2 class="h1">Sync</h2><p class="sub">Visits on this phone and where they are.</p>' + head +
      (rows ? '<ul class="q">' + rows + '</ul>' : '<p class="note">' + IC.check + '<span>Nothing waiting. Everything from today has been sent.</span></p>') + '</div>';
  }
  function scrConflict() {
    var q = G.queue.filter(function (x) { return x.id === G.route.qid; })[0];
    return '<div class="scr"><div class="top"><button type="button" class="back" data-go="sync" aria-label="Back to sync">' + IC.back + '</button><div><p class="top__t">Records don\'t match</p><p class="top__s">' + esc(q.label) + '</p></div></div>' +
      '<p class="sub" style="margin-top:4px">While you were offline, the clinic updated his record. Your visit says something different. Nothing has been overwritten.</p>' +
      '<div class="cf cf--clinic"><h3>The clinic, 11 January</h3><p>' + esc(D.CONFLICT.clinic) + '</p></div>' +
      '<div class="cf cf--phone"><h3>Your visit, today</h3><p>' + esc(D.CONFLICT.phone) + '</p></div>' +
      '<p class="sub" style="margin-top:14px">Both can be true: he may be mixing old and new packs. Choose what to send.</p>' +
      '<div class="cta"><button type="button" class="btn" data-resolve="both">Send mine, and flag the difference</button><button type="button" class="btn btn--ghost" data-resolve="clinic">Use the clinic\'s refill, drop my count</button></div></div>';
  }

  /* ---------- Clinic ---------- */
  function receive(item) {
    var r = { id: item.id, time: item.sentAt, patient: item.label, type: item.type, by: D.WORKER.name, flags: item.flags.slice(), changed: item.changed, total: item.total, notes: item.notes || [],
      fields: item.fields, pid: item.pid, byHand: item.byHand, fresh: true, doneAt: item.doneAt };
    if (item.resolved === "both") r.flags.push({ kind: "review", text: "Pill count doesn't match the refill on 11 January. Check with Ruth." });
    if (item.resolved === "clinic") r.note = "Rehema dropped her pill count in favour of the clinic's refill on 11 January.";
    G.reports.push(r);
    G.selected = r.id;
    renderClinic(true);
    pingClinic();
  }
  function renderStats(bump) {
    var rs = G.reports;
    var refs = rs.filter(function (r) { return r.flags.some(function (f) { return f.kind === "urgent"; }); }).length;
    var rev = rs.filter(function (r) { return r.flags.some(function (f) { return f.kind === "review"; }); }).length;
    var tot = rs.reduce(function (a, r) { return a + r.total; }, 0), ch = rs.reduce(function (a, r) { return a + r.changed; }, 0);
    var cells = [["Reports today", rs.length], ["Referrals", refs], ["For review", rev], ["Fixed by hand", Math.round(ch / Math.max(1, tot) * 100) + "%"]];
    $("stats").innerHTML = cells.map(function (c) { return '<div' + (bump ? ' class="bump"' : "") + '><dt>' + c[0] + '</dt><dd>' + c[1] + '</dd></div>'; }).join("");
  }
  function renderClinic(bump) {
    renderStats(bump);
    var waiting = G.queue.filter(function (q) { return q.state !== "sent"; }).length;
    $("team").innerHTML = '<div class="w"><div class="w__top"><p class="w__name">' + esc(D.WORKER.name) + '</p><span class="chip">' + esc(D.WORKER.unit.replace(" unit", "")) + '</span></div><p class="w__state"><span class="dot ' + (G.signal === "none" ? "dot--wait" : "dot--ok") + '"></span>Out on visits · last sent ' + esc(G.lastSync) + '</p></div>' +
      '<div class="w" style="margin-top:6px"><div class="w__top"><p class="w__name">Lydia Nasimiyu</p><span class="chip">Githurai</span></div><p class="w__state"><span class="dot dot--ok"></span>Out on visits · last sent 09:48</p></div>' +
      '<p class="sub" style="margin-top:8px;font-size:12px">The clinic only sees a visit once it reaches a signal. Nothing shows while a phone is offline' + (waiting ? "" : "") + '.</p>';
    var list = G.reports.slice().sort(function (a, b) {
      var ua = a.flags.some(function (f) { return f.kind === "urgent"; }) ? 1 : 0, ub = b.flags.some(function (f) { return f.kind === "urgent"; }) ? 1 : 0;
      return ub - ua || (b.time > a.time ? 1 : b.time < a.time ? -1 : 0);
    });
    $("reports").innerHTML = list.map(function (r) {
      var urg = r.flags.some(function (f) { return f.kind === "urgent"; });
      var nu = r.flags.filter(function (f) { return f.kind === "urgent"; }).length, nr = r.flags.length - nu;
      var chips = (nu ? '<span class="chip chip--unsure">Referral</span>' : "") + (nr ? '<span class="chip chip--check">For review' + (nr > 1 ? " · " + nr : "") + '</span>' : "");
      if (r.fields && !r.byHand) chips += '<span class="chip">Voice</span>';
      return '<li class="' + (urg ? "urgent " : "") + (r.fresh && bump ? "new" : "") + '"><button type="button" data-report="' + r.id + '"' + (G.selected === r.id ? ' aria-current="true"' : "") + '><span class="r__p">' + esc(r.patient) + '</span><span class="r__t">' + esc(r.time) + '</span><span class="r__s">' + esc(r.type) + ' · ' + esc(r.by) + '</span>' + (chips ? '<span class="r__f">' + chips + '</span>' : "") + '</button></li>';
    }).join("");
    renderReport();
    renderForms();
  }
  function renderForms() {
    var el = $("forms"); if (!el) return;
    el.innerHTML = D.FORMS.map(function (f) {
      return '<li><span class="fm__n">' + esc(f.name) + '</span><span class="fm__m">' + f.fields + ' fields · ' + (f.rules ? f.rules + " rule" + (f.rules > 1 ? "s" : "") : "no rules") + '</span>' + (f.demo ? '<span class="chip chip--ink">In this demo</span>' : "") + '</li>';
    }).join("") + '<li><button type="button" class="fm__new" data-ctoast="Building a form isn\'t part of this demo. Each form sets its fields, the questions asked at the end, and the facility\'s rules.">+ New visit form</button></li>';
  }
  function renderReport() {
    var r = G.reports.filter(function (x) { return x.id === G.selected; })[0];
    var el = $("report");
    if (!r) { el.innerHTML = '<div class="rep__empty"><b>Reports land here.</b>Do a visit on Rehema\'s phone. It shows up once the phone reaches a signal.</div>'; return; }
    if (!r.fields) {
      el.innerHTML = '<p class="rep__kind"><span class="chip">' + esc(r.type) + '</span></p><h2 class="rep__head">' + esc(r.patient) + '</h2><p class="rep__meta">By ' + esc(r.by) + ' · received ' + esc(r.time) + '</p>' +
        '<div class="rep__empty" style="margin-top:40px"><b>From earlier today.</b>Do a visit on Rehema\'s phone to see a full report arrive.</div>';
      return;
    }
    var p = pat(r.pid), tpl = tplOf(p);
    var html = '<p class="rep__kind"><span class="chip">' + esc(r.type) + '</span>' + (r.byHand ? '<span class="chip">Filled by hand</span>' : '<span class="chip chip--staff">Filled by voice, checked by ' + esc(D.WORKER.first) + '</span>') + '</p>' +
      '<h2 class="rep__head">' + esc(r.patient) + '</h2><p class="rep__meta">Visited ' + esc(r.doneAt) + ' by ' + esc(r.by) + ' · received ' + esc(r.time) + ' · ' + r.changed + ' of ' + r.total + ' fields fixed by her</p>';
    r.flags.forEach(function (f) {
      var u = f.kind === "urgent";
      html += '<div class="rep__alert' + (u ? "" : " rep__alert--soft") + '"><b>' + esc(f.text) + '</b><p>' + (u ? "Rehema referred them on the visit. Expect them today." : "No action needed on the visit. For the clinician to look at.") + '</p></div>';
    });
    if (r.note) html += '<div class="rep__alert rep__alert--soft"><b>Sync note</b><p>' + esc(r.note) + '</p></div>';
    tpl.sections.forEach(function (s) {
      html += '<div class="rep__sec"><h3>' + esc(s.title) + '</h3><div class="rep__grid">' + s.fields.map(function (f) {
        var v = r.fields[f.id];
        if (!v) return '<div class="rf"><span class="rf__k">' + esc(f.label) + '</span><p class="rf__v" style="color:var(--faint);font-weight:400">Not recorded</p></div>';
        var n = [];
        if (v.from) n.push(esc(v.who) + ': “' + esc(v.quote) + '”' + (v.also ? " · " + esc(v.also) : ""));
        else if (v.reported) n.push("Said by the patient, as Rehema relayed it");
        if (v.was) n.push('Was <s>' + esc(v.was) + '</s>, ' + (v.spoken ? "corrected out loud" : v.st === "asked" || v.fixed ? "fixed when asked at the end" : "changed at review"));
        else if (v.st === "asked") n.push("Added when asked at the end");
        else if (v.st === "changed") n.push("Changed at review");
        if (v.st === "skipped") n.push("Not checked on the visit");
        var red = (f.id === "b_temp" && parseFloat(v.v) >= 37.5) || (f.id === "b_feed" && v.v === "Poorly") || (f.id === "b_danger" && v.v !== "None");
        var amb = /^bp/.test(f.id) && r.flags.some(function (x) { return x.kind === "review"; }) && (+String(v.v).split("/")[0] >= 140);
        return '<div class="rf' + (red ? " rf--red" : amb ? " rf--flag" : "") + '"><span class="rf__k">' + esc(f.label) + '</span><p class="rf__v">' + esc(v.v) + (f.unit && f.kind !== "text" && v.st !== "skipped" ? " " + esc(f.unit) : "") + '</p>' + (n.length ? '<p class="rf__n">' + n.join(" · ") + '</p>' : "") + '</div>';
      }).join("") + '</div></div>';
    });
    if (r.notes && r.notes.length) html += '<div class="rep__sec"><h3>Notes from the conversation</h3>' + r.notes.map(function (n) { return '<div class="rf" style="margin-bottom:8px"><p class="rf__v" style="font-weight:500">' + esc(n.text) + '</p><p class="rf__n">' + esc(n.who.split(",")[0]) + ': “' + esc(n.quote) + '”</p></div>'; }).join("") + '</div>';
    html += '<p class="rep__foot">' + IC.info.replace("<svg", '<svg width="14" height="14"') + (r.byHand ? "Typed in by the health worker." : "Filled from the conversation and checked by Rehema. The recording was deleted on her phone when she submitted; only this form was sent.") + '</p>';
    el.innerHTML = html;
  }

  /* ---------- Try a visit ---------- */
  function renderTry() {
    $("try").innerHTML = D.ORDER.map(function (id) {
      var v = D.V[id];
      return '<button type="button" data-try="' + id + '" aria-pressed="' + (G.armed === id ? "true" : "false") + '"><b>' + v.n + '</b>' + esc(v.title) + '</button>';
    }).join("") ;
    var blurb = G.armed ? D.V[G.armed].blurb + (D.V[G.armed].startAt === "sync" ? "" : " Then tap Start visit on the phone.") : "Pick one, or tap a patient on the phone. Joyce plays visit 1, Mzee plays visit 4.";
    var b = document.querySelector(".try__blurb");
    if (!b) { b = document.createElement("p"); b.className = "try__blurb"; $("try").parentNode.appendChild(b); }
    b.textContent = blurb;
  }
  function arm(id) {
    var v = D.V[id];
    G.token++; syncing = false;
    stopVisit(); V = null;
    G.armed = id;
    if (v.startAt === "sync") {
      G.signal = "weak";
      G.status.joyce = "done"; G.status.mzee = "done";
      G.queue = [
        { id: "qj", pid: "joyce", label: "Joyce Nduta and baby", type: "Postnatal home visit", fields: scriptedFields("clean"), flags: [], changed: 0, total: 13, state: "waiting", pct: 0, doneAt: "10:20" },
        { id: "qm", pid: "mzee", label: "Mzee Josephat Kiprono", type: "Chronic care visit", fields: JSON.parse(JSON.stringify(D.QUEUED_MZEE)), flags: [{ kind: "review", text: "Flag for the clinic: BP above his target twice" }], changed: 1, total: 10, state: "waiting", pct: 0, doneAt: "11:05", failAt: 60, conflict: true }
      ];
      G.clock = 11 * 60 + 40;
      go("sync");
      setTimeout(sendQueue, 900 / speed);
    } else {
      G.signal = v.signal;
      if (G.status[v.patient] === "done") G.status[v.patient] = "next";
      go("profile", { pid: v.patient });
    }
  }

  /* ---------- Views on small screens ---------- */
  function setView(v) {
    $("vk").dataset.view = v; $("stage").scrollTop = 0;
    document.querySelectorAll(".switch [data-view]").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.view === v ? "true" : "false"); if (b.dataset.view === v) b.classList.remove("ping"); });
  }
  function pingClinic() { var b = document.querySelector('.switch [data-view="clinic"]'); if (b && $("vk").dataset.view !== "clinic") b.classList.add("ping"); }

  var toastTimer = null;
  function toast(t) {
    var old = document.querySelector(".toast"); if (old) old.remove();
    var el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); el.textContent = t;
    document.querySelector(".phone__screen").appendChild(el);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.remove(); }, 3200);
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, [data-open]");
    if (!t) return;
    var d = t.dataset;
    if (d.rtab) { if (V) { V.tab = d.rtab; refreshRecord(); if (d.rtab === "chat") $("app").scrollTop = $("app").scrollHeight; } }
    else if (d.go) { if (d.go === "today" && G.route.name === "review" && V && !V.ended) { stopVisit(); V = null; } go(d.go); }
    else if (d.open) go("profile", { pid: d.open });
    else if (d.consent) { if (!G.armed || D.V[G.armed].patient !== d.consent) G.armed = d.vid; go("consent", { pid: d.consent }); }
    else if (d.record) startVisit(d.record, G.armed && D.V[G.armed].patient === d.record ? G.armed : (d.record === "joyce" ? "clean" : "correct"));
    else if (d.byhand) { stopVisit(); V = { pid: d.byhand, vid: null, token: 1, t: 0, fields: {}, holds: [], answers: {}, byHand: true, ended: false, referred: false, chat: [], notes: [], listen: null, tab: "form" }; go("review"); }
    else if (d.gvoice != null) gVoice();
    else if (d.gopt != null) gApply({ opt: +d.gopt });
    else if (d.gtype != null) { V.gTyping = true; render(); var gi = $("edit-in"); if (gi) gi.focus(); }
    else if (d.gsave != null) { var gv = $("edit-in") && String($("edit-in").value).trim(); if (gv) gApply({ v: gv, typed: true }); }
    else if (d.gskip != null) gApply({ skip: true });
    else if (d.ok) { V.fields[d.ok].st = "checked"; G.route.edit = null; render(); }
    else if (d.edit) { G.route.edit = d.edit; render(); var i = $("edit-in"); if (i) { i.focus(); i.scrollIntoView({ block: "center" }); } }
    else if (d.save) { saveEdit(d.save); }
    else if (d.skipf) { V.fields[d.skipf] = { v: "Not checked", heard: "", c: 1, st: "skipped", at: V.t }; render(); }
    else if (d.hear) sayOnce(d.hear);
    else if (d.refer != null) { V.referred = true; render(); toast("Referral ready. It sends first."); }
    else if (t.hasAttribute("data-submit")) submitVisit();
    else if (d.retry) { var q = G.queue.filter(function (x) { return x.id === d.retry; })[0]; q.state = "retry"; q.pct = 0; render(); sendQueue(); }
    else if (d.conflict) go("conflict", { qid: d.conflict });
    else if (d.resolve) {
      var qq = G.queue.filter(function (x) { return x.id === G.route.qid; })[0];
      qq.resolved = d.resolve; qq.state = "retry"; qq.pct = 60;
      if (d.resolve === "clinic") { qq.fields.pills = { v: "Refilled at the clinic, 11 January", c: 1, st: "changed", was: qq.fields.pills.v }; }
      go("sync"); sendQueue();
    }
    else if (d.report) { G.selected = d.report; G.reports.forEach(function (r) { r.fresh = false; }); renderClinic(false); }
    else if (d.try) arm(d.try);
    else if (d.view) setView(d.view);
    else if (d.toast) toast(d.toast);
    else if (d.ctoast) { var r0 = $("report"); var n0 = document.createElement("p"); n0.className = "rep__alert rep__alert--soft"; n0.innerHTML = "<b>Visit forms</b><p>" + esc(d.ctoast) + "</p>"; r0.prepend(n0); setTimeout(function () { n0.remove(); }, 4000); }
    else if (t.id === "btn-recpause" && V) { V.paused = !V.paused; if (window.speechSynthesis) try { V.paused ? window.speechSynthesis.pause() : window.speechSynthesis.resume(); } catch (x) {} refreshRecord(); }
    else if (t.id === "btn-recdone" && V) { V.token++; if (window.speechSynthesis) window.speechSynthesis.cancel(); wave(false); V.finished = true; enterGaps(); }
    else if (t.hasAttribute("data-reset")) { G.token++; stopVisit(); fresh(); render(); renderClinic(false); }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "edit-in") { var b = document.querySelector("[data-save]"); if (b) b.click(); } });
  function saveEdit(id) {
    var inp = $("edit-in"); if (!inp) return;
    var val = String(inp.value).trim();
    if (!val) { inp.focus(); return; }
    var old = V.fields[id];
    V.fields[id] = { v: val, heard: old ? old.heard : "", c: 1, at: old ? old.at : V.t, st: "changed", was: old && old.v !== val ? old.v : (old ? old.was : null), reported: old ? old.reported : false };
    if (old && old.v === val) V.fields[id].st = "checked";
    G.route.edit = null; render();
  }

  var bs = $("btn-sound");
  function drawSound() { bs.setAttribute("aria-pressed", sound ? "true" : "false"); bs.textContent = sound ? "Sound on" : "Sound off"; }
  if (!window.speechSynthesis) { bs.disabled = true; bs.textContent = "No browser voice"; } else drawSound();
  bs.addEventListener("click", function () { sound = !sound; drawSound(); if (!sound && window.speechSynthesis) window.speechSynthesis.cancel(); });
  $("btn-speed").addEventListener("click", function () { speed = speed === 1 ? 2 : 1; this.textContent = speed + "×"; });

  setInterval(function () {
    if (V && !V.ended && G.route.name === "record") { var el = $("rectime"); if (el) el.textContent = fmt(V.t); }
    renderBar();
  }, 250);

  document.querySelectorAll("[data-mark]").forEach(function (el) { el.innerHTML = MARK; });
  fresh(); render(); renderClinic(false);
  if (window.matchMedia && window.matchMedia("(max-width: 1239px)").matches) setView("phone");
})();
