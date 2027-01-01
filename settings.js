/* 주인용 설정. 구글 로그인은 Firebase가 확인하고, 저장 권한은 Firebase 규칙이 주인 계정에만 줌.
   아래 FIRE 값은 비밀번호가 아니라 공개돼도 되는 프로젝트 주소임. */
const FIRE = { apiKey: "AIzaSyAqRkOjjoej8fcGJ6Jj57klYUznivpnLDY", authDomain: "sounder-lego-world.firebaseapp.com", projectId: "sounder-lego-world" };
const SET = { images: {}, hidden: [], picks: [], featured: "" };
const loadSettings = !FIRE.projectId ? Promise.resolve(SET) : fetch(`https://firestore.googleapis.com/v1/projects/${FIRE.projectId}/databases/(default)/documents/site/settings?key=${FIRE.apiKey}`, { cache: "no-store" })
  .then(r => r.ok ? r.json() : {}).then(d => { const f = d.fields || {};
    for (const [k, v] of Object.entries(f.images?.mapValue?.fields || {})) if (https(v.stringValue)) SET.images[k] = v.stringValue;
    SET.hidden = (f.hidden?.arrayValue?.values || []).map(v => v.stringValue);
    SET.picks = (f.picks?.arrayValue?.values || []).map(v => { const g = v.mapValue?.fields || {}; return { set: g.set?.stringValue || "", name: g.name?.stringValue || "", rate: Number(g.rate?.integerValue ?? g.rate?.doubleValue ?? 0), price: Number(g.price?.integerValue ?? g.price?.doubleValue ?? 0), coupon: !!g.coupon?.booleanValue, url: g.url?.stringValue || "", img: g.img?.stringValue || "", until: g.until?.stringValue || "", checked: g.checked?.stringValue || "" }; }).filter(p => p.url);
    SET.featured = f.featured?.stringValue || "";
    return SET; }).catch(() => SET);

const flag = v => { try { if (v === undefined) return localStorage.getItem("bh-admin") === "1"; v ? localStorage.setItem("bh-admin", "1") : localStorage.removeItem("bh-admin"); } catch { return false; } };
function visitBar(uniq, today, views, viewsToday) {
  const n = x => (x || 0).toLocaleString();
  let b = $("visitbar"); if (!b) { b = el("div", { id: "visitbar", className: "visitbar" }); document.body.prepend(b); }
  b.textContent = `\u{1F440} 순 방문자 ${n(uniq)}명 \u00b7 오늘 ${n(today)}명   |   조회수 ${n(views)} (오늘 ${n(viewsToday)})`;
}
async function admin(login) {
  const V = "https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const [{ initializeApp }, A, F] = await Promise.all([import(V + "app.js"), import(V + "auth.js"), import(V + "firestore.js")]);
  const app = initializeApp(FIRE), auth = A.getAuth(app), db = F.getFirestore(app);
  await auth.authStateReady();
  if (!auth.currentUser) { if (!login) return flag(false); await A.signInWithPopup(auth, new A.GoogleAuthProvider()); }
  try { await F.getDoc(F.doc(db, "owner", "check")); } // 주인 계정만 읽을 수 있는 문서
  catch { await A.signOut(auth); flag(false); throw new Error("주인 계정이 아니에요. 다른 구글 계정으로 로그인해주세요."); }
  flag(true); try { localStorage.setItem("bh-owner", "1"); } catch (e) {} gear(() => panel(F, db, auth.currentUser.email || "", () => A.signOut(auth).then(() => { flag(false); try { localStorage.removeItem("bh-owner"); } catch (e) {} location.href = "./"; })));
  try { const day = new Date().toISOString().slice(0, 10); const col = n => F.collection(db, n), cnt = q => F.getCountFromServer(q), dq = n => F.query(col(n), F.where("d", "==", day)); const [u, vt, pv, pvt] = await Promise.all([cnt(col("visitors")), cnt(dq("visits")), cnt(col("views")), cnt(dq("views"))]); visitBar(u.data().count, vt.data().count, pv.data().count, pvt.data().count); } catch (e) {}
}
function gear(open) {
  if ($("gear")) return;
  const b = el("button", { id: "gear", type: "button", className: "gear", onclick: open }); b.setAttribute("aria-label", "설정");
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM19 12l2-1-1-3-2 .3-1.5-1.8.5-2.200-3-1.300-1.200 1.800h-2L9.500 3 6.500 4.300 7 6.500 5.500 8.300 3.500 8l-1 3 2 10 1.5-2 1 1 3 2-.3L7 19l-.5 2 3 1.200 1.300-1.700h2.400l1.300 1.700 3-1.200-.5-2 1.500-1.800 2 .3 1-3-2-1z"/></svg>';
  document.querySelector(".top>div").append(b);
}
async function panel(F, db, who, out) {
  $("setbox")?.remove();
  const [o, n, pk] = await Promise.all([load("offers"), load("news"), load("picks").catch(() => ({ items: [] }))]);
  const msg = el("p", { className: "sub" }), inputs = {}, hide = new Set(SET.hidden);
  msg.setAttribute("role", "status");
  const row = (id, title, withUrl) => {
    const c = el("input", { type: "checkbox", checked: !hide.has(id), onchange: () => c.checked ? hide.delete(id) : hide.add(id) }), box = el("div", { className: "setrow" }, el("label", { className: "show" }, c, title));
    if (withUrl) {
      const i = el("input", { type: "url", value: SET.images[id] || "", placeholder: "https://이미지 주소", id: "u-" + id }), p = el("img", { alt: "", hidden: !i.value, src: i.value || "data:," });
      i.setAttribute("aria-label", title + " 이미지 주소"); p.onerror = () => { p.hidden = true; }; p.onload = () => { p.hidden = false; };
      i.oninput = () => { p.hidden = true; if (https(i.value.trim())) p.src = i.value.trim(); }; inputs[id] = i; box.append(el("div", { className: "url" }, i, p));
    } return box; };
  /* 신제품 추천: 저장된 게 있으면 그걸, 없으면 picks.json을 편집 가능한 행으로 불러옴 */
  const seed = (SET.picks && SET.picks.length) ? SET.picks : (pk.items || []);
  let rows = seed.map(p => ({ ...p }));
  const pwrap = el("div", { className: "picked" });
  /* 가격 확인 시각: 화면에 한 줄로 나오므로 추천 전체에 같은 값을 저장함. 입력 칸은 항상 한국 시간 */
  const toKst = t => { const n = Date.parse(t); return isNaN(n) ? "" : new Date(n + 9 * 36e5).toISOString().slice(0, 16); };
  const when = el("input", { type: "datetime-local", value: toKst(rows[0]?.checked || new Date().toISOString()) }); when.setAttribute("aria-label", "가격 확인 시각");
  const whenRow = el("div", { className: "url" }, when, el("button", { type: "button", className: "share", onclick: () => { when.value = toKst(new Date().toISOString()); } }, "지금으로"));
  const move = (i, j, label) => { sync(); [rows[i], rows[j]] = [rows[j], rows[i]]; drawPicks(); const b = [...pwrap.children[j].querySelectorAll(".pmove button")]; (b.find(x => x.textContent === label && !x.disabled) || b.find(x => !x.disabled))?.focus(); };
  const mover = (i, j, label, say) => { const b = el("button", { type: "button", disabled: j < 0 || j >= rows.length, onclick: () => move(i, j, label) }, label); b.setAttribute("aria-label", `${i + 1}번 추천 ${say}`); return b; };
  const field = (v, ph, t = "text") => { const i = el("input", { type: t, value: v == null ? "" : v, placeholder: ph }); i.setAttribute("aria-label", ph); return i; };
  const sync = () => rows.forEach(p => { const f = p._f; if (f) { p.name = f.name.value; p.url = f.url.value; p.img = f.img.value; p.set = f.set.value; p.rate = f.rate.value; p.price = f.price.value; p.coupon = f.coupon.checked; p.until = f.until.value; } });
  const drawPicks = () => {
    pwrap.replaceChildren(...rows.map((p, i) => {
      const f = p._f = { name: field(p.name, "상품명 (예: 마블 닥터 둠 흉상)"), url: field(p.url, "상품 링크 (쿠팡 https://link.coupang.com/...)", "url"), img: field(p.img, "이미지 URL (https://...coupangcdn.com/...)", "url"), set: field(p.set, "세트번호 (예: 76345)"), rate: field(p.rate, "할인율 %", "number"), price: field(p.price, "가격(원)", "number"), until: field(p.until, "마감일 YYYY-MM-DD (비우면 계속)"), coupon: el("input", { type: "checkbox", checked: !!p.coupon }) };
      return el("div", { className: "pcard" }, el("div", { className: "pmove" }, el("span", { className: "pnum" }, `${i + 1}번`), mover(i, i - 1, "▲", "위로"), mover(i, i + 1, "▼", "아래로")), f.name, f.url, f.img, el("div", { className: "prow" }, f.set, f.rate, f.price), el("label", { className: "show" }, f.coupon, "쿠폰 적용 시 가격"), f.until, el("button", { type: "button", className: "share", onclick: () => { sync(); rows.splice(i, 1); drawPicks(); } }, "이 추천 삭제"));
    }));
    if (!rows.length) pwrap.append(el("p", { className: "sub" }, "추천이 없어요. 아래 \u2018새 추천 추가\u2019를 눌러요."));
  };
  drawPicks();
  const addrow = el("button", { type: "button", className: "btn", onclick: () => { sync(); rows.push({ name: "", url: "", img: "", set: "", rate: 0, price: 0, coupon: false, until: "" }); drawPicks(); } }, "+ 새 추천 추가");
  const save = el("button", { className: "btn shop", type: "button", onclick: async () => {
    const images = {}; for (const [id, i] of Object.entries(inputs)) { const v = i.value.trim(); if (v && !https(v)) { msg.textContent = "이미지 주소는 https:// 로 시작해야 해요."; i.focus(); return; } if (v) images[id] = v; }
    if (when.validity.badInput) { msg.textContent = "가격 확인 시각을 날짜와 시간까지 모두 골라주세요."; when.focus(); return; }
    const checked = when.value ? new Date(when.value.slice(0, 16) + ":00+09:00").toISOString() : "";
    sync();
    const picks = rows.map(p => ({ name: (p.name || "").trim(), url: (p.url || "").trim(), img: (p.img || "").trim(), set: (p.set || "").trim(), rate: Math.round(+p.rate || 0), price: Math.round(+p.price || 0), coupon: !!p.coupon, until: (p.until || "").trim(), checked })).filter(p => https(p.url));
    for (const p of picks) if (p.img && !https(p.img)) { msg.textContent = "이미지 URL은 https:// 로 시작해야 해요."; return; }
    save.disabled = true; msg.textContent = "저장하는 중이에요.";
    try { await F.setDoc(F.doc(db, "site", "settings"), { images: { ...Object.fromEntries(Object.entries(SET.images).filter(([k]) => !(k in inputs) && !/^\d{8}-/.test(k))), ...images }, hidden: [...hide], picks, featured }); msg.textContent = "저장했어요. 화면을 새로 불러올게요."; setTimeout(() => location.reload(), 700); }
    catch (e) { msg.textContent = "저장하지 못했어요: " + (e && e.message ? e.message : "잠시 뒤 다시"); save.disabled = false; } } }, "저장");
  const newsList = pickNews(n.items).flat();
  let featured = SET.featured || "";
  const featSel = el("select", { onchange: e => featured = e.target.value }, el("option", { value: "" }, "자동 (루머/최신 우선)"), ...newsList.map(x => { const op = el("option", { value: x.id }, x.title); if (x.id === featured) op.selected = true; return op; }));
  const d = el("dialog", { id: "setbox", className: "setbox" }, el("div", { className: "sethead" }, el("h2", {}, "설정"), el("button", { type: "button", className: "share", onclick: () => d.close() }, "닫기")),
    el("p", { className: "sub" }, `${who} 계정으로 로그인됨`),
    el("h3", {}, "신제품 추천 할인"), el("p", { className: "sub" }, "상품명·링크·이미지 URL 등을 고치고 맨 아래 저장을 눌러요. 링크가 빈 칸은 저장되지 않아요. ▲▼로 순서를 바꾸고, 마감 안 된 추천이 위에서부터 3개까지 보여요."), el("p", { className: "pnum" }, "가격 확인 시각 (한국 시간)"), whenRow, pwrap, addrow,
    el("h3", {}, "공홈 행사"), el("p", { className: "sub" }, "체크를 끄면 숨겨져요. 주소를 비우면 브릭 그림이 나와요."), ...o.items.map(x => row(x.id, x.title, true)),
    el("h3", {}, "뉴스"), el("p", { className: "sub" }, "대표 뉴스 (맨 위 큰 카드로 고정)"), featSel, ...newsList.map(x => row(x.id, x.title, true)), save, msg, el("button", { type: "button", className: "share", onclick: out }, "로그아웃"));
  document.body.append(d); d.showModal();
}
if (FIRE.projectId) {
  const link = $("adminlink"); if (link) { link.hidden = false; link.onclick = async () => { link.disabled = true; try { await admin(true); link.hidden = true; scrollTo({ top: 0 }); } catch (e) { link.textContent = /주인/.test(e.message) ? e.message : "로그인하지 못했어요. 다시 눌러주세요."; } link.disabled = false; }; }
  if (flag()) admin(false).then(() => { if ($("gear") && link) link.hidden = true; }).catch(() => {});
}
