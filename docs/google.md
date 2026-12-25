# Google 로그인으로 쓰기 (선택)

**보통은 필요 없습니다.** 부모 폰은 번호로 잇습니다. 폰마다 번호를 넣는 대신 Google 계정으로 들어오고 싶을 때만 하세요. Google을 켜면 **새로 여는 폰**은 Google로 로그인하고, 번호로 이어 둔 폰은 그대로 쓸 수 있습니다.

**처음 설치할 때 켜는 것이 좋습니다.** 번호로 만든 가족의 어른에게는 이메일이 없어서, 나중에 켜려면 Supabase의 SQL Editor에서 어른마다 이메일을 넣어야 합니다.

```sql
update town.parent set email = lower('mom@example.com') where name = '엄마';
```

아래에서 ②는 Supabase 프로젝트 주소, ④는 앱 주소입니다.

## 1. Google 로그인 열쇠 만들기 (Google Cloud)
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

## 2. 로그인 잇기 (다시 Supabase)
1. **Authentication → Sign In / Providers**에서 **Google**을 켜고 ⑤를 넣어 저장합니다. **Email**은 끕니다.

   <img src="img/web-7-google.png" width="700" alt="Supabase에 Google 열쇠 넣기">

2. **Authentication → URL Configuration**에서 **Site URL**에 ④를 넣습니다.
3. 같은 화면의 **Redirect URLs**에 ④ 뒤에 `/phone`을 붙인 주소를 더합니다.

   ```text
   https://내앱.내계정.workers.dev/phone
   ```

   <img src="img/web-8-url.png" width="700" alt="돌아올 주소 넣기">

## 3. 문 닫기
함께 쓸 어른이 모두 한 번씩 로그인한 뒤, Supabase의 **Authentication → Sign In / Providers**에서 **Allow new users to sign up**을 끕니다. 나중에 어른을 더 넣을 때만 잠시 켭니다.

<img src="img/web-9-close.png" width="700" alt="새 가입 끄기">

## 안 될 때
| 이렇게 나와요 | 이렇게 하세요 |
|---|---|
| Google 화면에서 `redirect_uri_mismatch` | 승인된 리디렉션 URI가 `https://내프로젝트.supabase.co/auth/v1/callback`과 한 글자도 다르지 않은지 보세요. |
| Google 화면에서 `access_denied`, 앱이 차단됨 | Google Cloud의 **Audience → 테스트 사용자**에 그 이메일이 있는지 보세요. |
| Google 화면에서 `disallowed_useragent` | 카카오톡이나 인스타그램 안에서 연 것입니다. 사파리나 크롬에서 주소를 직접 여세요. |
| 로그인했는데 엉뚱한 주소로 가요 | Supabase **URL Configuration**의 Site URL과 Redirect URLs를 보세요. Redirect URLs는 `/phone`까지 넣습니다. |
| 처음 들어오는 계정이라 막혔어요 | Supabase에서 **Allow new users to sign up**을 잠시 켜고 로그인한 뒤 다시 끄세요. |
| 우리 가족으로 등록된 계정이 아니에요 | 먼저 들어온 어른이 폰의 **설정 → 우리 가족 → 어른 넣기**에서 그 이메일을 넣어야 합니다. |
