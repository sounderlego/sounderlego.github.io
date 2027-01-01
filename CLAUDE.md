# Sounder's LEGO World — 작업 지침

메인 사이트(https://sounderlego.github.io). GitHub Pages(정적). 서버 없음.
관리자 저장/통계는 Firebase(Firestore, 프로젝트 `sounder-lego-world`, 무료 Spark)만 사용.

## 섹션을 추가할 때 — 반드시 "화면 순서 바꾸기"에 연동한다

새 섹션(뉴스/공홈 행사/할인/스캐너/커뮤니티 같은 본문 블록)을 추가하면, **항상 순서 변경·숨기기 기능과 연동**해야 한다. 아래 4가지를 모두 한다:

1. **독립 `<section id="xxx">`** 로 만들고, `index.html`의 `<main>` 안, `<footer id="foot">` **앞**에 둔다. (순서 로직 `arrange()`가 `$("main").insertBefore($(x.id), $("foot"))` 로 섹션을 옮기므로, `#main`의 자식이어야 한다.)
2. **`SEC` 객체에 등록**한다: `xxx: ["표시이름", "<svg path의 d 값>"]`.
   - 이것만으로 "화면 순서 바꾸기" 편집기(▲▼/숨기기)에 자동으로 나타나고, 순서는 localStorage `bh-order`에 저장된다.
   - `first()`는 `SEC`의 키 순서를 기본 순서로 쓴다.
3. **하단 탭바 노출 여부를 결정**한다. `SEC`에 넣으면 기본적으로 하단 탭바에도 아이콘 탭이 생긴다.
   - 탭바에 **넣지 않으려면** `arrange()`의 `$("tabs").replaceChildren(...on.filter(x => x.id !== "xxx")...)` 필터에 해당 id를 추가한다. (예: `community`는 탭바 과밀 방지로 제외돼 있다.)
   - 데스크톱 상단 `wide` 내비는 텍스트만 쓰므로 보통 그대로 둔다.
4. **버전 올리기**: `index.html`과 `news.html`의 자산 링크 `?v=NN` 숫자를 1 올려 캐시를 갱신한다.

CSS: 섹션에 `#xxx{scroll-margin-top:70px}` 정도를 주면 탭/해시 이동 시 위치가 자연스럽다.

## 배포
- 모든 변경은 `git add` → `commit` → `push origin main`. GitHub Pages 반영에 1~2분.
- 커밋 메시지는 한국어로 간단히.

## 데이터/관리자
- 관리자 설정은 Firestore `site/settings` 문서 1개(`images`, `hidden`, `picks`)에 저장. 읽기 공개(get), 쓰기는 주인(owner, cm.netq@gmail.com)만.
- 방문 통계: `visitors`(기기당 평생 1건=순방문자), `visits`(기기당 하루 1건=오늘 방문), `views`(매 조회=페이지뷰). 생성만 공개, 읽기는 주인만.
- 쿠팡 등 상품 이미지는 공식 제품컷 **저작권 위험**이 있으니, 가능하면 본인 촬영 사진 권장. 공식 로고는 직접 재현(단순 글리프)으로 대체.
