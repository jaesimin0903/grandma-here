# 할머니 이거요!

손주에게서 전화가 옵니다. 받으면 손주 또래가 갖고 싶은 선물을 하나씩 말로 알려 주는, 할머니와 할아버지를 위한 웹 서비스입니다. https://grandma-here.vercel.app

**쓰는 때:** 손주 생일이 다음 주인데, 요즘 아이들이 무엇을 좋아하는지 모르고 이미 있는 것을 살까 걱정될 때.

1. `전화 받기`를 누르고 손주 나이를 고릅니다.
2. 손주 또래가 GenRank.com 순위의 선물을 쉬운 말로 하나씩 말합니다(미리 만든 AI 목소리, 녹음이 없는 상품은 휴대폰의 음성 합성). `다른 거 없니?`를 누르면 다음 선물을 말합니다.
3. `그래, 이걸로 하자`를 누르면 이미 있는지 아이 부모에게 링크로 물어보고, 쿠팡에서 봅니다. 부모는 한 번 눌러 답합니다.
4. 손주 생일을 고르면 휴대폰 달력에 넣을 일정을 만들어 줍니다. 해마다 생일 2주 전에 알림이 오고, 그 주소를 누르면 손주에게서 다시 전화가 옵니다. 첫 화면에는 생일까지 남은 날이 나옵니다.

천천히 보고 싶으면 `그림으로 고르기`로 누구, 나이, 좋아하는 것, 종류, 언제를 골라 선물 가게를 엽니다.

<img src="docs/1-start.jpg" width="190" alt="첫 화면. 손주에게서 전화가 온다"> <img src="docs/2-who.jpg" width="190" alt="손주 나이를 고르는 화면"> <img src="docs/3-call.jpg" width="190" alt="손주가 레고 블록을 말하고, 1932년에 시작한 회사라고 알려 주는 화면"> <img src="docs/4-why.jpg" width="190" alt="40년 넘은 이름을 연도와 출처로 보여 주는 화면"> <img src="docs/5-birthday.jpg" width="190" alt="손주 생일까지 남은 날과 달력에 넣는 단추">

## 데이터에서 찾은 것

**요즘 손주 선물 1위, 25개 가운데 15개는 40년 넘은 이름입니다.** (2026년 12월 20일 주)

레고 1932년, 산리오 1960년, 강아지 똥 1969년, 라미 사파리 1980년. GenRank.com 순위 1위에 그 이름이 시작된 해를 붙여 보니, 요즘 선물이 할머니에게 다 낯선 것은 아니었습니다. 그래서 전화 화면에서 "할머니도 아실지 몰라요. 1932년에 시작한 회사예요"라고 알려 드립니다.

- 연도와 출처는 `public/years.js`에 있고, 빌드할 때 그 주 1위와 맞춰 다시 셉니다.
- 15개 가운데 4개(AMD, 애플, 삼성 2개)는 회사가 오래됐고 상품은 새것입니다.
- AI 답 312편 가운데 레고를 말한 답은 7편이고, 레고가 시작된 해를 알려 준 답은 0편입니다. 할머니, 할아버지, 손주라는 말은 312편에 0번 나옵니다.

목록과 AI 답변 원문, 센 방법과 한계는 [/why/](https://grandma-here.vercel.app/why/)에 있습니다. AI 답을 세는 코드는 `scripts/count-answers.mjs`(`npm run count`), 그 숫자는 `data/facts.json`에 있습니다.

## 화면과 코드

| 기능 | 주소나 코드 |
|---|---|
| 첫 화면 HTML에 든 나이별 실제 순위와 GenRank.com 링크 | `/`, `scripts/build.mjs`의 `more` |
| 전화 화면 | `public/app.js`의 `who`, `call`, `take` |
| 종류마다 따로 열리는 주소 25개 | [/g/products-baby-toys/](https://grandma-here.vercel.app/g/products-baby-toys/) |
| 상품마다 따로 열리는 주소 151개 | [/g/products-baby-toys/레고/](https://grandma-here.vercel.app/g/products-baby-toys/%EB%A0%88%EA%B3%A0/) |
| 나이마다 따로 열리는 주소 5개 | [/age/e/](https://grandma-here.vercel.app/age/e/) |
| 페이지마다 다른 제목, 설명, 공유 그림 | `scripts/build.mjs`의 `page`, `public/og/` |
| 상품마다 붙는 순위, 측정 주, GenRank.com 링크 | `public/start.js`의 `rankTag`, `rankPage` |
| 생일 2주 전 알림(.ics 파일, 구글 달력) | `public/birthday.js`, `public/app.js`의 `birth` |
| 오래된 이름 알림 | `public/years.js`의 `oldName` |
| 느림, 끊김, 오류, 빈 목록 안내 | `public/load.js`, `public/index.html`의 `codeFailed` |

## 쓴 GenRank.com API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/categories/{key}/rankings?language=ko&limit=100` | 선물 종류 25개의 순위. `scripts/fetch-genrank.mjs` |
| `GET /api/v2/categories/{key}/questions?language=ko` | 선물 종류마다 측정한 질문을 찾음(`/why/`의 분석). `scripts/count-answers.mjs --all` |
| `GET /api/v2/questions/results?language=ko&slugs=…` | AI 답 원문을 읽고 셈(`/why/`의 분석). `scripts/count-answers.mjs` |

순위와 상품 이름은 API 응답입니다. 나이 구분, 쉬운 설명, 시작된 해는 GenRank.com 데이터가 아니라 이 서비스에서 따로 쓴 것으로, `data/catalog.mjs`와 `public/years.js`에 있습니다. 쿠팡 링크, 사진 배너, 가격은 `public/partners.js`에 있습니다.

## 실행

Node 20 이상과 Python 3이 필요합니다. 설치할 패키지는 없습니다.

```sh
GENRANK_API_KEY=... npm run data   # 순위를 받아 public/data.json에 저장
npm run build                      # 첫 화면 HTML, 종류별·상품별·나이별 페이지, sitemap.xml
npm run dev                        # http://localhost:4173
```

공유 그림을 다시 그릴 때만 `CHROME=크롬경로 npm run og`를 돌립니다.

## 배포와 갱신

Vercel이 `scripts/vercel-build.mjs`로 순위를 받아 저장하고 페이지를 만듭니다. 방문할 때는 저장한 파일만 읽고 API를 부르지 않습니다. `.github/workflows/week.yml`이 매주 월요일 다시 배포해 새 주 순위로 바꾸도록 되어 있고, 아래 두 값을 넣어야 돌아갑니다.

- Vercel 환경 변수: `GENRANK_API_KEY`
- GitHub 비밀 값: `VERCEL_DEPLOY_HOOK`

API 키와 받은 순위 파일은 저장소에 올리지 않습니다.

## 안 될 때

목록을 받는 코드와 안내 문구는 `public/load.js`에 있습니다. 아래 사진은 목록 요청을 실제로 막거나 늦춰서 찍었습니다(`scripts/shots.mjs`).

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

## 쓴 도구

코드, SVG 그림, 쉬운 설명 글, 답변 분석은 Claude Code(Claude Opus 5.6)로 만들었습니다. 무엇을 만들지, 이름, 화면 방향은 사람이 정했습니다. 손주 목소리는 ElevenLabs(elevenlabs.io)의 `Sol`로 만들어 `public/voice/`에 두었습니다. 글꼴은 Pretendard(OFL), 상품 사진과 배너는 쿠팡 파트너스입니다.

출처: GenRank.com. 순위는 AI 답변에 자주 나온 차례이며 판매량이나 품질 순위가 아닙니다.
