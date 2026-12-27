# 우리 개는 안 그래요

AI가 말한 개와 고양이 품종을 그림으로 보고, 같이 사는 사람이 우리 개와 다른 말을 손가락으로 문질러 깎아 내는 화면입니다. 데려올지 고민하는 사람은 걱정되는 말만 골라 키우는 친구에게 묻습니다. 털 뭉치 하나하나가 [GenRank.com](https://www.genrank.com) API로 받은 AI 답에 실제로 나온 말입니다. 바로 써 보기: https://trickster-lgtm.github.io/not-my-dog/

| 여는 순간 | 고쳐서 보내는 그림 | 다음 주에 다시 자란 털 | 데려오기 전에 묻기 |
|---|---|---|---|
| ![폰 첫 화면](docs/first.png) | ![깎은 푸들 콩이](docs/card.png) | ![깎은 말을 새 답이 또 해서 다시 자란 콩이 털](docs/grown.png) | ![친구에게 물어볼 말을 고르는 화면](docs/ask.png) |
| 12월 20일 주까지의 답 | 이름과 고른 말은 보기 | 12월 20일 주에 세 가지를 깎고 12월 27일 주의 답을 더한 화면. 답의 수는 실제 | 12월 20일 주까지의 답 |

## 실행

Node.js 22 이상만 있으면 됩니다. 설치할 꾸러미가 없고, 자료가 들어 있어 API 키 없이도 돌아갑니다.

```
npm test             # 시험
npm run build        # dist 폴더에 페이지 만들기
npm start            # http://127.0.0.1:4173/ 에서 보기
GENRANK_API_KEY=... npm run update     # 새 측정 주의 답 더하기

CHROME=<크롬 위치> npm run og          # 공유 그림
npm run check                          # 끊긴 링크와 새어 나간 키 찾기
CHROME=<크롬 위치> npm run play        # 크롬에서 눌러 보기
CHROME=<크롬 위치> npm run states      # 늦거나 끊겼을 때의 안내
```

## 쓴 GenRank.com API

주소는 `https://www.genrank.com/api/v2`이고 `language=ko`로 부릅니다. 부르는 코드는 [scripts/update.mjs](scripts/update.mjs)입니다.

| 경로 | 쓰는 곳 | 건수 |
|---|---|---|
| `GET /runs?scope=national` | 새 측정 주가 끝났는지 확인 | 확인할 때마다 1 |
| `GET /questions/results?slugs=...` | 품종 질문 8개의 답 | 새 주마다 8 |

브라우저는 API를 부르지 않습니다. 키는 실행할 때 환경 변수나 저장소 밖의 파일에서 읽고, 저장소와 화면에는 없습니다. 답 전체는 저장소에도 화면에도 두지 않고, 센 수와 화면에 나오는 짧은 문장만 `data`에 둡니다.

## 비었거나, 늦거나, 못 받았을 때

| 때 | 화면에 나오는 말 | 처리하는 곳 |
|---|---|---|
| 2.5초 넘게 늦음 | 자료를 받는 데 시간이 걸리고 있어. | [web/app.js 11줄](web/app.js#L11) |
| 못 받음 | 자료를 받지 못해서 뭉치를 누를 수 없어. (다시 받기 단추) | [web/app.js 13~17줄](web/app.js#L13-L17) |
| 인터넷이 끊김 | 인터넷이 끊겨서 자료를 받지 못했어. (다시 받기 단추) | [web/app.js 15줄](web/app.js#L15) |
| 링크가 잘림 | 링크가 잘려서 읽지 못했어. | [web/app.js 133줄](web/app.js#L133) |
| AI가 성격을 말하지 않은 믹스견 | AI가 말해 준 게 없어서 털이 없어 | [lib/page.mjs 73줄](lib/page.mjs#L73) |

그림과 첫 문장은 자료가 없어도 보입니다. 화면은 [docs/states](docs/states)에 있습니다.

## 새 측정 주

[.github/workflows/site.yml](.github/workflows/site.yml)이 월요일부터 목요일까지 오전 9시 43분에 새 주를 확인합니다. 새 주면 답을 받아 세고, 페이지를 다시 만들고, 시험과 링크 검사, 크롬에서 눌러 보기를 넘긴 뒤에 배포합니다. 답이 모자라면 앞선 주의 화면을 그대로 둡니다([scripts/update.mjs 25~26줄](scripts/update.mjs#L25-L26)). 지난번에 깎은 말을 새 답이 또 했으면 그 자리의 털이 다시 자라 있습니다([lib/page.mjs의 grownBack](lib/page.mjs)). 다음 답이 오는 날은 `next.ics`로 달력에 넣습니다.

## 따로 열리는 주소

품종 30곳과 질문 8곳에 저마다 주소, 제목, 설명, 공유 그림이 있습니다. [푸들](https://trickster-lgtm.github.io/not-my-dog/poodle/), [랙돌](https://trickster-lgtm.github.io/not-my-dog/ragdoll/), [아파트에서 키우기 좋은 강아지 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/dog-breeds-apartment-living-ko/) 같은 곳입니다. [전체 목록](docs/addresses.md), [sitemap.xml](https://trickster-lgtm.github.io/not-my-dog/sitemap.xml). 만드는 코드는 [scripts/build.mjs](scripts/build.mjs)입니다.

## 휴대폰에서 잰 것

크롬에서 화면 크기를 바꿔 가며 잽니다([scripts/play.mjs](scripts/play.mjs)). 꾸밈은 [web/style.css](web/style.css) 하나입니다. 실제 전화기로 잰 것은 아닙니다. 어긋나면 배포하지 않고, 둘째 줄의 AI 문장만은 배포하는 컴퓨터의 글꼴이 달라 알리기만 합니다.

| 화면 | 연 페이지 | 보는 것 |
|---|---|---|
| 폭 320, 360, 390, 768, 1280픽셀 | 품종 30곳 | 옆으로 넘치지 않음, 그림 속 말이 잘리지 않음, 그림 밖 글자 14픽셀 이상, 단추 48픽셀 이상 |
| 전화 390x664 | 첫 페이지 | 깎기 단추와 AI의 문장 한 줄이 첫 화면에 같이 보임 |
| PC 1024x640, 1366x650, 1920x950 | 믹스견을 뺀 29곳 | 그림과 깎기 단추가 첫 화면에 다 보임 |

## 더 읽을 것

[쓰는 차례와 폴더](docs/using.md), [답을 세는 법과 찾은 것](docs/counting.md), [화면을 정한 까닭](docs/design.md)

기획과 그림, 화면, 코드, 이 글은 생성형 AI Claude로 만들었습니다. 센 수를 답 원문과 대조한 확인도 Claude로 했습니다. 코드의 허락 조건은 [MIT](LICENSE)이고, `data`의 AI 문장은 GenRank.com의 이용 조건을 따릅니다.
