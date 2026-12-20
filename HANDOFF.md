# 인수인계: APEX of SPORTS 선수 유튜브 월간 리포트 자동화

이 문서는 다른 AI 또는 새 작업 세션이 이 프로젝트를 이어받기 위한 정리입니다. (작성 2026-12-13, 갱신 2026-12-20)

## 1. 목표

- 리그 오브 레전드 프로 선수 2명의 공식 유튜브 채널에, 인터넷 방송을 재편집한 롱폼 영상을 매달 4편 올리고 있음
- 매달 **사후결과보고서**를 클라이언트에게 보내야 함
- 보고서는 **웹페이지 링크** 하나로 보냄. 이달 업로드한 롱폼 4편이 임베드되어 바로 재생되고, 채널 분석이 자세히 들어감
- 발신 명의는 **APEX of SPORTS (AOS 컴퍼니)**. 로고·키비주얼 사용
- **매월 12일**에 자동으로 지난달 리포트를 만들고 **이메일로 링크**를 보내는 것이 최종 목표 (발송 설정은 아래 9번)
- 사용자는 비개발자. 모든 안내와 답변은 **한국어로만** 해야 함

## 2. 대상 채널

- 제카: 채널이 Google 계정(김건우 gunwoo8952@gmail.com)에 직접 연결됨 → Apps Script 기본 서비스로 수집
- 표식: 채널 **다표너TV 는 브랜드 계정**(관리 계정: 창현홍 zhstpsxm22@naver.com) → Apps Script 기본 서비스가 Forbidden 이라 별도 OAuth 로 수집 (아래 10번)

| slug | 선수 | 소속 | 채널 | 주소 | 총 구독자(12월 기준) |
|---|---|---|---|---|---|
| `zeka` | 제카 (ZEKA) | 한화생명e스포츠 | ZEKA (제카77) | https://www.youtube.com/@Zeka_77 | 약 12,220 |
| `pyosik` | 표식 (PYOSIK) | 농심레드포스 | 다표너TV | https://www.youtube.com/@pyosik-e8j | 약 13,680 |

API 테스트로 확인한 **2026년 11월 실제 수치** (Studio와 일치 확인 완료):
- 제카: 조회수 28,440 / 시청 시간 9,211분(약 154시간) / 신규 구독 151
- 표식: 조회수 34,557 / 시청 시간 11,539분(약 192시간) / 신규 구독 65

## 3. 저장소와 호스팅

- GitHub 저장소: `pionixlab/AOS-REPORTS` (Public, 브랜치 `main`)
- GitHub Pages 주소: `https://pionixlab.github.io/AOS-REPORTS/`
  - Pages 켜짐 (main / root, 2026-12-14 확인)
- 시안: `/sample/zeka/`, `/sample/pyosik/` (예시 수치, 상단에 "시안" 띠 표시)
- 저장소가 Public이라 리포트 데이터(JSON)도 공개됨. 사용자에게 알렸고, 실제 데이터 올리기 전 공개 범위 결정이 남아 있음

### 폴더 구성
```
index.html                 첫 화면 (APEX 로고만)
template.html              월별 리포트 페이지 원본 (모든 리포트 index.html 은 이 파일 복사본)
assets/report.css          디자인 (body 클래스 zeka=오렌지, pyosik=레드 테마)
assets/report.js           data.json 을 읽어 화면을 그림
assets/brand/              APEX of SPORTS 로고·키비주얼 (logo-h-white.webp, kv-gradient.webp 등)
assets/players/<slug>/     profile.webp(정사각), bg.webp(16:9 배경)
sample/<slug>/             시안 (index.html + data.json)
raw/<slug>/<YYYY-MM>.json  Apps Script 가 매달 올리는 원본 분석 데이터
<slug>/<YYYY-MM>/          실제 월별 리포트 (index.html + data.json) ← 매달 만들어야 함
tools/apps-script/Code.gs  분석 데이터 자동 수집 스크립트 (제카용, 채널 소유 계정마다 하나)
tools/apps-script/Code-pyosik.gs  표식용 사본 (CONFIG 만 다름, 브랜드 계정 OAuth 클라이언트 ID 포함). Code.gs 고치면 같이 고칠 것
oauth/                     브랜드 계정 승인 후 돌아오는 페이지 (승인 코드를 보여 주고 복사 버튼 제공)
privacy/                   OAuth 앱용 개인정보처리방침 페이지
tools/apps-script/Mailer.gs  링크 메일 발송 스크립트 (richlee@pionixlab.com 계정)
tools/apps-script/설정방법.md  사용자용 설정 안내
tools/make_sample.py       시안 예시 데이터 생성기
```

리포트 페이지는 `../../assets/` 경로를 쓰므로 **반드시 저장소 루트에서 2단계 깊이 폴더**(`zeka/2026-11/`)에 둬야 함.
브라우저 캐시 때문에 고친 내용이 안 보이는 일을 막으려고 report.js 는 data.json 을 `cache: 'no-cache'` 로 읽고, template.html 은 `report.css?v=…`·`report.js?v=…` 로 불러옴. **assets/report.js·report.css 를 고치면 template.html 의 `?v=` 값을 올리고 모든 리포트 index.html 에 다시 복사**할 것.

## 4. 리포트 구성 (data.json 이 채우는 내용)

표지(선수 배경·프로필·"YYYY년 M월 REPORT"·채널 링크) → 이달의 요약(한 줄 결론, 핵심 지표 6개와 전월 대비·6개월 추이, 핵심 포인트 3개) → 롱폼(임베드, 영상별 조회수·첫 7일 조회수·시청 시간·지속률·참여율·구독 유입, 시청 지속 곡선, 비교표) → 채널 추이(일별 조회수, 6개월 추이, 롱폼/쇼츠/라이브 기여, 요일별, 이달 많이 본 영상) → 유입·검색(유입 경로, 검색어 상위 10) → 시청자(연령·성별·기기·국가) → 구독자(신규·취소·총, 구독자 시청 비율, 구독 유도 영상) → 이달의 정리(잘된 점·보완 포인트) → 지표 설명. 다음 달 계획은 사용자 요청으로 뺌.

data.json 형식은 `sample/zeka/data.json` 을 기준으로 보면 됨. 사람이(또는 AI가) 써야 하는 글 필드:
- `summary.headline` (강조할 부분은 `**굵게**`), `summary.takeaways` (3개)
- `channelHeadline`, `subsHeadline`
- `insights.good`, `insights.improve` (비우면 보완 포인트 칸이 숨겨짐)
- `meta.sent` (발행일 `YYYY-MM-DD`), `meta.sample` 은 실제 리포트에서 `false`
- `videos[].ctr` 썸네일 클릭률: API로 못 가져옴. 사용자가 Studio 값을 주면 넣고, 없으면 `null` (표에서 칸이 자동으로 숨겨짐)

API로 가져올 수 없는 것: 썸네일 노출수·클릭률, 48시간 조회수, 실시간 인기 동영상.

## 5. 완료된 것

- [x] 브랜드·선수 이미지 정리, 리포트 디자인·템플릿, 두 선수 시안
- [x] GitHub Pages 켜짐 확인
- [x] GitHub 토큰 `aos-reports-apps-script-2026` (AOS-REPORTS만, Contents 읽기·쓰기, 2027-12-14 만료). 같은 이름 없는 옛 토큰 `aos-reports-apps-script`(미사용, 2027-03-12 만료)는 지워도 됨
- [x] **제카 Apps Script** (김건우 gunwoo8952@gmail.com 계정, 프로젝트 "AOS 리포트 - 제카"): 수집 성공, 매월 11일 09시 수집 예약
- [x] **메일 Apps Script** (richlee@pionixlab.com 계정, 프로젝트 "AOS 리포트 - 메일 발송", 웹 앱 배포됨): 매월 12일 13시 발송 확인 요청 → 사용자가 확인 페이지 버튼을 눌러야 고객 발송 (사용자 요청, 2026-12-14)
- [x] **제카 2026년 11월 리포트** `zeka/2026-11/` (롱폼 4편은 사용자 지정: 12/1~12/13 공개분). 사용자 컨펌 후 2026-12-14 03:04 고객 메일 발송 완료 (Mailer `sendMonthlyReport` 수동 실행)
- [x] **표식 Apps Script** (창현홍 계정, 사용자 컴퓨터의 **Microsoft Edge 에서만 로그인 가능**, Edge `/u/1/`): 브랜드 계정 OAuth 승인 완료(2026-12-20), 수집 성공 `raw/pyosik/2026-11.json`, 매월 11일 09시 수집 예약. GitHub 토큰 `aos-reports-pyosik-2026` (AOS-REPORTS만, Contents 읽기·쓰기, 2027-12-18 만료)
- [x] **표식 2026년 11월 리포트** `pyosik/2026-11/` (롱폼 4편은 사용자 지정: 12/8~12/12 공개분 「안녕하세요농심표식입니다잘부탁드립니다」~「1등도 잘한거야」. 표식 프로젝트 스크립트 속성 `VIDEOS_2026-11` 에 4편 ID 지정 후 재수집). 11월 메일은 12-14 에 제카만 발송됨 → 사용자 요청으로 2026-12-20 두 선수를 합쳐 다시 보내기로 함: `resendLastMonth` 실행(발송 기록 삭제 + richlee 에게 확인 요청 메일). 두 리포트 `meta.sent` = 2026-12-20
- [x] Mailer.gs 의 pyosik `active: true` (2026-12-20, 웹 앱 버전 4 배포). 2027년 1월부터 두 선수 보고서를 한 통으로 발송

## 6. 남은 일

1. **제카 11월 리포트 수치 보강**(선택): 12/11·12/13 영상은 분석 반영 전이라 "집계 중". 제카 프로젝트에서 `collectLastMonth` 를 다시 실행하고 리포트 data.json 의 수치·문구를 갱신. 다시 수집할 때 새 영상이 끼지 않도록 제카 프로젝트 스크립트 속성 `VIDEOS_2026-11` 에 4편 ID(`_eWcFu7XMeg,vhz-po6hW7g,ZvxQzuEebnc,RnKS8rEmrDg`)를 넣어 둘 것
2. **11월 합본 재발송**: 사용자가 확인 페이지에서 "고객에게 발송"을 누르면 완료 (누르면 `SENT_2026-11` 이 다시 기록됨)
3. **정리**: 개인 계정(ujinlee2019@gmail.com)의 Apps Script "제목 없는 프로젝트"(처음에 잘못 만든 표식 프로젝트, 스크립트 속성에 표식 GitHub 토큰이 들어 있음) 삭제 / richlee 계정의 미사용 "AOS 리포트 - 표식" 프로젝트 삭제 / 옛 토큰 `aos-reports-apps-script` 삭제 / OAuth 클라이언트에 남는 보안 비밀이 있으면 삭제
4. **사용자 결정 남은 것**: 저장소 공개 범위(Public 유지 여부)
5. 첫 자동 주기: 2027-01-11 09시 두 채널 수집 → 01-12 10:23 Claude 예약 작업(리포트 생성) → 01-12 13시 richlee 에게 발송 확인 요청 → 사용자가 확인 후 버튼으로 발송
6. 토큰 만료 전 교체: 제카 GitHub 토큰 2027-12-14, 표식 GitHub 토큰 2027-12-18

## 롱폼 선정 기준 (Code.gs `pickReportVideos`)

- 스크립트 속성 `VIDEOS_<YYYY-MM>` 에 영상 ID(쉼표 구분)가 있으면 그 영상들
- 없으면: 지난달 raw 에 들어간 영상 이후(그 raw 에 영상이 없었으면 그달 1일부터) **수집일까지 공개된** 롱폼(공개 상태, 3분 초과)
- 지난달 raw 자체가 없으면(채널 첫 수집) 그달 1일~말일 공개분만
- 업로드가 다음 달 초로 밀려도 빠지거나 두 번 들어가지 않음. 롱폼 섹션 제목은 항상 "MONTHLY LONGFORM REPORT"이고, 영상 공개일이 집계 기간 밖이면 설명 문장에 공개 기간이 표시됨
- 공개 3~4일 이내 영상은 분석 수치가 0일 수 있음 → 페이지에 "집계 중"으로 표시됨 (report.js `pending`)

## 7. 매달 리포트 만드는 절차 (12일 오전)

1. `raw/<slug>/<YYYY-MM>.json` 읽기 (Apps Script 가 11일 09시에 올림). Mailer.gs 에서 `active: true` 인 선수만 대상
2. 내용 검토: `videos` 가 보고서 롱폼. 0편이거나 이상하면 사용자에게 확인
3. 수치를 근거로 한국어 글 필드 작성: `summary.headline`(강조 `**굵게**`), `summary.takeaways`(3개), `channelHeadline`, `subsHeadline`, `insights.good/improve`. **문체 원칙(사용자 지정): 긍정적인 면을 최대로, 짧고 굵게, 공식적인 어투.** 수치가 나쁜 데에 명확한 이유가 있으면(예: 한 달 휴식) 그 이유는 써도 됨. 감소·순감 같은 부정적 수치는 굳이 강조하지 않고, 보완 포인트는 "~하면 더 끌어올릴 수 있습니다"처럼 건설적으로 1~2개만. 수치에 없는 사실은 쓰지 않음. 집계 중(조회수 0, 공개 4일 이내) 영상은 수치를 언급하지 않음. 참고 예시: `zeka/2026-11/data.json`
4. `meta.sent` = 발행일, `meta.sample` = false, `allUploads` 는 지우고 저장
5. `<slug>/<YYYY-MM>/index.html` = `template.html` 복사, `<slug>/<YYYY-MM>/data.json` = 완성 데이터
6. 커밋·푸시 → 1~2분 뒤 `https://pionixlab.github.io/AOS-REPORTS/<slug>/<YYYY-MM>/` 열어 확인
7. 12일 13시에 메일 스크립트가 페이지(시안 아님, 요약 있음)를 확인하고 richlee 에게 "발송 확인 요청" 메일. 사용자가 확인 페이지에서 "고객에게 발송"을 눌러야 발송됨. 미완성이면 "확인 필요" 메일

## 8. 작업 환경 메모

- 브라우저 작업은 Claude 데스크톱 앱의 내장 브라우저로 진행함. Google 계정: richlee@pionixlab.com(기본, /u/0), gunwoo8952@gmail.com(제카, /u/1)
- 표식(창현홍) 계정은 **사용자 컴퓨터의 Edge 에서만** 로그인됨. Edge 에는 Google 계정이 여러 개(/u/0 = 개인 ujinlee2019@gmail.com, /u/1 = 창현홍). 컴퓨터 사용 권한에서 Edge 는 '보기 전용'이라 Claude 는 화면만 보고 안내하고 클릭은 사용자가 함
- 화면 캡처 주의: Apps Script 프로젝트 설정(스크립트 속성에 토큰이 보임), Google Cloud 의 클라이언트 보안 비밀 화면은 캡처하거나 읽지 말 것
- Apps Script 편집기에 코드를 넣을 때: 편집기 페이지에서 raw.githubusercontent.com 의 커밋 고정 주소를 fetch 해 `monaco.editor.getModels()[0].setValue()` 로 넣고 SHA-256 으로 원본과 비교한 뒤 Ctrl+S
- 로그인, 권한 허용, 토큰 붙여넣기는 반드시 사용자가 직접 함. 비밀번호·토큰을 채팅으로 받지 말 것
- YouTube Analytics API 주의: `month` 차원은 시작·끝 날짜 모두 1일, `creatorContentType` 값은 `videoOnDemand`/`shorts` 같은 카멜 표기로 옴

## 9. 메일 발송 설정 (Mailer.gs)

- 보내는 계정: richlee@pionixlab.com (표시 이름 "파이오닉스랩")
- 받는 사람: richlee@pionixlab.com, tpasportsagency@gmail.com, shadowcorporation@naver.com, shadowcorp@naver.com(2026-12-18 추가) / 숨은 참조: seojiyoon@pionixlab.com, jun_sir@pionixlab.com
- 제목: `[ 파이오닉스랩 ] AOS COMPANY 롤 유튜브 대행 월간 보고서` (사용자가 지정한 그대로)
- 활성 선수의 보고서가 모두 완성됐을 때만 한 통으로 발송. 같은 달은 한 번만 발송(스크립트 속성 `SENT_<YYYY-MM>`)
- 함수: `requestApproval`(12일 13시 자동, 확인 요청 메일) / `doGet`·`approveAndSend`(확인 페이지와 발송 버튼) / `sendMonthlyReport`(확인 없이 즉시 발송) / `resendLastMonth`(이미 보낸 지난달을 다시 보낼 때: 발송 기록 삭제 후 확인 요청 메일) / `testApproval`·`testSend`(ujin8727@naver.com 으로만 발송되는 테스트)
- 확인 페이지는 웹 앱(실행: richlee, 액세스: 나만)으로 배포됨: https://script.google.com/a/macros/pionixlab.com/s/AKfycbwX_-YGTKo26jI0Ezu071wMCIhi35HTUiAd-QpvYcU-VC-DzN7rkgxOfOpDhmo2MeZS/exec
- **Mailer.gs 를 고치면** 저장 후 배포 → 배포 관리 → 연필(수정) → 버전 "새 버전" → 배포 를 해야 확인 페이지에 반영됨

## 10. 표식 브랜드 계정 연결 (Code-pyosik.gs)

브랜드 계정 채널은 Apps Script 기본 YouTube 서비스로 접근할 수 없어서, 직접 만든 OAuth 클라이언트로 다표너TV 권한을 받아 REST 로 호출함.

- Google Cloud 프로젝트 `aos-reports-youtube` (richlee@pionixlab.com 계정). YouTube Data API v3, YouTube Analytics API 사용 설정
- OAuth 동의 화면: 외부, **프로덕션**(미인증 앱. 승인 때 "확인되지 않은 앱" 경고가 나오는 게 정상). 홈페이지·개인정보처리방침 `https://pionixlab.github.io/AOS-REPORTS/privacy/`, 승인된 도메인 `pionixlab.github.io`
- 웹 클라이언트 ID `409088444664-n7cokeapv9jrhhd866q39eisu094ld7c.apps.googleusercontent.com` (Code-pyosik.gs CONFIG.oauthClientId), 리디렉션 URI `https://pionixlab.github.io/AOS-REPORTS/oauth/`
- 범위: `youtube.readonly`, `yt-analytics.readonly`
- 표식 프로젝트 스크립트 속성: `GITHUB_TOKEN`, `OAUTH_CLIENT_SECRET`(사용자가 직접 붙여넣음), `OAUTH_REFRESH_TOKEN`(승인 시 자동 저장), `OAUTH_CODE`(승인 때만 잠깐 씀, 사용 후 자동 삭제)
- Edge 처럼 계정이 여러 개 로그인된 브라우저에서는 Apps Script usercallback 이 "현재 파일을 열 수 없습니다"로 실패함 → 코드 붙여넣기 방식으로 바꿈

**다시 승인해야 할 때** (수집이 "토큰" 관련 오류로 실패하거나 6개월 넘게 안 쓴 경우):
1. 표식 프로젝트 스크립트 속성에서 `OAUTH_REFRESH_TOKEN` 삭제
2. `start` 실행 → 실행 로그에 나온 승인 주소를 Edge 에서 열기
3. 계정 선택에서 **창현홍** → 채널 선택에서 **다표너TV** → 경고 화면은 "고급 → 이동" → 허용
4. 돌아온 페이지의 승인 코드를 "코드 복사" → 스크립트 속성 `OAUTH_CODE` 에 붙여넣고 저장 (10분 안에)
5. `start` 다시 실행 → 로그에 `채널 확인: 다표너TV (@pyosik-e8j)` 가 나오면 성공
- Apps Script 자체 권한 화면에서는 다표너TV 가 아니라 **창현홍**을 골라야 함 (다표너TV 를 고르면 계속 되돌아감)
