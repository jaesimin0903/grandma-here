# 할머니 이거요!

할머니, 할아버지가 그림만 눌러 손주 선물을 고르는 웹 서비스입니다. https://grandma-here.vercel.app

**쓰는 때:** 손주 생일이 다음 주인데, 요즘 아이들이 무엇을 좋아하는지 모르고 이미 있는 것을 살까 걱정될 때.

1. 누구, 나이, 좋아하는 것, 종류, 언제. 그림을 다섯 번 누릅니다.
2. 나이에 맞는 종류별 선물이 GenRank.com 순위대로 나옵니다. 낯선 이름은 쉬운 말로 풀어 씁니다.
3. `아이 부모에게 물어보기`로 링크를 보내면, 부모는 `이미 있어요`를 한 번 눌러 답합니다.
4. 쿠팡에서 바로 봅니다. 다음에 오면 지난번 손주의 가게를 한 번에 엽니다.

## 데이터에서 찾은 것

2026년 12월 20일 주에 측정한 질문 52개의 AI 답 312편을 읽었습니다. 받을 아이에게 **이미 있는지 확인하라고 한 답은 1편**이었습니다. AI가 거의 말해 주지 않는 이 일을 이 서비스는 단추 하나로 합니다. 세는 코드는 `scripts/count-answers.mjs`(`npm run count`), 센 방법과 한계는 [/why/](https://grandma-here.vercel.app/why/)에, 숫자는 `data/facts.json`에 있습니다.

## 쓴 GenRank.com API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/categories/{key}/rankings?language=ko&limit=100` | 선물 종류 25개의 순위. `scripts/fetch-genrank.mjs` |
| `GET /api/v2/categories/{key}/questions?language=ko` | 선물 종류마다 측정한 질문을 찾음(`/why/`의 분석). `scripts/count-answers.mjs --all` |
| `GET /api/v2/questions/results?language=ko&slugs=…` | AI 답 원문을 읽고 셈(`/why/`의 분석). `scripts/count-answers.mjs` |

순위와 상품 이름은 API 응답입니다. 나이 구분과 쉬운 설명은 GenRank.com 데이터가 아니라 이 서비스에서 따로 쓴 것으로, `data/catalog.mjs`에 있습니다. 쿠팡 링크, 사진 배너, 가격은 `public/partners.js`에 있습니다.

## 실행

Node 20 이상과 Python 3이 필요합니다. 설치할 패키지는 없습니다.

```sh
GENRANK_API_KEY=... npm run data   # 순위를 받아 public/data.json에 저장
npm run build                      # 첫 화면 HTML, 종류별·상품별·나이별 페이지, sitemap.xml
npm run dev                        # http://localhost:4173
```

공유 그림을 다시 그릴 때만 `CHROME=크롬경로 npm run og`를 돌립니다.

## 배포와 갱신

Vercel이 `scripts/vercel-build.mjs`로 순위를 받아 저장하고 페이지를 만듭니다. 방문할 때는 저장한 파일만 읽고 API를 부르지 않습니다. `.github/workflows/week.yml`이 매주 월요일 다시 배포해 새 주 순위로 바꿉니다.

- Vercel 환경 변수: `GENRANK_API_KEY`
- GitHub 비밀 값: `VERCEL_DEPLOY_HOOK`

API 키와 받은 순위 파일은 저장소에 올리지 않습니다.

## 안 될 때

| 상황 | 화면 |
|---|---|
| 목록을 받기 전에 누름 | "선물 목록을 받고 있어요" |
| 3초가 넘게 걸림 | "인터넷이 느려요" |
| 20초가 넘거나 오류, 빈 목록 | "선물 목록을 불러오지 못했어요"와 다시 불러오기 |
| 물어본 선물이 이번 주 순위에서 빠짐 | "이번 주 목록에 없는 선물이에요"와 다시 고르기 |
| 빌드할 때 GenRank.com API 오류 | 저장된 순위로 만들고, 그것도 없으면 배포를 멈춰 이전 화면을 지킴 |

## 쓴 도구

코드, SVG 그림, 쉬운 설명 글, 답변 분석은 Claude Code(Claude Opus 5.6)로 만들었습니다. 무엇을 만들지, 이름, 화면 방향은 사람이 정했습니다. 글꼴은 Pretendard(OFL), 상품 사진과 배너는 쿠팡 파트너스입니다.

출처: GenRank.com. 순위는 AI 답변에 자주 나온 차례이며 판매량이나 품질 순위가 아닙니다.
