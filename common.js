/* ===== 설정: 사이트 이름과 주소는 여기만 고치면 돼요 ===== */
const SITE = {
  name: "Sounder's LEGO World",
  store: "https://influencers.coupang.com/s/totalhotdeal",
  scanner: "https://sounderlego.github.io/scanner/",
  app: "app/minifig-scanner.apk",
  kakao: "",
  rakuten: "https://click.linksynergy.com/deeplink?id=nOgpVwxVqS8&mid=49986&murl=",
};
const KIND = { new: ["신제품", 0], gift: ["행사", 1], cal: ["예약", 2], look: ["리뷰", 3], rumor: ["루머", 4] };
/* ===== 여기까지 ===== */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k !== "" && k != null)); return e; };
const kst = (add = 0) => new Date(Date.now() + 9 * 36e5 + add * 864e5).toISOString();
const today = () => kst().slice(0, 10);
const md = d => { const [, m, n] = d.split("-"); return `${+m}월 ${+n}일`; };
const https = u => /^https:\/\//.test(u || "") ? u : "";
const load = async f => { const r = await fetch(`data/${f}.json?t=${Math.floor(Date.now() / 6e4)}`); if (!r.ok) throw new Error(f); return r.json(); };
/* 레고 공홈 링크를 제휴 링크로 바꿈. 누르는 순간의 시각을 식별값으로 씀 */
function shop(target, tag, text, cls = "btn shop") {
  const make = () => SITE.rakuten + encodeURIComponent(target) + "&u1=" + encodeURIComponent(`WEB_${tag}_${kst().replace(/\D/g, "").slice(0, 14)}`);
  const a = el("a", { className: cls, href: make(), target: "_blank", rel: "sponsored noopener" }, text);
  a.addEventListener("pointerdown", () => { a.href = make(); }); return a;
}
/* 뉴스 규칙: 하루 최대 4개(루머 1개), 오늘과 어제만. 둘 다 없으면 가장 최근 1개 */
function pickNews(items) {
  const now = today(), days = {};
  for (const n of items) if (n.posted <= now) (days[n.posted] ||= []).push(n);
  const trim = l => { let r = 0; return l.slice().sort((a, b) => !!b.top - !!a.top || KIND[a.kind][1] - KIND[b.kind][1]).filter(n => n.kind !== "rumor" || !r++).slice(0, 4); };
  const keep = Object.keys(days).filter(d => d >= kst(-1).slice(0, 10)).sort().reverse();
  if (!keep.length) { const last = Object.keys(days).sort().pop(); return last ? [trim(days[last]).slice(0, 1)] : []; }
  return keep.map(d => trim(days[d]));
}
function cover(n) {
  if (https(n.photo) || /^img\//.test(n.photo || "")) return el("img", { className: "photo", src: n.photo, alt: n.title, onerror: e => e.target.replaceWith(cover({ ...n, photo: "" })) });
  const a = window.ART[n.kind], box = el("div", { className: "art" },
    el("div", {}, el("span", { className: "tag" + (n.kind === "rumor" ? " r" : "") }, KIND[n.kind][0]), el("b", {}, n.card[0]), el("strong", {}, n.card[1]), el("small", {}, n.card[2])));
  box.style.background = a.bg; box.insertAdjacentHTML("beforeend", a.svg); return box;
}
const newsRow = n => el("a", { className: "row", href: "news.html?id=" + encodeURIComponent(n.id) },
  el("div", {}, el("div", { className: "sub" }, n.kind === "rumor" ? el("span", { className: "tag r" }, "루머") : KIND[n.kind][0], ` · ${md(n.posted)}`), el("h3", {}, n.title), el("p", { className: "more" }, n.lead)),
  https(n.photo) ? el("img", { className: "thumb", src: n.photo, alt: "", loading: "lazy", onerror: e => e.target.remove() }) : "");
/* 공유 창: 주소 복사, 카카오톡. kakao(자바스크립트 키)가 비어 있으면 폰의 공유 창을 씀 */
function share(btn, title, url) {
  $("sharebox")?.remove();
  const msg = el("p", { className: "sub" }), add = (cls, text, onclick) => el("button", { type: "button", className: "btn " + cls, onclick }, text); msg.setAttribute("role", "status");
  const copy = add("", "URL 복사", async () => { try { await navigator.clipboard.writeText(url); msg.textContent = "주소를 복사했어요. 붙여넣기 하면 돼요."; } catch { prompt("이 주소를 복사해주세요.", url); } });
  const talk = SITE.kakao ? add("talk", "카카오톡으로 공유", async () => {
    try { if (!window.Kakao) await new Promise((ok, no) => document.head.append(el("script", { src: "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js", onload: ok, onerror: no }))); if (!Kakao.isInitialized()) Kakao.init(SITE.kakao); Kakao.Share.sendScrap({ requestUrl: url }); }
    catch { msg.textContent = "카카오톡을 열지 못했어요. URL 복사를 써주세요."; } })
    : navigator.share ? add("talk", "카카오톡 등으로 보내기", async () => { try { await navigator.share({ title: `${title} | ${SITE.name}`, url }); d.close(); } catch (e) { if (e.name !== "AbortError") msg.textContent = "공유 창을 열지 못했어요. URL 복사를 써주세요."; } }) : "";
  const d = el("dialog", { id: "sharebox", className: "setbox sharebox", onclick: e => { if (e.target === d) d.close(); } }, el("div", { className: "in" }, el("div", { className: "sethead" }, el("h2", {}, "공유하기"), el("button", { type: "button", className: "share", onclick: () => d.close() }, "닫기")), el("p", {}, title), talk, copy, msg));
  document.body.append(d); d.showModal();
}

/* 방문자 수 세기(관리자 기기 제외)
   - visitors: 기기당 평생 1건 → 순 방문자(누적)
   - visits:   기기당 하루 1건 → 오늘 방문자(매일 새로) */
(function () {
  try {
    if (localStorage.getItem("bh-admin") === "1" || localStorage.getItem("bh-owner") === "1") return;
    const KEY = "AIzaSyAqRkOjjoej8fcGJ6Jj57klYUznivpnLDY";
    const base = "https://firestore.googleapis.com/v1/projects/sounder-lego-world/databases/(default)/documents/";
    const now = () => new Date().toISOString();
    const post = (path, fields) => fetch(base + path + "&key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
    let dev = localStorage.getItem("v-id"); const isNew = !dev;
    if (!dev) dev = (self.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
    const day = now().slice(0, 10);
    if (isNew) post("visitors?documentId=" + encodeURIComponent(dev), { t: { timestampValue: now() } }).then(r => { if (r.ok) localStorage.setItem("v-id", dev); }).catch(() => {});
    if (localStorage.getItem("v-day") !== day) post("visits?documentId=" + encodeURIComponent(dev + "_" + day), { d: { stringValue: day }, t: { timestampValue: now() } }).then(r => { if (r.ok) localStorage.setItem("v-day", day); }).catch(() => {});
    post("views?", { d: { stringValue: day }, t: { timestampValue: now() } }).catch(() => {}); // 매 조회 1건(페이지뷰)
  } catch (e) {}
})();
