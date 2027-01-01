// 매일 자동 갱신 전에 데이터 파일을 검사하고, 지난 뉴스와 끝난 행사를 지움. 사용법: node tools/check.mjs
import fs from "node:fs";
import { execSync } from "node:child_process";
const rd = f => JSON.parse(fs.readFileSync(`data/${f}.json`, "utf8")), wr = (f, d) => fs.writeFileSync(`data/${f}.json`, JSON.stringify(d, null, 2) + "\n");
const day = n => new Date(Date.now() + 9 * 36e5 + n * 864e5).toISOString().slice(0, 10), bad = [], date = /^\d{4}-\d\d-\d\d$/, must = (ok, m) => { if (!ok) bad.push(m); };
const news = rd("news"), offers = rd("offers"), deals = rd("deals");
// 뉴스: 오늘과 어제만. 둘 다 없으면 가장 최근 1개
const all = news.items.slice().sort((a, b) => a.posted < b.posted ? 1 : a.posted > b.posted ? -1 : 0), keep = all.filter(n => n.posted >= day(-1));
news.items = keep.length ? keep : all.slice(0, 1);
const ids = new Set(), per = {}, rumors = {};
for (const n of news.items) {
  const w = `뉴스 ${n.id}: `;
  must(/^[\w-]+$/.test(n.id) && !ids.has(n.id), w + "id가 잘못됐거나 겹침"); ids.add(n.id);
  must(date.test(n.posted) && n.posted <= day(0), w + "날짜"); must(["new", "gift", "cal", "look", "rumor"].includes(n.kind), w + "kind");
  must(n.title && n.title.length <= 45 && n.lead && Array.isArray(n.body) && n.body.length && Array.isArray(n.facts) && n.card?.length === 3 && n.source, w + "빠진 칸");
  must((n.facts || []).every(f => f.length === 2), w + "facts"); must(!n.set || /^\d{5,7}$/.test(n.set), w + "set");
  must(!n.ig || /^https:\/\/www\.instagram\.com\/[\w.]+\/(p|reel)\/[\w-]+\/$/.test(n.ig), w + "ig 주소"); must(!n.url || /^https:\/\//.test(n.url), w + "url"); must(n.ig, w + "인스타 출처가 아님"); must(["jaysbrickblog", "itavix_bricks", "legokorea_official", "lego"].includes(n.source) || n.ig === "https://www.instagram.com/bricksfiesta/p/Dhqdae4mH7R/" /* 사용자가 직접 지정한 글 1개만 예외 */, w + "정해진 인스타 계정이 아님");
  must(!n.photo || /^img\//.test(n.photo), w + "photo는 img 폴더만");
  per[n.posted] = (per[n.posted] || 0) + 1; if (n.kind === "rumor") rumors[n.posted] = (rumors[n.posted] || 0) + 1;
}
for (const d in per) { must(per[d] <= 4, `${d} 뉴스가 4개 초과`); must(!(rumors[d] > 1), `${d} 루머가 1개 초과`); }
// 행사: 끝난 것 삭제
offers.items = offers.items.filter(o => !o.until || o.until >= day(0));
for (const o of offers.items) { const w = `행사 ${o.id}: `; must(o.id && o.title && o.how, w + "빠진 칸"); must(/^https:\/\/www\.lego\.com\/ko-kr\//.test(o.url), w + "공홈 주소가 아님"); must((!o.until || date.test(o.until)) && (!o.from || date.test(o.from)), w + "날짜"); }
// 할인
must(!isNaN(Date.parse(deals.checked)) && Date.parse(deals.checked) <= Date.now() + 6e5, "할인 확인 시각"); must(deals.items.length === 5, "할인은 5개여야 함");
deals.items.forEach((x, i) => { const w = `할인 ${x.set}: `;
  must(/^https:\/\/link\.coupang\.com\/a\/\w+$/.test(x.url), w + "쿠팡 제휴 링크가 아님"); must(!x.img || /^https:\/\/[\w-]+\.coupangcdn\.com\/image\/affiliate\/banner\/[\w@.]+$/.test(x.img), w + "파트너스 배너 이미지가 아님");
  must(x.rate > 0 && x.rate < 90 && Number.isInteger(x.price) && x.price > 1000 && x.name && x.set, w + "값"); must(!i || deals.items[i - 1].rate >= x.rate, w + "할인율 순서"); });
// 운영자 추천(picks.json)은 매일 갱신에서 건드리지 않음
for (const x of rd("picks").items) must(/^https:\/\/link\.coupang\.com\/a\/\w+$/.test(x.url) && x.name && x.set && x.rate > 0 && x.price > 1000 && date.test(x.until), `추천 ${x.set}: 값`);
// 어제 가격(prev): 바로 전에 올린 할인 파일과 비교. 메일에서 확인한 prev를 이미 적었으면 그대로 둠
try {
  const old = JSON.parse(execSync("git show HEAD:data/deals.json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })), kday = t => new Date(Date.parse(t) + 9 * 36e5).toISOString().slice(0, 10);
  const same = kday(old.checked) === kday(deals.checked), dayBefore = Date.parse(kday(deals.checked)) - Date.parse(kday(old.checked)) === 864e5;
  for (const x of deals.items) { if (x.prev !== undefined) continue; const o = old.items.find(y => y.set === x.set); if (same && o && o.prev !== undefined) x.prev = o.prev; else if (dayBefore && o) x.prev = o.price; }
} catch {}
for (const x of deals.items) must(x.prev === undefined || x.prev === null || (Number.isInteger(x.prev) && x.prev > 1000 && Math.abs(x.prev - x.price) < x.price), `할인 ${x.set}: 어제 가격`);
if (bad.length) { console.error("문제가 있어 저장하지 않음:\n- " + bad.join("\n- ")); process.exit(1); }
wr("news", news); wr("offers", offers); wr("deals", deals); console.log(`정상: 뉴스 ${news.items.length}, 행사 ${offers.items.length}, 할인 ${deals.items.length}`);
