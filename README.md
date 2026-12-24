# 우리집 마을

안 쓰는 아이패드를 거실에 세워 두고 쓰는 가족 앱입니다. 아이가 할 일을 하면 스티커가 쌓이고, 스티커로 블록 마을을 짓고 소원을 이룹니다. 4~7세와 초등 1~4학년, 나이에 맞춰 바뀝니다.

![아이패드 홈 화면](docs/img/pad-home.png)

- **우리 가족만** 들어옵니다. 데이터는 내 계정의 데이터베이스에 저장됩니다.
- **오래된 아이패드**(iOS 12, 아이패드 미니 2)에 맞춰 만들었습니다.
- 부모는 **자기 폰**에서 확인하고 고칩니다.

[소개 영상 보기](docs/img/reel.mp4) · [설정 영상 보기](docs/img/setup.mp4)

| 할 일 | 마을 | 배우기 |
|---|---|---|
| ![할 일](docs/img/pad-todo.png) | ![마을](docs/img/pad-town.png) | ![배우기](docs/img/pad-learn-5.png) |
| **일정과 날씨** | **아침·저녁 순서** | **소원** |
| ![일정](docs/img/pad-cal.png) | ![순서](docs/img/pad-flow.png) | ![소원](docs/img/pad-wish.png) |

## 시작하기
1. [설치 매뉴얼](docs/install.md): 처음부터 아이패드에 띄우기까지. 코드를 고칠 일은 없습니다.
2. [사용 설명서](docs/guide.md): 아이패드와 부모 폰에서 할 수 있는 것
3. [막혔을 때](docs/help.md): 자주 막히는 곳과 푸는 법
4. [문제 늘리고 고치기](docs/questions.md): AI에게 부탁하는 글, 직접 쓰는 양식
5. [고치고 업데이트하기](docs/extend.md): AI에게 부탁하는 법, 배포, 되돌리기, 새 문제 받기

## 준비물
- 가로로 세워 둘 아이패드, 부모의 폰, 설치할 때 쓸 PC
- 계정 네 개: GitHub, Supabase, Cloudflare, Google. Supabase와 Cloudflare는 무료 요금제로 시작할 수 있고, 한도는 각 서비스의 기준을 따릅니다.

## 알아 둘 것
- 배우기의 영어 신문과 독해는 AI가 쓴 글입니다. 부모가 읽고 승인해야 아이에게 보입니다.
- 날씨는 [Open-Meteo](https://open-meteo.com/)(CC BY 4.0)에서 받습니다. 무료 사용은 비상업용입니다. 위치는 한국 안에서만 저장됩니다.
- 앱의 구조와 규칙은 [만드는 사람을 위한 문서](docs/dev.md)에 있습니다.

## 사용 범위
개인과 가족이 쓰는 것, 고쳐 쓰는 것, 비상업 목적으로 나누는 것은 자유입니다. 판매나 유료 서비스 같은 상업적 이용은 허용하지 않습니다. 정확한 조건은 [LICENSE.md](LICENSE.md)(PolyForm Noncommercial 1.0.0)를 따릅니다. 알파벳 소리는 따로 [CC0](src/phonics/README.md)입니다.
