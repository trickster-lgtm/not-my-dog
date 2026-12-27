# 우리 개는 안 그래요

AI가 말한 품종의 모습을 그림으로 보고, 같이 사는 사람이 우리 개와 다른 말을 깎아 내는 화면입니다. 데려올지 고민하는 사람은 걱정되는 말만 골라 키우는 친구에게 묻습니다. 털 뭉치 하나하나가 [GenRank.com](https://www.genrank.com) API로 받은 AI 답에 실제로 나온 말이고, 답에 많이 나온 말일수록 뭉치가 큽니다. 자리마다 가장 큰 크기와 가장 작은 크기가 있어 크기가 수에 꼭 비례하지는 않습니다.

| 여는 순간 | 고쳐서 보내는 그림 | 친구네 개들과 나란히 | 데려오기 전에 묻기 |
|---|---|---|---|
| ![폰 첫 화면. 말티즈 그림의 털 뭉치마다 AI가 한 말이 적혀 있고, 아래에 질문별 답의 수, 그 말을 한 AI의 문장, "맞아", "아니야, 깎기", "완전 맞아" 단추가 있음](docs/first.png) | ![푸들 콩이의 그림. 아닌 말은 점선만 남고 완전 맞는 말은 빨강으로 칠해짐](docs/card.png) | ![푸들 콩이, 말티즈 두부, 시츄 보리, 포메라니안 몽이가 나란히 선 화면. 그림마다 깎은 말과 완전 맞는 말이 적혀 있음](docs/together.png) | ![털 없는 푸들 그림. AI가 거의 하지 않은 말은 점선이고, 물어볼 말 셋이 빨강으로 칠해짐](docs/ask.png) |

## 답을 세어 보니

2026년 10월 25일 주부터 12월 20일 주까지 9주 동안, 개와 고양이 품종을 물은 질문 8개에 AI가 한 답 528개를 셌습니다. 새 주가 더해지면 화면의 숫자가 바뀌고, 이 단락의 숫자는 12월 20일 주까지입니다.

- 푸들 이름이 나온 답 363개 가운데 239개가, 묻지 않았는데도 푸들이 똑똑하다고 했습니다. 관절을 조심하라는 답은 1개입니다.
- 스코티시 폴드는 답 55개 가운데 11개가 관절을 말했습니다.
- 비숑 프리제는 답 256개 가운데 눈물 자국이나 짖음, 관절처럼 조심할 말이 하나라도 나온 답이 13개입니다. 말티즈는 243개 가운데 105개입니다.
- 같은 말티즈도 물은 말에 따라 조심할 점이 뒤바뀝니다. 아파트에서 키우기 좋은 품종을 물은 답 가운데 말티즈가 나온 62개에는 짖음 주의가 30개, 눈물 자국이 2개입니다. 털 잘 안 빠지는 품종을 물은 답 가운데 말티즈가 나온 66개에는 짖음 주의가 3개, 눈물 자국이 28개입니다.

그래서 화면이 둘로 나뉩니다. AI가 많이 한 말은 키우는 사람이 고치고, AI가 거의 하지 않은 말은 데려오려는 사람이 키우는 사람에게 묻습니다. 이 수를 빼면 뭉치의 크기도, 점선도, 물어볼 말도 정할 수 없습니다.

## 쓰는 차례

**개나 고양이를 키우는 사람**
1. 품종을 고르면 AI가 말한 모습이 나옵니다. 뭉치를 누르면 어느 AI가 어느 질문에 어떤 문장으로 말했는지 보입니다.
2. 맞으면 두고, 아니면 깎고, 완전 맞으면 빨강으로 칠합니다. 우리 개 이름과 털색도 고릅니다. AI가 하지 않은 말은 직접 붙입니다.
3. 그림을 주소나 PNG 파일로 보냅니다.
4. 친구가 받은 화면에서 자기 개를 고르면 두 마리가 나란히 섭니다. 링크를 다시 보낼 때마다 한 마리씩 늘고, 여러 마리가 똑같이 깎은 말은 AI 답의 수와 같이 한 줄로 나옵니다.

**데려올지 고민하는 사람**
1. "데려올지 고민 중이야"를 누르면 털 없는 그림에 물어볼 만한 말이 놓입니다. AI가 거의 하지 않은 말은 점선입니다.
2. 걱정되는 말만 눌러 키우는 친구에게 보냅니다. 친구는 말마다 맞는지 고르고 한 줄을 덧붙입니다.
3. 돌아온 주소를 열면 집집마다의 답이 AI 답의 수 옆에 모입니다.
4. 데려온 뒤에는 그때 묻던 말마다 우리 집 답을 적습니다. 갓 데려와 모르는 것은 "아직 몰라", 병원에 간 적이 없으면 "아직 안 갔어"로 둡니다. 답해 준 친구에게 보내면 그 친구가 전에 한 답과 나란히 보입니다([lib/home.mjs](lib/home.mjs)).

질문마다 한 장씩, 그 질문의 답만으로 그린 페이지도 있습니다. 아파트에서 키우기 좋은 품종을 물었을 때와 털이 덜 빠지는 품종을 물었을 때 같은 말티즈의 털이 달라집니다.

다시 열었을 때 그사이 새 측정 주가 더해졌으면, 지난번에 깎은 말 가운데 새 답에 가장 많이 나온 하나를 골라, 새 답 몇 개에 또 나왔는지 한 번 알립니다. 고른 말, 이름, 한 줄은 쓰는 사람의 브라우저와 보낸 주소에만 남고 서버로 가지 않습니다.

모인 개들은 모두 링크 뒤에 실립니다([lib/gang.mjs](lib/gang.mjs)). 두 친구가 같은 링크에 따로 개를 넣어 링크가 둘로 갈라져도, 둘 다 연 기기에서 한 화면으로 합칩니다. 모임마다 따로 모으므로 다른 모임의 개와 섞이지 않습니다. 열두 마리까지 설 수 있고, 뺀 개는 뺀 기기에서 옛 링크를 다시 열어도 돌아오지 않습니다.

## 따로 열리는 주소

품종 30곳과 질문 8곳에 저마다 주소가 있습니다. 쪽마다 제목, 설명, 공유 그림이 다르고, 그림과 센 수와 AI의 문장이 처음 받는 HTML에 들어 있습니다. 첫 페이지 아래쪽에 모든 품종과 모든 질문으로 가는 링크가 있고, 품종 페이지에서도 다른 품종으로 바로 갈 수 있습니다. 전체 목록은 [sitemap.xml](https://trickster-lgtm.github.io/not-my-dog/sitemap.xml)에 있습니다.

| 주소 | 그 쪽에 있는 것 |
|---|---|
| `/<품종>/` | 개: [말티즈](https://trickster-lgtm.github.io/not-my-dog/maltese/), [푸들](https://trickster-lgtm.github.io/not-my-dog/poodle/), [비숑 프리제](https://trickster-lgtm.github.io/not-my-dog/bichon/), [시츄](https://trickster-lgtm.github.io/not-my-dog/shihtzu/), [포메라니안](https://trickster-lgtm.github.io/not-my-dog/pomeranian/), [리트리버](https://trickster-lgtm.github.io/not-my-dog/retriever/), [요크셔테리어](https://trickster-lgtm.github.io/not-my-dog/yorkie/), [슈나우저](https://trickster-lgtm.github.io/not-my-dog/schnauzer/), [웰시코기](https://trickster-lgtm.github.io/not-my-dog/corgi/), [사모예드](https://trickster-lgtm.github.io/not-my-dog/samoyed/), [보더 콜리](https://trickster-lgtm.github.io/not-my-dog/collie/), [치와와](https://trickster-lgtm.github.io/not-my-dog/chihuahua/), [진돗개](https://trickster-lgtm.github.io/not-my-dog/jindo/), [저먼 셰퍼드](https://trickster-lgtm.github.io/not-my-dog/shepherd/), [프렌치 불도그](https://trickster-lgtm.github.io/not-my-dog/frenchie/), [비글](https://trickster-lgtm.github.io/not-my-dog/beagle/), [퍼그](https://trickster-lgtm.github.io/not-my-dog/pug/), [카발리에](https://trickster-lgtm.github.io/not-my-dog/cavalier/), [꼬똥 드 툴레아](https://trickster-lgtm.github.io/not-my-dog/coton/), [믹스견](https://trickster-lgtm.github.io/not-my-dog/mixed/)<br>고양이: [랙돌](https://trickster-lgtm.github.io/not-my-dog/ragdoll/), [메인쿤](https://trickster-lgtm.github.io/not-my-dog/mainecoon/), [샴](https://trickster-lgtm.github.io/not-my-dog/siamese/), [코리안 쇼트헤어](https://trickster-lgtm.github.io/not-my-dog/koshort/), [스코티시 폴드](https://trickster-lgtm.github.io/not-my-dog/fold/), [러시안 블루](https://trickster-lgtm.github.io/not-my-dog/russian/), [브리티시 쇼트헤어](https://trickster-lgtm.github.io/not-my-dog/british/), [아비시니안](https://trickster-lgtm.github.io/not-my-dog/abyssinian/), [아메리칸 쇼트헤어](https://trickster-lgtm.github.io/not-my-dog/american/), [페르시안](https://trickster-lgtm.github.io/not-my-dog/persian/) |
| `/q/<질문>/` | [아파트에서 키우기 좋은 강아지 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/dog-breeds-apartment-living-ko/)<br>[훈련이 가장 쉬운 강아지 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/dog-breeds-easiest-train-ko/)<br>[가족에게 가장 좋은 강아지 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/dog-breeds-families-ko/)<br>[털 잘 안 빠지는 강아지 품종 추천해 줘](https://trickster-lgtm.github.io/not-my-dog/q/dogs-best-general/)<br>[키우기 좋은 중대형견 품종 뭐 있어?](https://trickster-lgtm.github.io/not-my-dog/q/dogs-best-general-2/)<br>[국내에서 많이 키우는 강아지 품종 순위 알려줘](https://trickster-lgtm.github.io/not-my-dog/q/dogs-best-general-3/)<br>[가장 애교 많은 고양이 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/cat-breeds-affectionate-ko/)<br>[가족에게 가장 좋은 고양이 품종은?](https://trickster-lgtm.github.io/not-my-dog/q/cat-breeds-families-ko/) |
| [`/together/`](https://trickster-lgtm.github.io/not-my-dog/together/) | 친구네 개들과 나란히 세우는 화면 |
| [`/home/`](https://trickster-lgtm.github.io/not-my-dog/home/) | 데려온 뒤 묻던 말에 답하는 화면 |

## 화면을 이렇게 정한 까닭

- **순서.** 전화 첫 화면에는 품종 고르는 칸, 키우는지 고민 중인지 고르는 칸, 그림, 고른 말 하나와 그 말을 한 AI의 문장, 답하는 단추 셋만 둡니다. 다른 질문, 다른 품종, 센 방법은 그 아래에 둡니다. 가장 먼저 누르는 것이 단추라서 전화에서는 단추가 화면 아래에 붙어 있습니다.
- **색.** 하얀 말티즈부터 까만 털까지 털색이 저마다 달라서 바탕은 회청색(`#dfe7ea`) 하나로 두고, 눈에 띄는 색은 빨강(`#c8321f`) 하나만 씁니다. 본문 글자(`#1d2a30`)와 바탕의 명암비는 11.7이고, 회색 글자(`#4a5a62`)는 5.7입니다. 바탕 위의 빨강 글자는 4.3이라 굵은 글자에만 씁니다.
- **글자.** 제목은 화면 폭에 따라 22에서 33픽셀, 본문은 16픽셀, AI의 문장은 17픽셀입니다. 그림 밖의 글자는 14픽셀보다 작지 않습니다. 그림 안에서 뭉치에 딸린 "답 44개" 같은 글자는 전화에서 12픽셀입니다. 줄은 낱말 중간에서 끊지 않습니다.
- **여백.** 전화에서는 좌우를 20픽셀 비우고 그림만 화면 끝까지 넓힙니다. 뭉치에 적힌 말이 커야 읽히기 때문입니다. 누르는 단추는 높이가 48픽셀 이상입니다.
- **그림.** 사진도 그림 생성 모델도 쓰지 않았습니다. 품종마다 귀, 주둥이, 다리 길이, 털 모양, 꼬리를 숫자로 적어 코드로 그립니다([lib/pet.mjs](lib/pet.mjs)).

폭마다 품종 30곳을 모두 열어 잽니다([scripts/play.mjs](scripts/play.mjs)). 어긋나면 배포하지 않습니다. AI의 문장 한 줄이 보이는지만은 배포하는 컴퓨터의 글꼴이 달라 알리기만 합니다. 크롬에서 화면 크기를 바꿔 잰 것이고, 실제 전화기로 잰 것은 아닙니다.

| 화면 | 보는 것 | 재다가 찾아 고친 것 |
|---|---|---|
| 전화 320, 360, 390픽셀 | 옆으로 넘치지 않음, 그림 속 말이 잘리지 않음, 글자 14픽셀 이상, 단추 48픽셀 이상 | 물음을 받은 친구의 적는 칸이 붙박은 단추에 가려서, 그 화면은 단추를 붙박지 않고 그림을 줄임 |
| 전화 390x664 | 깎기 단추와 AI의 문장 한 줄이 첫 화면에 같이 보임 | 낮은 화면에서 AI의 문장이 단추 밑으로 밀려서, 높이가 760픽셀 이하면 그림을 줄임 |
| 태블릿 768픽셀 | 전화와 같은 네 가지 | 품종 30곳에서 어긋난 곳 없음 |
| PC 1280픽셀 | 전화와 같은 네 가지 | 품종 30곳에서 어긋난 곳 없음 |
| PC 1024x640, 1366x650, 1920x950 | 그림과 깎기 단추가 첫 화면에 다 보임 | 단추가 첫 화면 밖에 있어서, 900픽셀부터 그림을 왼쪽, 말과 단추를 오른쪽에 나란히 둠 |

![PC 첫 화면. 왼쪽에 말티즈 그림이 크게 있고, 오른쪽에 고른 말과 AI의 문장, 단추 셋이 있음](docs/pc.png)

## 쓴 GenRank.com API

주소는 `https://www.genrank.com/api/v2`이고 `language=ko`로 부릅니다.

| 경로 | 쓰는 곳 | 건수 |
|---|---|---|
| `GET /runs?scope=national` | 새 측정 주가 끝났는지 확인 | 확인할 때마다 1 |
| `GET /questions/results?slugs=...` | 품종 질문 8개의 답 | 새 주마다 8 |

- 답 전체는 저장소에도 화면에도 두지 않습니다. 센 수와, 화면에 나오는 짧은 문장만 `data`에 둡니다. 문장마다 AI 이름과 측정 주를 적고 GenRank.com의 질문 페이지로 잇습니다.
- 브라우저는 API를 부르지 않습니다. 키는 저장소 비밀값에만 있고, `npm run check`가 만든 페이지에 키가 섞였는지 매번 찾습니다.

## 비었거나, 늦거나, 못 받았을 때

| 때 | 화면에 나오는 말 | 할 수 있는 일 | 처리하는 곳 |
|---|---|---|---|
| 자료가 2.5초 넘게 늦음 | 자료를 받는 데 시간이 걸리고 있어. 다 받으면 뭉치를 누를 수 있어. | 그림과 첫 문장이 먼저 보임 | [web/app.js 10줄](web/app.js#L10) |
| 자료를 못 받음 | 자료를 받지 못해서 뭉치를 누를 수 없어. | 다시 받기, 아래 링크로 다른 품종 보기 | [web/app.js 12~16줄](web/app.js#L12-L16) |
| 인터넷이 끊김 | 인터넷이 끊겨서 자료를 받지 못했어. 연결한 뒤 다시 받아 줘. | 다시 받기 | [web/app.js 14줄](web/app.js#L14) |
| 나란히 보는 화면과 데려온 뒤 화면에서 늦거나 못 받음 | 자료를 받지 못했어. | 다시 받기 | [web/together.js 10~15줄](web/together.js#L10-L15), [web/home.js 8~13줄](web/home.js#L8-L13) |
| 링크가 잘림 | 링크가 잘려서 읽지 못했어. 친구에게 다시 보내 달라고 해 줘. | 품종 화면은 그대로 쓸 수 있음 | [web/app.js 51줄](web/app.js#L51), [121줄](web/app.js#L121) |
| AI가 성격을 거의 말하지 않은 믹스견 | AI가 말해 준 게 없어서 털이 없어 | 주인이 직접 붙이기 | [lib/page.mjs 73줄](lib/page.mjs#L73) |
| 그 말을 한 답이 하나도 없음 | 하나도 하지 않은 말 | 키우는 친구에게 묻기 | [lib/page.mjs 32줄](lib/page.mjs#L32) |

늦음, 못 받음, 끊김은 크롬에서 일부러 만들어 이 표의 말이 그대로 나오는지 보고 그림으로 남깁니다([scripts/states.mjs](scripts/states.mjs), [docs/states](docs/states)).

## 새 측정 주를 받아 다시 세는 작업

[.github/workflows/site.yml](.github/workflows/site.yml)이 월요일부터 목요일까지 한국 시각 오전 9시 43분에 [scripts/update.mjs](scripts/update.mjs)를 돌립니다.

1. `GET /runs`를 한 번 불러 새로 끝난 주가 있는지 봅니다. 없으면 거기서 끝납니다.
2. 새 주면 질문 8개의 답을 받아 세고, 그 주의 수를 `data/weeks`에 더한 뒤 모든 주를 합쳐 `data/breeds.json`을 새로 씁니다.
3. 질문 하나라도 답이 5개보다 적으면 받지 않고 앞선 주의 화면을 그대로 둡니다([25~26줄](scripts/update.mjs#L25-L26)). API가 429나 503을 돌려주면 알려 준 시간만큼 기다렸다 다시 부르고, 네 번 안 되면 멈춥니다([lib/genrank.mjs 72~79줄](lib/genrank.mjs#L72-L79)).
4. 페이지와 공유 그림을 다시 만들고 검사를 모두 넘긴 뒤에만 자료를 저장하고 배포합니다.

## 셈하는 법

- 품종 이름이 든 문장과 그 아래에 딸린 문장만 그 품종의 말로 봅니다. 한 답에 같은 말이 여러 번 나와도 한 번입니다([lib/count.mjs](lib/count.mjs)).
- 품종 그림에는 그 품종이 나온 답 가운데 3개 이상이면서 100개 중 3개 이상인 말을, 많이 나온 차례로 여덟 가지까지 싣습니다. 한 번 실은 말은 새 주에 드물어져도 빼지 않습니다. 빼면 그 말을 깎아 보낸 링크의 그림이 달라지기 때문입니다.
- 질문이 이미 물은 말은 그 질문의 답에서 세지 않습니다. 털 잘 안 빠지는 품종을 물으면 털 이야기가 나오는 것이 당연하기 때문입니다. 화면에는 그 말 아래에 어느 질문의 답을 뺐는지 적습니다.
- 낱말 규칙([lib/breeds.mjs](lib/breeds.mjs))으로 셉니다. 여러 품종을 묶어 한 말은 이름이 나온 품종마다 셉니다.
- 규칙은 놓치는 말이 있어 화면의 수는 실제보다 적을 수 있습니다. 규칙을 고칠 때 보지 않은 답 100개를 무작위로 뽑아, AI 모델(Claude)이 규칙을 모르고 읽어 적은 말과 견줬습니다. 분명히 적힌 말 920개 가운데 129개(14%)를 놓쳤고, 규칙이 센 851개 가운데 14개가 틀렸습니다. "산책과 놀이를 챙겨야 한다"처럼 돌려 말한 것과, 목록에서 어느 품종의 말인지 가르지 못한 것을 많이 놓칩니다. "아이와 잘 지낸다", "말이 많다", "털이 많이 빠진다"는 분명히 적힌 것의 40%에서 60%만 셉니다.
- 비숑 프리제의 조심할 말은 더 넓은 낱말로 답 256개를 다시 훑고 원문을 읽어 13개로 맞췄습니다. 이 가운데 2개는 짖음을 고려하거나 살펴보고 입양하라는 말이라 보는 사람에 따라 갈릴 수 있습니다. 말티즈는 같은 방법으로 보니 규칙이 센 105개 말고 4개가 더 있고, 보는 사람에 따라 갈릴 답이 3개 있습니다. 이 답들은 화면의 수에 들어 있지 않습니다.
- 12월 20일 주까지 12개 이하로 나온 말은 규칙이 센 문장을 모두 읽었습니다. 그 뒤에 더해지는 주는 규칙으로만 셉니다.
- 숫자는 그 말이 나온 답의 수입니다. 사실일 확률도, 그 품종의 순위도 아닙니다. 건강 문제는 수의사에게 물어야 합니다.
- 믹스견은 털이 없습니다. 이름이 나온 답 92개 가운데 성격을 적은 답이 5개뿐이라, 주인이 처음부터 붙입니다. 믹스견의 답은 규칙으로 세지 않고 하나씩 읽어 나눴고 12월 20일 주까지입니다.

## 실행

Node.js 22 이상만 있으면 됩니다. 따로 설치하는 꾸러미는 없습니다. 자료가 들어 있어 API 키 없이도 페이지를 만들 수 있습니다.

```
npm test             # 시험
npm run build        # dist 폴더에 페이지 만들기
npm start            # http://127.0.0.1:4173/ 에서 보기

CHROME=<크롬 위치> npm run og          # 공유 그림 만들기. 아래 검사보다 먼저 돌림
npm run check                          # 끊긴 링크, 겹친 제목, 새어 나간 키와 답 원문 찾기
CHROME=<크롬 위치> npm run play        # 크롬에서 직접 눌러 보는 검사
CHROME=<크롬 위치> npm run states      # 자료가 늦거나 끊겼을 때의 안내 검사

GENRANK_API_KEY=... npm run update     # 새 측정 주의 답 더하기
```

윈도우 PowerShell에서는 `$env:CHROME="크롬 위치"`를 먼저 치고 `npm run og`를 돌립니다.

## 폴더

| 자리 | 하는 일 |
|---|---|
| `lib/count.mjs`, `lib/week.mjs` | 답에서 말을 세고 주마다 더하기 |
| `lib/pet.mjs` | 품종 그림. 화면, 공유 그림, PNG가 같은 코드를 씀 |
| `lib/state.mjs` | 고른 것을 주소에 싣고 읽기 |
| `web/app.js`, `web/style.css` | 화면 |
| `scripts` | 자료 받기, 페이지 만들기, 검사 |

기획과 그림, 화면, 코드, 이 글은 생성형 AI Claude로 만들었습니다. 센 수를 답 원문과 대조한 확인도 Claude로 했습니다. 코드의 허락 조건은 [MIT](LICENSE)이고, `data`의 AI 문장은 GenRank.com의 이용 조건을 따릅니다.
