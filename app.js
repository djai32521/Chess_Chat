/* 수다 체스 — Google AI Studio(Gemini API) + 자체 체스 엔진
 * 32개 기물마다 이름·성격·말버릇이 있고, 수를 둘 때마다 기물이 떠들며, 아무 기물에게나 말을 걸 수 있습니다.
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다(키가 없으면 기본 대사, ?demo는 Gemini 예시 대사). */
import { Game, make, san, fromSan, fen, evaluate, inCheck, attacked, colorOf, sqName, bestMove, searchScore } from "./engine.js";

const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const Q = new URLSearchParams(location.search);
const DEMO = Q.has("demo");
const { PERSONAS, STYLE, EVENT, DEMO_AI, DEMO_EPILOGUE } = window.PIECES;
const state = {
  lang: Q.get("lang") || localStorage.getItem("chesschat.lang") || "ko",
  key: localStorage.getItem("chesschat.key") || "",
  model: localStorage.getItem("chesschat.model") || "gemini-4-neon",
  sound: localStorage.getItem("chesschat.sound") !== "off",
  banterAI: localStorage.getItem("chesschat.banter") !== "off",
  mode: "ai", level: 2, human: "w", three: false,
};
const t = (k, v = {}) => String(I18N[state.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2800); }
function pop(msg) { const el = $("#pop"); el.textContent = msg; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); }

/* ---------- 기물 정보 ---------- */
const GLYPH = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
const glyph = (p) => GLYPH[p.toUpperCase()] + "\uFE0E";
const per = (id) => PERSONAS[id];
const L = () => (state.lang === "ko" ? 0 : 1);
const pname = (id) => per(id).name[L()];
const fill = (s, id, v = {}) => s.replace(/\{(\w+)\}/g, (_, x) => (x === "tic" ? per(id).tic[L()] : x === "name" ? pname(id) : x === "trait" ? per(id).trait[L()] : v[x] ?? ""));
const typeOf = (id) => id[1];
const sideOf = (id) => id[0];

/* ---------- 게임 상태 ---------- */
const G = new Game();
let ids = [], idHist = [], sel = -1, chatId = null, last = null, over = false, busy = false;
const stats = { caps: {}, moves: 0, lost: { w: [], b: [] } };
function initIds() {
  ids = Array(64).fill(null);
  const F = "abcdefgh", back = "RNBQKBNR";
  for (let f = 0; f < 8; f++) {
    const T = back[f], suf = T === "K" || T === "Q" ? "" : F[f];
    ids[f] = "w" + T + suf; ids[8 + f] = "wP" + F[f]; ids[48 + f] = "bP" + F[f]; ids[56 + f] = "b" + T + suf;
  }
}
const sqOf = (id) => ids.indexOf(id);

/* ---------- Gemini ---------- */
async function gemini(text, schema, temperature = 0.9) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": state.key }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(out) : out;
}
const MOODS = ["happy", "nervous", "proud", "angry", "sleepy", "thoughtful"];
const CHAT_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING", description: "기물의 성격·말버릇을 살린 1~3문장 대답" },
    mood: { type: "STRING", enum: MOODS },
    move: { type: "STRING", description: "추천하는 이 기물의 수(제공된 합법 수 목록의 SAN 중 하나) 또는 빈 문자열" },
  },
  required: ["reply", "mood", "move"],
};
const BANTER_SCHEMA = {
  type: "OBJECT",
  properties: { lines: { type: "ARRAY", minItems: 1, maxItems: 3, items: { type: "OBJECT", properties: { id: { type: "STRING" }, text: { type: "STRING" } }, required: ["id", "text"] } } },
  required: ["lines"],
};
const EPI_SCHEMA = {
  type: "OBJECT",
  properties: {
    headline: { type: "STRING", description: "대국을 한 문장으로 요약한 기사 제목" },
    mvp: { type: "STRING", description: "MVP 기물 id" },
    interviews: { type: "ARRAY", minItems: 3, maxItems: 4, items: { type: "OBJECT", properties: { id: { type: "STRING" }, text: { type: "STRING" } }, required: ["id", "text"] } },
  },
  required: ["headline", "mvp", "interviews"],
};
const langName = () => (state.lang === "ko" ? "한국어" : "English");
const personaLine = (id) => `${id}: ${pname(id)} — ${per(id).trait[L()]} (말버릇: "${per(id).tic[L()]}")`;
const recent = () => G.hist.slice(-8).map((h) => h.san).join(" ") || "(none)";

/* ---------- 효과음 ---------- */
let AC = null;
function beep(notes, type = "triangle", vol = 0.16) {
  if (!state.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    let tt = AC.currentTime;
    for (const [f, d] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + d);
      o.connect(g).connect(AC.destination); o.start(tt); o.stop(tt + d); tt += d * 0.75;
    }
  } catch {}
}
const sfx = {
  move: () => beep([[520, 0.07]], "square", 0.08), cap: () => beep([[300, 0.08], [200, 0.14]], "sawtooth", 0.1),
  check: () => beep([[880, 0.1], [660, 0.1], [880, 0.16]]), talk: () => beep([[700 + Math.random() * 300, 0.05], [900 + Math.random() * 200, 0.05]], "sine", 0.06),
  win: () => beep([[523, 0.12], [659, 0.12], [784, 0.12], [1046, 0.3]]), lose: () => beep([[440, 0.2], [349, 0.2], [262, 0.4]]),
};

/* ---------- 보드 렌더 ---------- */
const board = $("#board");
const order = []; for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) order.push(r * 8 + f);
board.innerHTML = order.map((sq) => `<div class="sq ${((sq >> 3) + (sq & 7)) % 2 ? "l" : "d"}" data-sq="${sq}"></div>`).join("");
const cell = (sq) => board.children[order.indexOf(sq)];
function render(hop = -1) {
  const b = G.s.b;
  const targets = sel >= 0 ? G.moves().filter((m) => m.from === sel) : [];
  const chk = inCheck(G.s) ? b.indexOf(G.s.turn === "w" ? "K" : "k") : -1;
  for (const sq of order) {
    const el = cell(sq), p = b[sq], tg = targets.find((m) => m.to === sq);
    el.className = `sq ${((sq >> 3) + (sq & 7)) % 2 ? "l" : "d"}${sq === sel ? " sel" : ""}${tg ? " dot" + (tg.capture ? " cap" : "") : ""}${last && (last.from === sq || last.to === sq) ? " last" : ""}${sq === chk ? " chk" : ""}${chatId && ids[sq] === chatId ? " talk" : ""}`;
    const co = ((sq & 7) === 0 ? `<span class="co r">${(sq >> 3) + 1}</span>` : "") + ((sq >> 3) === 0 ? `<span class="co f">${"abcdefgh"[sq & 7]}</span>` : "");
    el.innerHTML = co + (p ? `<span class="pc ${colorOf(p)}${sq === hop ? " hop" : ""}" title="${esc(ids[sq] ? pname(ids[sq]) : "")}">${glyph(p)}</span>` : "");
  }
  const tn = $("#turn");
  tn.style.setProperty("--c", G.s.turn === "w" ? "#fffdf6" : "#1f1d1a");
  tn.textContent = over ? "—" : busy ? t("aiThinking") : (state.mode === "ai" && G.s.turn === state.human ? t("youW") : t(G.s.turn === "w" ? "turnW" : "turnB")) + (chk >= 0 ? " · " + t("check") : "");
  tn.classList.toggle("chk", chk >= 0);
  const ev = evaluate(G.s); $("#evalFill").style.width = Math.max(4, Math.min(96, 50 + ev / 18)) + "%";
  const capHtml = (arr, c) => arr.map((id) => `<span class="${c}">${glyph(typeOf(id))}</span>`).join("");
  $("#capsB").innerHTML = capHtml(stats.lost.w, "w"); $("#capsW").innerHTML = capHtml(stats.lost.b, "b");
  $("#undoBtn").disabled = !G.hist.length || busy;
}

/* ---------- 말풍선 + 대화 기록 ---------- */
const bubbles = $("#bubbles");
function say(id, text, { sq = sqOf(id), src = "" } = {}) {
  if (!id || !text) return;
  sfx.talk();
  const el = cell(sq >= 0 ? sq : 0), r = el.getBoundingClientRect();
  const bub = document.createElement("div");
  bub.className = "bub " + sideOf(id);
  bub.innerHTML = `<b>${esc(pname(id))}</b>${esc(text)}`;
  bub.style.left = r.left + r.width / 2 + scrollX + "px"; bub.style.top = r.top + scrollY + 4 + "px";
  bubbles.append(bub);
  while (bubbles.children.length > 2) bubbles.firstChild.remove();
  setTimeout(() => bub.classList.add("out"), 3800); setTimeout(() => bub.remove(), 4300);
  logMsg({ id, text, cls: "talk", src });
}
function logMsg({ id = null, text, cls = "", src = "", move = null }) {
  const log = $("#log"), d = document.createElement("div");
  if (cls === "me") { d.className = "msg me"; d.textContent = text; }
  else if (cls === "sys") { d.className = "msg sys"; d.textContent = text; }
  else {
    d.className = "msg pc-msg " + cls;
    const p = G.s.b[sqOf(id)] || typeOf(id);
    d.innerHTML = `<span class="nm"><span class="gl">${glyph(p)}</span>${esc(pname(id))}${src ? `<span class="src">${esc(src)}</span>` : ""}</span>${esc(text)}`;
    if (move) {
      const b = document.createElement("button"); b.className = "primary mv"; b.textContent = t("playMove") + " " + move;
      b.onclick = () => { const m = fromSan(G.s, move); if (m && canHumanMove()) { b.disabled = true; doMove(m); } else toast(t("illegal")); };
      d.append(document.createElement("br"), b);
    }
  }
  log.append(d); log.scrollTop = log.scrollHeight;
  while (log.children.length > 80) log.firstChild.remove();
}

/* ---------- 대화 상대 ---------- */
function setChat(id) {
  chatId = id;
  const p = G.s.b[sqOf(id)] || typeOf(id), side = sideOf(id);
  const ava = $("#whoAva"); ava.textContent = glyph(p); ava.className = "ava " + side;
  $("#whoName").textContent = pname(id);
  const tr = $("#whoTrait"); tr.removeAttribute("data-i18n"); tr.textContent = per(id).trait[L()];
  const tag = $("#whoSide"); const foe = state.mode === "ai" && side !== state.human;
  tag.textContent = foe ? t("foe") : t("ally"); tag.className = "tag" + (foe ? " foe" : "");
  render();
}
const canHumanMove = () => !over && !busy && (state.mode === "2p" || G.s.turn === state.human);

/* ---------- 오프라인(기본) 대답 ---------- */
function pieceBest(sq) {
  const ms = G.moves().filter((m) => m.from === sq && (!m.promo || m.promo.toUpperCase() === "Q"));
  if (!ms.length) return null;
  let best = null, bv = -Infinity;
  const center = (q) => 7 - Math.abs(3.5 - (q & 7)) - Math.abs(3.5 - (q >> 3));
  const fwd = (m) => (G.s.turn === "w" ? 1 : -1) * ((m.to >> 3) - (m.from >> 3));
  for (const m of ms) { const v = -searchScore(make(G.s, m), 2) + center(m.to) * 3 + fwd(m) * 4; if (v > bv) { bv = v; best = m; } }
  return san(G.s, best);
}
function weakness(side) {
  const them = side === "w" ? "b" : "w", b = G.s.b;
  for (let sq = 0; sq < 64; sq++) if (b[sq] && colorOf(b[sq]) === them && b[sq].toUpperCase() !== "K" && attacked(b, sq, side) && !attacked(b, sq, them)) return { id: ids[sq], sq: sqName(sq) };
  return null;
}
function classify(text) {
  const s = text.toLowerCase();
  if (/어디|추천|수\b|뭘 둘|move|where|best|go\b|hint/.test(s)) return "advice";
  if (/기분|어때|느낌|feel|mood|how are/.test(s)) return "mood";
  if (/누구|이름|소개|who|name/.test(s)) return "who";
  if (/약점|weak|노려|target/.test(s)) return "weak";
  return "chat";
}
function offlineReply(id, text) {
  const lang = state.lang, kind = classify(text), sq = sqOf(id), side = sideOf(id);
  const st = STYLE[lang][per(id).style], ev = EVENT[lang];
  const foe = state.mode === "ai" && side !== state.human;
  const evalStr = (() => { const v = evaluate(G.s) * (side === "w" ? 1 : -1); return (v >= 0 ? "+" : "") + (v / 100).toFixed(1); })();
  if (foe && kind !== "who") return { text: DEMO ? fill(DEMO_AI[lang].enemy, id) : fill(pick(ev.enemy), id) };
  if (kind === "advice") {
    if (side !== G.s.turn) return { text: fill(pick(st.chat), id) };
    const mv = pieceBest(sq);
    if (!mv) return { text: fill(pick(ev.stuck), id) };
    return { text: DEMO ? fill(DEMO_AI[lang].advice, id, { move: mv }) : fill(pick(ev.advice), id, { move: mv }), move: mv };
  }
  if (kind === "mood") return { text: DEMO ? fill(DEMO_AI[lang].mood, id, { eval: evalStr }) : fill(pick(st.mood), id) };
  if (kind === "who") return { text: fill(pick(st.hello), id) + " — " + per(id).trait[L()] };
  if (kind === "weak") {
    const w = weakness(side);
    if (w) return { text: (lang === "ko" ? `저기 ${w.sq}의 ${pname(w.id)}, 아무도 안 지키고 있어! 노려 보자. ` : `Look — ${pname(w.id)} on ${w.sq} is undefended! Let's go for it. `) + per(id).tic[L()] };
    return { text: lang === "ko" ? `지금은 빈틈이 안 보여. 기물을 중앙으로 모으면서 기회를 기다리자. ${per(id).tic[0]}` : `No obvious hole right now. Centralize and wait for a chance. ${per(id).tic[1]}` };
  }
  return { text: DEMO ? fill(DEMO_AI[lang].chat, id) : fill(pick(st.chat), id) };
}

/* ---------- 대화 보내기 ---------- */
async function sendChat(text) {
  text = text.trim(); if (!text) return;
  if (!chatId) { toast(t("pickPiece")); return; }
  const id = chatId;
  logMsg({ text, cls: "me" });
  if (state.key && !DEMO) {
    const sq = sqOf(id), side = sideOf(id);
    const myMoves = sq >= 0 && side === G.s.turn ? G.moves().filter((m) => m.from === sq).map((m) => san(G.s, m)) : [];
    const thinking = document.createElement("div"); thinking.className = "msg sys"; thinking.textContent = pname(id) + " · " + t("thinking"); $("#log").append(thinking);
    try {
      const r = await gemini(`당신은 체스 기물 캐릭터입니다. 성격과 말버릇을 살려 ${langName()}로 1~3문장으로 대답하세요.
- 나: ${personaLine(id)} / 진영: ${side === "w" ? "백(상아 왕국)" : "흑(흑요석 군단)"} / 위치: ${sq >= 0 ? sqName(sq) : "잡힘(판 밖)"}
- 대화 상대(플레이어)의 진영: ${state.mode === "ai" ? (state.human === "w" ? "백" : "흑") : "양쪽(2인 모드)"}. 적 진영 플레이어에게는 작전을 숨기고 놀리듯 대답.
- 현재 FEN: ${fenNow()} / 최근 수: ${recent()} / 형세(백 기준 센티폰): ${evaluate(G.s)}
- 이 기물의 합법 수(SAN): ${myMoves.join(", ") || "(없음)"}
- 수를 물으면 위 목록에서 하나를 골라 move에 넣고 이유를 짧게 설명. 아니면 move는 빈 문자열.
플레이어의 말: "${text}"`, CHAT_SCHEMA, 0.9);
      thinking.remove();
      const mv = r.move && myMoves.includes(r.move) && canHumanMove() && side === (state.mode === "ai" ? state.human : G.s.turn) ? r.move : null;
      logMsg({ id, text: r.reply, src: t("srcAI"), move: mv }); sfx.talk();
      return;
    } catch (e) { thinking.remove(); toast(t("fail") + ": " + e.message); }
  } else if (!DEMO) toast(t("needKey"));
  const r = offlineReply(id, text);
  const mv = r.move && canHumanMove() && sideOf(id) === G.s.turn ? r.move : null;
  logMsg({ id, text: r.text, src: DEMO ? t("srcDemo") : t("srcBasic"), move: mv }); sfx.talk();
}
const fenNow = () => fen(G.s);

/* ---------- 수 두기 ---------- */
function doMove(m) {
  if (m.promo && m.promo.toUpperCase() !== "Q") m = G.moves().find((x) => x.from === m.from && x.to === m.to && x.promo?.toUpperCase() === "Q") || m;
  const mover = ids[m.from], capSq = m.ep ? m.to + (G.s.turn === "w" ? -8 : 8) : m.to, victim = m.capture ? ids[capSq] : null;
  idHist.push(ids.slice());
  ids[capSq] = null; ids[m.to] = mover; ids[m.from] = null;
  if (m.castle) { const home = G.s.turn === "w" ? 0 : 56; if (m.castle === "K") { ids[home + 5] = ids[home + 7]; ids[home + 7] = null; } else { ids[home + 3] = ids[home]; ids[home] = null; } }
  const notation = G.play(m);
  last = m; sel = -1; stats.moves++;
  if (victim) { stats.caps[mover] = (stats.caps[mover] || 0) + 1; stats.lost[sideOf(victim)].push(victim); }
  const st = G.status();
  if (st.check || st.reason === "mate") sfx.check(); else if (victim) sfx.cap(); else sfx.move();
  if (m.promo) pop(t("promoted"));
  render(m.to);
  const ev = { mover, victim, capSq, to: m.to, san: notation, check: !!st.check || st.reason === "mate", promo: !!m.promo, castle: !!m.castle, side: sideOf(mover) };
  banter(ev);
  if (st.over) { setTimeout(() => endGame(st), 1400); return; }
  if (state.mode === "ai" && G.s.turn !== state.human) aiTurn();
}
function aiTurn() {
  busy = true; render();
  setTimeout(() => {
    const r = bestMove(G.s, state.level);
    busy = false;
    if (r?.move) doMove(r.move); else render();
  }, 650);
}

/* ---------- 수다(배너) ---------- */
let pendingEvents = [];
function offlineBanter(ev) {
  const lang = state.lang, E = EVENT[lang], out = [];
  const mover = ev.mover, st = STYLE[lang][per(mover).style];
  if (ev.promo) out.push({ id: mover, text: fill(pick(E.promote), mover) });
  else if (ev.castle) out.push({ id: mover, text: fill(pick(E.castle), mover) });
  else if (ev.victim) out.push({ id: mover, text: fill(pick(E.capture), mover, { who: pname(ev.victim) }) });
  else if (ev.check) out.push({ id: mover, text: fill(pick(E.check), mover) });
  else out.push({ id: mover, text: fill(pick(st.move), mover, { sq: sqName(ev.to) }) });
  if (ev.victim) out.push({ id: ev.victim, text: fill(pick(E.captured), ev.victim, { who: pname(mover) }), sq: ev.capSq });
  else if (ev.check) { const k = ev.side === "w" ? "bK" : "wK"; out.push({ id: k, text: fill(pick(E.checked), k) }); }
  return out;
}
function banter(ev) {
  const useAI = state.key && state.banterAI && !DEMO;
  if (!useAI) {
    offlineBanter(ev).forEach((l, k) => setTimeout(() => say(l.id, l.text, { sq: l.sq ?? sqOf(l.id), src: DEMO ? t("srcDemo") : "" }), k * 900));
    return;
  }
  pendingEvents.push(ev);
  // AI 대국이면 상대 수까지 모아서 한 번에 요청(요청 수 절약)
  if (state.mode === "ai" && ev.side === state.human && !G.status().over) return;
  const evs = pendingEvents; pendingEvents = [];
  const who = [...new Set(evs.flatMap((e) => [e.mover, e.victim, e.check ? (e.side === "w" ? "bK" : "wK") : null]).filter(Boolean))];
  gemini(`체스 기물 캐릭터들의 짧은 수다를 ${langName()}로 쓰세요. 각 대사는 40자(영어 90자) 이내, 성격과 말버릇을 살리고 방금 일어난 일에 반응.
등장 가능 기물:
${who.map(personaLine).join("\n")}
방금 일어난 일: ${evs.map((e) => `${pname(e.mover)}(${e.mover}) ${e.san}${e.victim ? `, ${pname(e.victim)}(${e.victim}) 잡힘` : ""}${e.check ? ", 체크" : ""}${e.promo ? ", 승급" : ""}${e.castle ? ", 캐슬링" : ""}`).join(" / ")}
최근 수: ${recent()} / 형세(백 기준): ${evaluate(G.s)}
lines의 id는 위 목록의 id만 사용.`, BANTER_SCHEMA, 1.0)
    .then((r) => r.lines.filter((l) => PERSONAS[l.id]).slice(0, 3).forEach((l, k) => setTimeout(() => { const e = evs.find((x) => x.victim === l.id); say(l.id, l.text, { sq: sqOf(l.id) >= 0 ? sqOf(l.id) : e?.capSq ?? 0, src: t("srcAI") }); }, k * 900)))
    .catch((e) => { toast(t("fail") + ": " + e.message); evs.slice(-1).forEach((ev) => offlineBanter(ev).forEach((l, k) => setTimeout(() => say(l.id, l.text, { sq: l.sq ?? sqOf(l.id) }), k * 900))); });
}

/* ---------- 클릭 ---------- */
board.addEventListener("click", (e) => {
  const el = e.target.closest(".sq"); if (!el) return;
  clickSq(+el.dataset.sq);
});
function clickSq(sq) {
  if (over) return;
  const p = G.s.b[sq];
  if (sel >= 0) {
    const m = G.moves().find((x) => x.from === sel && x.to === sq && (!x.promo || x.promo.toUpperCase() === "Q"));
    if (m) { if (canHumanMove()) doMove(m); return; }
  }
  if (p) {
    if (ids[sq] !== chatId) { setChat(ids[sq]); const st = STYLE[state.lang][per(ids[sq]).style]; logMsg({ id: ids[sq], text: fill(pick(st.hello), ids[sq]), src: DEMO ? t("srcDemo") : "" }); }
    if (colorOf(p) === G.s.turn && canHumanMove()) { sel = sq === sel ? -1 : sq; beep([[660, 0.04]], "sine", 0.05); }
    else { sel = -1; if (state.mode === "ai" && colorOf(p) === state.human && !canHumanMove()) toast(t("notYours")); }
  } else { if (sel >= 0) toast(t("illegal")); sel = -1; }
  render();
}

/* ---------- 추천 수 ---------- */
function hint() {
  if (!canHumanMove()) return;
  const r = bestMove(G.s, 2); if (!r?.move) return;
  const notation = san(G.s, r.move), id = ids[r.move.from];
  sel = r.move.from; setChat(id);
  pop(t("hintPop", { m: notation }));
  const text = DEMO ? fill(DEMO_AI[state.lang].advice, id, { move: notation }) : fill(pick(EVENT[state.lang].advice), id, { move: notation });
  logMsg({ id, text, src: DEMO ? t("srcDemo") : t("srcBasic"), move: notation });
  render();
}

/* ---------- 종료 + 후일담 ---------- */
let lastStatus = null;
function endGame(st) {
  over = true; lastStatus = st; render();
  const human = state.human, winSide = st.result === "1-0" ? "w" : st.result === "0-1" ? "b" : null;
  $("#endReason").textContent = t(st.reason === "mate" ? "mate" : st.reason);
  $("#endTitle").textContent = winSide ? t(winSide === "w" ? "whiteWins" : "blackWins") : t("draw");
  const mvp = mvpId(winSide || "w");
  $("#endKpis").innerHTML = [[t("moves"), Math.ceil(stats.moves / 2)], [t("caps"), `${stats.lost.b.length} : ${stats.lost.w.length}`], [t("mvp"), pname(mvp)]].map(([a, b]) => `<div class="kpi"><span>${a}</span><b>${esc(b)}</b></div>`).join("");
  const ep = $("#epilogue"); ep.className = "muted"; ep.innerHTML = t("epEmpty");
  $("#endScr").hidden = false;
  if (state.mode === "2p" || winSide === human) sfx.win(); else if (winSide) sfx.lose();
  const E = EVENT[state.lang];
  if (winSide) { const k = winSide + "K"; say(k, fill(pick(E.win), k)); }
}
function mvpId(side) {
  const c = Object.entries(stats.caps).filter(([id]) => sideOf(id) === side).sort((a, b) => b[1] - a[1]);
  return c[0]?.[0] || side + "Q";
}
async function epilogue() {
  const st = lastStatus || G.status(), winSide = st.result === "1-0" ? "w" : st.result === "0-1" ? "b" : null;
  const box = $("#epilogue"), btn = $("#epBtn");
  const mvp = mvpId(winSide || "w"), lost = [...stats.lost.w, ...stats.lost.b];
  const cast = [mvp, lost[lost.length - 1] || (winSide === "w" ? "bK" : "wK"), winSide === "b" ? "wK" : "bK"].filter((x, i, a) => x && a.indexOf(x) === i);
  const show = (headline, mvpI, list) => {
    box.className = "";
    box.innerHTML = `<p><b>📰 ${esc(headline)}</b></p><p>🏅 ${t("mvp")}: <b>${esc(pname(PERSONAS[mvpI] ? mvpI : mvp))}</b></p>` +
      list.filter((x) => PERSONAS[x.id]).map((x) => `<p><span class="gl">${glyph(typeOf(x.id))}</span><b>${esc(pname(x.id))}</b> — “${esc(x.text)}”</p>`).join("");
  };
  if (DEMO || !state.key) {
    if (!DEMO) toast(t("needKey"));
    const D = DEMO_EPILOGUE[state.lang];
    show(D.headline, mvp, cast.map((id, k) => ({ id, text: D.quotes[k % D.quotes.length] })));
    return;
  }
  btn.disabled = true; box.className = "muted"; box.textContent = t("thinking");
  try {
    const r = await gemini(`체스 대국이 끝났습니다. 기물 캐릭터들의 짧은 후일담 인터뷰를 ${langName()}로 쓰세요(각 1~2문장, 성격·말버릇 반영, 실제 기보 내용 언급).
결과: ${st.result} (${st.reason}) / 기보: ${G.hist.map((h) => h.san).join(" ")}
잡은 수: ${JSON.stringify(stats.caps)} / 잡힌 기물: ${lost.join(",")}
인터뷰 후보:
${[...new Set([...cast, "wQ", "bQ"])].map(personaLine).join("\n")}`, EPI_SCHEMA, 0.9);
    show(r.headline, r.mvp, r.interviews);
  } catch (e) { box.textContent = t("fail") + ": " + e.message; }
  btn.disabled = false;
}

/* ---------- 시작/리셋 ---------- */
function newGame() {
  G.reset(); initIds(); idHist = []; sel = -1; last = null; over = false; busy = false; pendingEvents = [];
  stats.caps = {}; stats.moves = 0; stats.lost = { w: [], b: [] };
  bubbles.innerHTML = ""; $("#endScr").hidden = true;
  render();
  setChat("wQ");
  logMsg({ text: "— " + t("boardTalk") + " —", cls: "sys" });
}
function startGame() {
  $("#startScr").hidden = true; newGame();
  setTimeout(() => say("wK", fill(STYLE[state.lang].king.hello[0], "wK")), 300);
  setTimeout(() => say("bK", fill(STYLE[state.lang].king.hello[1], "bK")), 1300);
}
function undo() {
  if (busy || !G.hist.length) return;
  const n = state.mode === "ai" && G.s.turn === state.human && G.hist.length >= 2 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    G.undo(); ids = idHist.pop(); stats.moves--;
  }
  // 잡힌 기물 목록 재계산
  const alive = new Set(ids.filter(Boolean));
  stats.lost.w = stats.lost.w.filter((id) => !alive.has(id)); stats.lost.b = stats.lost.b.filter((id) => !alive.has(id));
  over = false; sel = -1; last = G.hist.at(-1)?.m || null; render();
}

/* ---------- 언어·설정 ---------- */
function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#soundBtn").textContent = state.sound ? "🔊" : "🔇";
  $("#viewBtn").textContent = state.three ? t("view2d") : t("view3d");
  const bb = $("#banterBtn"); bb.textContent = (state.banterAI ? "🗨️ " : "💤 ") + t("banter"); bb.classList.toggle("on", state.banterAI); bb.title = state.banterAI ? t("banterOn") : t("banterOff");
  $("#cast").innerHTML = ["wK", "wQ", "wNg", "wBf", "wPa", "bK", "bQ", "bNg"].map((id) => `<span><i>${glyph(typeOf(id))}</i>${esc(pname(id))}</span>`).join("");
  if (chatId) setChat(chatId); else render();
}
function openKey() {
  $("#keyIn").value = state.key;
  const known = ["gemini-4-neon", "gemini-4-carbon", "gemini-helium"].includes(state.model);
  $("#modelSel").value = known ? state.model : "custom"; $("#modelIn").hidden = known; $("#modelIn").value = known ? "" : state.model;
  $("#keyDlg").showModal();
}
$("#modelSel").onchange = () => { $("#modelIn").hidden = $("#modelSel").value !== "custom"; };
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim();
  const v = $("#modelSel").value; state.model = v === "custom" ? $("#modelIn").value.trim() || "gemini-4-neon" : v;
  localStorage.setItem("chesschat.key", state.key); localStorage.setItem("chesschat.model", state.model); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("chesschat.lang", state.lang); applyLang(); };
$("#soundBtn").onclick = () => { state.sound = !state.sound; localStorage.setItem("chesschat.sound", state.sound ? "on" : "off"); applyLang(); };
$("#banterBtn").onclick = () => { state.banterAI = !state.banterAI; localStorage.setItem("chesschat.banter", state.banterAI ? "on" : "off"); applyLang(); toast(state.banterAI ? t("banterOn") : t("banterOff")); };
$("#viewBtn").onclick = () => { state.three = !state.three; $("#boardWrap").classList.toggle("three", state.three); applyLang(); };
$("#modeSeg").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; state.mode = b.dataset.mode; document.querySelectorAll("#modeSeg button").forEach((x) => x.classList.toggle("on", x === b)); };
$("#levelSel").onchange = (e) => { state.level = +e.target.value; };
$("#startBtn").onclick = startGame;
$("#againBtn").onclick = () => { $("#endScr").hidden = true; $("#startScr").hidden = false; };
$("#newBtn").onclick = () => { $("#startScr").hidden = false; };
$("#undoBtn").onclick = undo;
$("#hintBtn").onclick = hint;
$("#epBtn").onclick = epilogue;
$("#sayForm").onsubmit = (e) => { e.preventDefault(); const v = $("#sayIn").value; $("#sayIn").value = ""; sendChat(v); };
document.querySelectorAll(".quick button").forEach((b) => (b.onclick = () => sendChat(t(b.dataset.q))));
addEventListener("resize", () => (bubbles.innerHTML = ""));

// 스크린샷·녹화용 훅
window.__chess = { G, get ids() { return ids; }, clickSq, doMove, sendChat, setChat, say, hint, startGame, newGame, endGame, epilogue, state, stats, fromSan, render,
  playSan: (s) => { const m = fromSan(G.s, s); if (m) doMove(m); return !!m; }, cellRect: (sq) => { const r = cell(sq).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } };

initIds(); applyLang(); render();
if (DEMO) { $("#demoBadge").hidden = false; toast(t("demoLoaded")); }
