# 설치 매뉴얼

혼자 하기 어려우면 [AI에게 물어보며 설치하는 요청문](../README.md#방법-2-ai에게-물어보며)을 쓰세요.

PC에서 1~4번을 하고, 폰에서 5번, 아이패드에서 6번을 합니다. **순서를 바꾸면 주소가 아직 없어 다시 돌아와야 하니** 차례대로 해 주세요.

메모장을 하나 열어 두세요. 아래 다섯 가지를 적으며 갑니다. 비밀번호와 보안 비밀은 메신저나 대화창에 붙이지 마세요.

| 적을 것 | 나오는 곳 |
|---|---|
| ① 설치 번호 8자리 | 1번 |
| ② 프로젝트 주소 `https://….supabase.co` | 1번 |
| ③ 공개용 키 `sb_publishable_…` | 1번 |
| ④ 앱 주소 `https://….workers.dev` | 2번 |
| ⑤ Google 클라이언트 ID와 보안 비밀 | 3번 |

그림의 빨간 번호 순서대로 누르거나 넣으면 됩니다. "안내 그림"이라고 적힌 것은 다른 회사 화면을 알아보기 쉽게 그린 것이라 실제 모양과 조금 다를 수 있습니다. 메뉴와 단추 이름을 보고 찾으세요.

## 1. 데이터베이스 만들기 (Supabase)
1. [supabase.com](https://supabase.com/dashboard)에 가입하고 **New project**를 누릅니다. 이름은 마음대로, 지역은 **Seoul**을 고릅니다. 데이터베이스 비밀번호는 따로 보관하세요. 무료 요금제는 **켜져 있는 프로젝트가 두 개까지**입니다. 이미 두 개를 쓰고 있다면 [막혔을 때](help.md#설치하면서)를 먼저 보세요.

   <img src="img/web-1-new.png" width="700" alt="새 프로젝트 만들기">

2. 이 저장소의 [db/install.sql](../db/install.sql)을 열고 오른쪽 위 **복사 단추**(Copy raw file)를 누릅니다.
3. Supabase 왼쪽 메뉴의 **SQL Editor**에 통째로 붙여 넣고 **Run**을 누릅니다. 확인 창이 나오면 실행을 고릅니다.
4. 결과에 나온 **설치 번호 8자리**를 ①에 적습니다. 7일 안에 한 번만 쓸 수 있습니다.

   <img src="img/web-2-sql.png" width="700" alt="SQL 붙여 넣고 실행하기">

5. 위쪽 **Connect**나 **Project Settings → API Keys**에서 프로젝트 주소를 ②에, **Publishable key**를 ③에 적습니다. `sb_secret_`으로 시작하는 키는 쓰지 않습니다.

   <img src="img/web-3-key.png" width="700" alt="프로젝트 주소와 공개용 키">

## 2. 앱 올리기 (Cloudflare)
1. 아래 단추를 누르고 Cloudflare와 GitHub에 로그인합니다. 이 앱이 내 GitHub에 복사되고 바로 올라갑니다.

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/findot-ai/our-town)

2. 새 저장소는 **비공개(private)** 로 둡니다.
3. `SUPABASE_URL`에 ②, `SUPABASE_KEY`에 ③을 넣고 **Create and deploy**를 누릅니다.

   <img src="img/web-4-deploy.png" width="700" alt="Cloudflare에 올리기">

4. 끝나면 나오는 앱 주소를 ④에 적습니다. 열었을 때 "이 아이패드를 등록해요"가 보이면 된 것입니다.

## 3. Google 로그인 열쇠 만들기 (Google Cloud)
1. [Google Cloud](https://console.cloud.google.com/)에서 새 프로젝트를 만들고 [Google Auth Platform](https://console.cloud.google.com/auth/overview)을 엽니다. 처음이면 앱 이름과 이메일을 넣고, 사용자 유형은 **External(외부)** 을 고릅니다.
2. [Audience(대상)](https://console.cloud.google.com/auth/audience)에서 앱을 **테스트** 상태로 두고, **테스트 사용자**에 함께 쓸 어른의 Google 이메일을 모두 넣습니다.

   <img src="img/web-5-test.png" width="700" alt="테스트 사용자 넣기">

3. [Clients(클라이언트)](https://console.cloud.google.com/auth/clients)에서 새 클라이언트를 만듭니다. 유형은 **Web application(웹 애플리케이션)** 입니다.
4. **Authorized redirect URIs(승인된 리디렉션 URI)** 에 ② 뒤에 `/auth/v1/callback`을 붙인 주소를 넣습니다.

   ```text
   https://내프로젝트.supabase.co/auth/v1/callback
   ```

   <img src="img/web-6-client.png" width="700" alt="클라이언트 만들기">

5. 만들어진 클라이언트 ID와 보안 비밀을 ⑤에 적습니다.

## 4. 로그인 잇기 (다시 Supabase)
1. **Authentication → Sign In / Providers**에서 **Google**을 켜고 ⑤를 넣어 저장합니다. **Email**은 끕니다.

   <img src="img/web-7-google.png" width="700" alt="Supabase에 Google 열쇠 넣기">

2. **Authentication → URL Configuration**에서 **Site URL**에 ④를 넣습니다.
3. 같은 화면의 **Redirect URLs**에 ④ 뒤에 `/phone`을 붙인 주소를 더합니다.

   ```text
   https://내앱.내계정.workers.dev/phone
   ```

   <img src="img/web-8-url.png" width="700" alt="돌아올 주소 넣기">

## 5. 우리 집 설정하기 (폰)
④ 뒤에 `/phone`을 붙인 주소를 폰의 사파리나 크롬에서 열고 Google로 로그인합니다. 카카오톡이나 인스타그램 안에서 열면 Google 로그인이 막힙니다.

전체 과정은 이렇게 흘러갑니다.

<img src="img/setup.gif" width="300" alt="설치 번호를 넣고 아이를 더해 마을을 여는 과정">

| ① 로그인 | ② 설치 번호와 내 이름 | ③ 아이 이름과 나이 |
|---|---|---|
| <img src="img/setup-0.png" width="230" alt="① 로그인"> | <img src="img/setup-1.png" width="230" alt="② 설치 번호와 내 이름"> | <img src="img/setup-2.png" width="230" alt="③ 아이 이름과 나이"> |

| ④ 쓸 기능 | ⑤ 첫 할 일 | ⑥ 함께 쓸 어른 |
|---|---|---|
| <img src="img/setup-3.png" width="230" alt="④ 쓸 기능"> | <img src="img/setup-4.png" width="230" alt="⑤ 첫 할 일"> | <img src="img/setup-5.png" width="230" alt="⑥ 함께 쓸 어른"> |

- ② 이름은 아이가 부르는 말로 적습니다. 엄마, 아빠, 할머니처럼요.
- ③ 아이가 더 있으면 **아이 더 넣기**를 누릅니다. 4명까지 넣을 수 있습니다. 4~7세는 세는 나이입니다.
- ④ 켜짐, 꺼짐을 누르면 바뀝니다. 나중에 설정에서 다시 켤 수 있습니다.
- ⑤ 진한 것이 고른 것입니다. 누르면 빠집니다.
- ⑥ 혼자 쓰면 비워 두고 **마을 열기**를 누릅니다.

아래처럼 아이패드 등록 번호가 나옵니다. 10분 동안 쓸 수 있고, 지나면 새 번호를 받으면 됩니다.

<img src="img/setup-6.png" width="230" alt="아이패드 등록 번호">

## 6. 아이패드 잇기
1. 아이패드 사파리에서 ④를 엽니다.
2. 공유 단추에서 **홈 화면에 추가**를 누르고, 생긴 아이콘으로 엽니다. 이렇게 해야 주소창 없이 크게 나옵니다.
3. 폰에 나온 번호를 누르고 **확인**을 누릅니다.

   <img src="img/pad-pair.png" width="560" alt="아이패드에 번호 넣기">

4. 아이마다 종족을 고르면 시작입니다.

   <img src="img/pad-tribe.png" width="560" alt="종족 고르기">

5. 계속 켜 두려면 아이패드의 **설정 → 디스플레이 및 밝기 → 자동 잠금**을 **안 함**으로 바꿉니다.

## 7. 문 닫기
함께 쓸 어른이 모두 한 번씩 로그인한 뒤, Supabase의 **Authentication → Sign In / Providers**에서 **Allow new users to sign up**을 끕니다. 나중에 어른을 더 넣을 때만 잠시 켭니다.

<img src="img/web-9-close.png" width="700" alt="새 가입 끄기">

## 더 하고 싶다면
| 가족 캘린더 | 날씨와 우산 | 폰 알림 |
|---|---|---|
| <img src="img/set-cal.png" width="230" alt="가족 캘린더"> | <img src="img/set-sky.png" width="230" alt="날씨와 우산"> | <img src="img/set-push.png" width="230" alt="폰 알림"> |

- **가족 캘린더**: 부모 폰의 **설정 → 쓸 기능**에서 일정과 날씨를 켭니다. PC의 구글 캘린더에서 **설정 → 캘린더 통합 → iCal 형식의 비공개 주소**를 복사해 넣습니다. 이 주소를 아는 사람은 일정을 모두 볼 수 있으니 남에게 보내지 마세요.
- **날씨와 우산**: 집에서 **우리 집 위치 저장**을 누르고 알림 시각을 고릅니다.
- **폰 알림**: **알림 열쇠 만들기**를 누르고 나오는 안내를 따라 합니다. 아이폰은 iOS 16.4부터, 홈 화면에 추가한 앱에서만 됩니다.

막히면 [막혔을 때](help.md)를 보세요. 문제를 늘리고 싶으면 [문제 늘리고 고치기](questions.md), 기능을 더하고 싶으면 [고치고 업데이트하기](extend.md)를 보세요.
