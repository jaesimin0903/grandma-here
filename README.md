# 할머니 이거요!

손주에게서 전화가 옵니다. 받으면 손주 또래가 갖고 싶은 선물을 하나씩 말로 알려 주는, 할머니와 할아버지를 위한 웹 서비스입니다. https://grandma-here.vercel.app

**쓰는 때:** 손주 생일이 다음 주인데, 요즘 아이들이 무엇을 좋아하는지 모르고 이미 있는 것을 살까 걱정될 때.

1. `전화 받기`를 누르고 손주 나이를 고릅니다.
2. 손주 또래가 GenRank.com 순위의 선물을 쉬운 말로 하나씩 말합니다(미리 만든 AI 목소리, 녹음이 없는 상품은 휴대폰의 음성 합성). `다른 거 없니?`를 누르면 다음 선물을 말합니다.
3. `그래, 이걸로 하자`를 누르면 이미 있는지 아이 부모에게 링크로 물어보고, 쿠팡에서 봅니다. 부모는 한 번 눌러 답합니다.
4. 손주 생일을 고르면 휴대폰 달력에 넣을 일정을 만들어 줍니다. 해마다 생일 2주 전에 알림이 오고, 그 주소를 누르면 손주에게서 다시 전화가 옵니다. 첫 화면에는 생일까지 남은 날이 나옵니다.

천천히 보고 싶으면 `그림으로 고르기`로 누구, 나이, 좋아하는 것, 종류, 언제를 골라 선물 가게를 엽니다.

**바로 가기:** [API, 링크, 주소 모음](#api-링크-주소) · [실행](#실행) · [안 될 때의 화면과 코드](#안-될-때) · [데이터에서 찾은 것](#데이터에서-찾은-것) · [휴대폰 화면](#휴대폰-화면)

## API, 링크, 주소

**쓴 GenRank.com API 경로 4개** (쓰는 곳은 [아래](#쓴-genrankcom-api))

- `GET /api/v2/categories/{key}/rankings`: 선물 종류 25개의 순위
- `GET /api/v2/categories/{key}/history`: 지난 주별 순위
- `GET /api/v2/categories/{key}/questions`: 종류마다 측정한 질문
- `GET /api/v2/questions/results`: 질문마다 이름이 나온 횟수와 AI 답 원문

받은 순위는 `public/data.json`에 저장해 두고 씁니다. 새 주 순위는 `.github/workflows/week.yml`이 매주 월요일과 화요일 아침에 다시 받습니다.

**GenRank.com으로 가는 링크.** 만든 187쪽 모두에 있습니다. 주소는 `public/start.js`의 두 줄이 만듭니다.

```js
export const catUrl = (key) => `https://www.genrank.com/ko-kr/c/${key}`;                        // 종류
export const itemUrl = (slug) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`; // 브랜드, 상품
```

**따로 열리는 주소 187개.** 제목과 설명이 모두 다르고, 전부 `sitemap.xml`에 있습니다. (12월 27일 주, `scripts/build.mjs`의 `page`)

| 주소 | 수 | 제목 `<title>` | 공유 그림 `og:image` |
|---|---|---|---|
| [/](https://grandma-here.vercel.app/) | 1 | 할머니 이거요!: 손주가 전화로 말해 주는 선물 | `og/home.jpg` |
| 종류 [/g/products-baby-toys/](https://grandma-here.vercel.app/g/products-baby-toys/) | 25 | 손주 선물 장난감: 레고 블록, 피셔프라이스 장난감, 레고 듀플로 | 종류마다 `og/products-baby-toys.jpg` |
| 브랜드와 상품 [/g/products-baby-toys/레고/](https://grandma-here.vercel.app/g/products-baby-toys/%EB%A0%88%EA%B3%A0/) | 153 | 레고 블록, 손주 선물로 어떨까요? | 그 상품의 종류 그림 `og/i/products-baby-toys.jpg` |
| 나이 [/age/e/](https://grandma-here.vercel.app/age/e/) | 5 | 초등학생 손주 선물 | 나이마다 `og/age-e.jpg` |
| 찾은 사실 [/gift/](https://grandma-here.vercel.app/gift/), [/two-weeks/](https://grandma-here.vercel.app/two-weeks/), [/why/](https://grandma-here.vercel.app/why/) | 3 | 순위 1위는 탑텐키즈, 선물 1등은 밍크뮤 | 쪽마다 `og/gift.jpg` |

## 실행

Node 20 이상과 Python 3이 필요합니다. 설치할 패키지는 없습니다.

```sh
GENRANK_API_KEY=... npm run data   # 순위를 받아 public/data.json에 저장
npm run build                      # 첫 화면 HTML, 종류별·상품별·나이별 페이지, sitemap.xml
npm run dev                        # http://localhost:4173
CHROME=크롬경로 npm run check       # 켜 둔 화면을 누르며 확인 (다른 창에서)
```

공유 그림을 다시 그릴 때만 `CHROME=크롬경로 npm run og`를 돌립니다.

## 안 될 때

목록을 받는 코드와 안내 문구는 `public/load.js`에 있습니다. 상황마다 다른 오류로 나누고, 화면은 그 이름으로 안내 문구를 고릅니다.

```js
const slow = setTimeout(() => onSlow(MESSAGES.slow), 3000);
const res = await fetch('/data.json', { signal: AbortSignal.timeout(20000) })
  .catch((e) => { throw fail(e.name === 'TimeoutError' ? 'timeout' : 'offline', e); });
if (!res.ok) throw fail('server');
if (!data.items?.length) throw fail('empty');
```

아래 사진은 목록 요청을 실제로 막거나 늦춰서 찍었습니다(`scripts/shots.mjs`).

<img src="docs/error-offline.jpg" width="190" alt="인터넷이 끊겼어요"> <img src="docs/error-server.jpg" width="190" alt="선물 목록을 불러오지 못했어요"> <img src="docs/error-empty.jpg" width="190" alt="이번 주 선물 목록이 비어 있어요"> <img src="docs/error-slow.jpg" width="190" alt="인터넷이 느려요">

| 상황 | 화면 |
|---|---|
| 목록을 받기 전에 누름 | "선물 목록을 받고 있어요" |
| 3초가 넘게 걸림 | "인터넷이 느려요" |
| 20초가 넘음 | "인터넷이 너무 느려요"와 다시 불러오기 |
| 인터넷이 끊김 | "인터넷이 끊겼어요"와 다시 불러오기 |
| 코드 파일을 못 받음 | "인터넷이 끊겼어요"와 다시 불러오기 |
| 서버 오류 | "선물 목록을 불러오지 못했어요"와 다시 불러오기 |
| 빈 목록 | "이번 주 선물 목록이 비어 있어요"와 다시 불러오기 |
| 물어본 선물이 이번 주 순위에서 빠짐 | "이번 주 목록에 없는 선물이에요"와 다시 고르기 |
| 빌드할 때 GenRank.com API 오류 | 저장된 순위로 만들고, 그것도 없으면 배포를 멈춰 이전 화면을 지킴 |

## 데이터에서 찾은 것

### 순위 1위가 선물 1등은 아닙니다

아이 옷 순위 1위는 탑텐키즈입니다. 그런데 AI에게 "아기 옷 선물하기 좋은 브랜드 뭐 있어?"라고 물으면 답 24편 가운데 **탑텐키즈는 2편, 순위 9위인 밍크뮤는 19편**에 나옵니다. 같은 종류에서 "가성비 좋은 아동복"을 물으면 밍크뮤는 1편으로 줄어듭니다.

<img src="docs/7-gift.jpg" width="190" alt="순위 1위 탑텐키즈는 2편, 9위 밍크뮤는 19편에 나왔다고 막대로 보여 주는 화면">

GenRank.com의 우리말 질문에서 '선물'이 든 7개를 모두 세었더니, **6개에서 순위 1위보다 더 많이 나온 이름이 따로 있었습니다.** (2026년 12월 6일 주부터 12월 27일 주까지, 질문마다 답 24편)

| 종류 | 순위 1위 | 선물로 물으면 가장 많이 나온 이름 | 그 이름이 가성비를 물으면 |
|---|---|---|---|
| 아이 옷 | 탑텐키즈 2편 | 밍크뮤 19편 | 1편 |
| 장난감 | 레고 5편 | 레고 듀플로 10편 | 0편 |
| 모자와 소품 | 닥스 15편 | 에르메스 20편 | 0편 |
| 초콜릿과 젤리 | 고디바 12편 | 페레로 로쉐 16편 | 4편 |
| 인형과 캐릭터 | 산리오 1편 | 티니핑 캐슬하우스 4편 | 0편 |
| 목걸이와 반지 | 까르띠에 6편 | 티파니 8편 | 3편 |
| 펜 | 라미 사파리 11편 | 라미 사파리 11편 (그대로) | 0편 |

순위는 싸고 좋은 것, 매일 쓰는 것을 물은 답까지 합친 차례라서, 순위만 보면 선물로 많이 권하는 것을 놓칩니다. 그래서 통화에서 "선물로 뭐가 좋은지 AI에게 물으면 답 24편 가운데 16편에 나와요"라고 알려 주고, 1위 탑텐키즈를 말할 때는 "AI에게 선물로 물으면 밍크뮤 쪽이 더 많이 나와요"라고 덧붙입니다. (`public/app.js`의 `giftNote`, `giftBetter`)

- 표와 질문 원문은 [/gift/](https://grandma-here.vercel.app/gift/)에 있습니다. 세는 코드는 `scripts/gift-words.mjs`이고 새 주 순위를 받을 때마다 다시 셉니다.
- 한계: 질문이 종류보다 좁은 것도 있어(아이 옷은 아기 옷, 모자와 소품은 실크 스카프) '선물'이라는 말 하나 때문이라고는 말할 수 없습니다. 답이 24편씩이라 두세 편 차이는 우연일 수 있습니다.

### "이미 있는지 물어보라"는 답은 1,092편 가운데 1편입니다

선물 종류 25개의 우리말 질문 182개에 AI 6가지가 한 답 1,092편에서, 이미 있는지 부모에게 미리 물어보라고 한 답은 1편뿐이었습니다. 그래서 이 서비스는 선물을 고르면 바로 부모에게 묻는 단추를 둡니다. (`scripts/count-answers.mjs`, 12월 27일 주)

### 생일 2주 전에 골라도 괜찮습니다

GenRank.com의 주별 순위를 2주 간격으로 짝지어 셌습니다. (선물 종류 25개, 2026년 11월 1일 주부터 12월 27일 주까지 7쌍)

| 고른 선물 | 2주 뒤에도 10위 안 |
|---|---|
| 1위부터 3위 | 525번 가운데 521번 (99%) |
| 4위부터 10위 | 1,225번 가운데 949번 (77%) |

그동안 1위 자리는 175번 가운데 55번 바뀌었습니다. 1위가 자주 바뀌어도 3위 안에서 고르면 생일까지 인기가 이어졌다는 뜻입니다. 생일 2주 전 알림이 너무 이르지 않다는 근거입니다. 통화 화면에도 "11주째 10위 안이에요. 미리 골라도 괜찮아요"처럼 이어진 주를 보여 줍니다.

- 종류마다 몇 주째인지, 예외 4번, 주마다 센 수는 [/two-weeks/](https://grandma-here.vercel.app/two-weeks/)에 있습니다. 세는 코드는 `scripts/trend.mjs`이고, 새 주 순위를 받을 때마다 다시 셉니다.
- 한계: 순위는 최근 4주 답변으로 매겨 2주 간격이면 답변이 겹칩니다. 겹치지 않는 5주 간격으로도 1~3위는 94%, 4~10위는 65%가 10위 안에 남았습니다. 이 기간에 순위를 매기는 방법도 몇 번 바뀌었습니다.

### 1위 가운데 15개는 40년 넘은 이름입니다

**요즘 손주 선물 1위, 25개 가운데 15개는 40년 넘은 이름입니다.** (2026년 12월 27일 주)

레고 1932년, 산리오 1960년, 강아지 똥 1969년, 라미 사파리 1980년. GenRank.com 순위 1위에 그 이름이 시작된 해를 붙여 보니, 요즘 선물이 할머니에게 다 낯선 것은 아니었습니다. 그래서 전화 화면에서 "할머니도 아실지 몰라요. 1932년에 시작한 회사예요"라고 알려 드립니다.

- 연도와 출처는 `public/years.js`에 있고, 빌드할 때 그 주 1위와 맞춰 다시 셉니다.
- 15개 가운데 4개(AMD, 애플, 삼성 2개)는 회사가 오래됐고 상품은 새것입니다.
- AI 답 1,092편 가운데 레고를 말한 답은 35편이고, 레고가 시작된 해를 알려 준 답은 0편입니다.

목록과 AI 답변 원문, 센 방법과 한계는 [/why/](https://grandma-here.vercel.app/why/)에 있습니다. AI 답을 세는 코드는 `scripts/count-answers.mjs`(`npm run count`), 그 숫자는 `data/facts.json`에 있습니다.

## 휴대폰 화면

<img src="docs/1-start.jpg" width="190" alt="첫 화면. 손주에게서 전화가 온다"> <img src="docs/2-who.jpg" width="190" alt="손주 나이를 고르는 화면"> <img src="docs/3-call.jpg" width="190" alt="손주가 레고 블록을 두 손으로 들어 보이며 말하는 통화 화면"> <img src="docs/9-back.jpg" width="190" alt="다시 온 분의 첫 화면. 지난번 고른 레고의 이번 주 순위와 새로 들어온 선물"> <img src="docs/5-birthday.jpg" width="190" alt="손주 생일까지 남은 날과 달력에 넣는 단추"> <img src="docs/6-two-weeks.jpg" width="190" alt="생일 2주 전에 골라도 되는지 순위 기록으로 보여 주는 화면">

사진은 390×844 화면을 `scripts/shots.mjs`로 찍은 것입니다. 할머니, 할아버지가 휴대폰을 들고 쓰는 화면이라 이렇게 정했습니다.

| 정한 것 | 까닭 | 코드 |
|---|---|---|
| 기본 글자 20px, 제목 36px 이상 | 돋보기 없이 읽게 | `public/style.css`의 `html`, `h1` |
| 통화 화면의 단추는 `그래, 이걸로 하자`와 `다른 거 없니?` 둘을 크게, 높이 92px 이상 | 전화 받듯 엄지로 누르게 | `.keys` |
| 손주가 말한 선물을 두 손으로 들어 보임 | 이름을 몰라도 그림으로 알게 | `public/art.js`의 `holding` |
| 말하는 동안 통화 표시가 움직이고, 글로도 똑같이 적음 | 소리가 안 들려도 알게 | `.speaking .wave`, `.bubble` |
| 화면마다 바탕색 하나 (전화 노랑, 통화 초록, 생일 분홍) | 지금 어디인지 색으로 알게 | `body[data-view=…]` |
| 움직임 줄이기를 켠 휴대폰에서는 멈춤 | 어지럽지 않게 | `prefers-reduced-motion` |

작은 휴대폰(360×640)에서도 통화 단추 두 개가 스크롤 없이 보입니다.

<img src="docs/8-call-small.jpg" width="170" alt="360×640 휴대폰의 통화 화면">

```css
/* public/style.css */
@media(max-width:600px){ .tiles,.tiles.big{grid-template-columns:minmax(0,1fr)} … }
@media(max-height:700px){ .talk .holding{width:min(180px,24dvh)} .keys .btn{min-height:92px} … }
@media(min-width:760px){ .tiles.five{grid-template-columns:repeat(5,minmax(0,1fr))} … }
```

`npm run check`가 390, 360, 320 너비에서 나이마다 통화 화면을 열어, 가로로 넘치지 않는지와 (390, 360에서) 두 단추가 보이는지 확인합니다.

## 다시 찾아올 이유

- **생일 2주 전 알림:** 달력에 해마다 울리고, 주소를 누르면 손주에게서 전화가 옵니다. (`public/birthday.js`)
- **지난번 고른 선물의 이번 주 순위:** "지난번 고르신 레고 블록, 이번 주에도 1위예요." (`public/week.js`의 `pickedNews`)
- **이번 주 새로 들어온 선물:** 지난주 10위 밖에서 이번 주 10위 안으로 들어온 선물을 손주 나이에 맞춰 보여 줍니다. 12월 27일 주에는 모두 25가지였습니다. (`public/week.js`의 `freshGifts`)

생일과 지난번 선물은 그 휴대폰에만 저장하고 어디로도 보내지 않습니다.

## 데이터 옆의 GenRank.com 링크

순위가 보이는 곳마다 바로 옆에 그 순위가 나온 GenRank.com 페이지 링크와 측정 주를 붙입니다. 만드는 곳은 `public/start.js`의 `rankTag`와 `rankPage` 두 개뿐입니다.

| 보이는 곳 | 링크 |
|---|---|
| 첫 화면의 나이별 선물, 종류별 1위 | 종류 `genrank.com/ko-kr/c/{종류}` |
| 통화, 선물 가게 카드, 부모에게 묻는 화면, 상품 페이지 | 상품 `genrank.com/ko-kr/e/{상품}` |
| 종류 페이지의 1위부터 100위 | GenRank.com에 페이지가 있는 상품마다 |
| 첫 화면의 새로 들어온 선물, 다시 온 분의 지난번 선물 | 상품 `genrank.com/ko-kr/e/{상품}` |
| `/two-weeks/`, `/why/` | 종류와 상품, AI 답은 질문 `genrank.com/ko-kr/q/{질문}` |

자바스크립트가 돌기 전에 받는 첫 HTML에도 순위마다 링크가 들어 있습니다. 실제로 나가는 HTML 한 줄입니다.

```html
<a class="rank" href="https://www.genrank.com/ko-kr/c/products-baby-toys" target="_blank" rel="noopener">
  <b class="top3">1위</b><span><em>GenRank.com 장난감</em><small>12월 27일 주 순위</small></span></a>
```

`npm run check`가 첫 HTML의 순위 줄과 화면의 순위 딱지마다 이 링크와 측정 주가 있는지 확인합니다.

## 화면과 코드

| 기능 | 주소나 코드 |
|---|---|
| 첫 화면 HTML에 든 나이별 실제 순위와 GenRank.com 링크 | `/`, `scripts/build.mjs`의 `more` |
| 전화 화면 | `public/app.js`의 `who`, `call`, `take` |
| 종류마다 따로 열리는 주소 25개 | [/g/products-baby-toys/](https://grandma-here.vercel.app/g/products-baby-toys/) |
| 상품마다 따로 열리는 주소 153개 | [/g/products-baby-toys/레고/](https://grandma-here.vercel.app/g/products-baby-toys/%EB%A0%88%EA%B3%A0/) |
| 나이마다 따로 열리는 주소 5개 | [/age/e/](https://grandma-here.vercel.app/age/e/) |
| 페이지마다 다른 제목, 설명, 공유 그림 | `scripts/build.mjs`의 `page`, `public/og/` |
| 상품마다 붙는 순위, 측정 주, GenRank.com 링크 | `public/start.js`의 `rankTag`, `rankPage` |
| 생일 2주 전 알림(.ics 파일, 구글 달력) | `public/birthday.js`, `public/app.js`의 `birth` |
| 2주 뒤에도 인기인지 세기 | `scripts/trend.mjs`, [/two-weeks/](https://grandma-here.vercel.app/two-weeks/) |
| 선물로 가장 많이 나온 이름 세기 | `scripts/gift-words.mjs`, [/gift/](https://grandma-here.vercel.app/gift/) |
| 오래된 이름 알림 | `public/years.js`의 `oldName` |
| 느림, 끊김, 오류, 빈 목록 안내 | `public/load.js`, `public/index.html`의 `codeFailed` |

## 쓴 GenRank.com API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/categories/{key}/rankings?language=ko&limit=100` | 선물 종류 25개의 순위. `scripts/fetch-genrank.mjs` |
| `GET /api/v2/categories/{key}/history?language=ko&top=20&weeks=26` | 지난 주별 순위. 2주 뒤에도 10위 안인지, 몇 주째인지 셈. `scripts/fetch-genrank.mjs`, `scripts/trend.mjs` |
| `GET /api/v2/categories/{key}/questions?language=ko` | 선물 종류마다 측정한 질문을 찾음(`/why/`의 분석). `scripts/count-answers.mjs --all` |
| `GET /api/v2/questions/results?language=ko&slugs=…` | 선물 질문 7개와 가성비 질문 7개에서 이름마다 나온 횟수(`cells_4w`)를 셈. `scripts/fetch-genrank.mjs`, `scripts/gift-words.mjs` |
| 같은 경로 | AI 답 원문을 읽고 셈(`/gift/`, `/why/`의 분석). `scripts/count-answers.mjs --all` |

순위와 상품 이름은 API 응답입니다. 나이 구분, 쉬운 설명, 시작된 해는 GenRank.com 데이터가 아니라 이 서비스에서 따로 쓴 것으로, `data/catalog.mjs`와 `public/years.js`에 있습니다. 쿠팡 링크, 사진 배너, 가격은 `public/partners.js`에 있습니다.

## 배포와 갱신

Vercel이 `scripts/vercel-build.mjs`로 순위를 받아 저장하고 페이지를 만듭니다. 방문할 때는 저장한 파일만 읽고 API를 부르지 않습니다. `.github/workflows/week.yml`이 매주 월요일과 화요일 아침에 다시 배포해 새 주 순위로 바꿉니다. 다른 곳에서 돌리려면 아래 두 값이 필요합니다.

- Vercel 환경 변수: `GENRANK_API_KEY`
- GitHub 비밀 값: `VERCEL_DEPLOY_HOOK`

API 키와 받은 순위 파일은 저장소에 올리지 않습니다.

## 쓴 도구

코드, SVG 그림, 쉬운 설명 글, 답변 분석은 Claude Code(Claude Opus 5.6)로 만들었습니다. 무엇을 만들지, 이름, 화면 방향은 사람이 정했습니다. 손주 목소리는 ElevenLabs(elevenlabs.io)의 `Sol`로 만들어 `public/voice/`에 두었습니다. 글꼴은 Pretendard(OFL), 상품 사진과 배너는 쿠팡 파트너스입니다.

출처: GenRank.com. 순위는 AI 답변에 자주 나온 차례이며 판매량이나 품질 순위가 아닙니다.
