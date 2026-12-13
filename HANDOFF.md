# 인수인계: APEX of SPORTS 선수 유튜브 월간 리포트 자동화

이 문서는 다른 AI 또는 새 작업 세션이 이 프로젝트를 이어받기 위한 정리입니다. (작성 2026-12-13)

## 1. 목표

- 리그 오브 레전드 프로 선수 2명의 공식 유튜브 채널에, 인터넷 방송을 재편집한 롱폼 영상을 매달 4편 올리고 있음
- 매달 **사후결과보고서**를 클라이언트에게 보내야 함
- 보고서는 **웹페이지 링크** 하나로 보냄. 이달 업로드한 롱폼 4편이 임베드되어 바로 재생되고, 채널 분석이 자세히 들어감
- 발신 명의는 **APEX of SPORTS (AOS 컴퍼니)**. 로고·키비주얼 사용
- **매월 12일**에 자동으로 지난달 리포트를 만들고 **이메일로 링크**를 받는 것이 최종 목표
- 사용자는 비개발자. 모든 안내와 답변은 **한국어로만** 해야 함

## 2. 대상 채널 (두 채널 모두 사용자가 소유자, 채널 선택 화면 없이 계정에 직접 연결됨)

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
  - Pages 설정(Settings → Pages → main / root)은 사용자에게 안내함. **실제로 켜졌는지는 아직 확인하지 못함**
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
raw/<slug>/<YYYY-MM>.json  Apps Script 가 매달 올리는 원본 분석 데이터 (아직 없음)
<slug>/<YYYY-MM>/          실제 월별 리포트 (index.html + data.json) ← 매달 만들어야 함
tools/apps-script/Code.gs  분석 데이터 자동 수집 스크립트
tools/apps-script/설정방법.md  사용자용 설정 안내
tools/make_sample.py       시안 예시 데이터 생성기
```

리포트 페이지는 `../../assets/` 경로를 쓰므로 **반드시 저장소 루트에서 2단계 깊이 폴더**(`zeka/2026-11/`)에 둬야 함.

## 4. 리포트 구성 (data.json 이 채우는 내용)

표지(선수 배경·프로필·"YYYY년 M월 REPORT"·채널 링크) → 이달의 요약(한 줄 결론, 핵심 지표 6개와 전월 대비·6개월 추이, 핵심 포인트 3개) → 롱폼(임베드, 영상별 조회수·첫 7일 조회수·시청 시간·지속률·참여율·구독 유입, 시청 지속 곡선, 비교표) → 채널 추이(일별 조회수, 6개월 추이, 롱폼/쇼츠/라이브 기여, 요일별, 이달 많이 본 영상) → 유입·검색(유입 경로, 검색어 상위 10) → 시청자(연령·성별·기기·국가) → 구독자(신규·취소·총, 구독자 시청 비율, 구독 유도 영상) → 인사이트(잘된 점·개선할 점·다음 달 계획) → 지표 설명.

data.json 형식은 `sample/zeka/data.json` 을 기준으로 보면 됨. 사람이(또는 AI가) 써야 하는 글 필드:
- `summary.headline` (강조할 부분은 `**굵게**`), `summary.takeaways` (3개)
- `channelHeadline`, `subsHeadline`
- `insights.good`, `insights.improve`, `insights.next`
- `meta.sent` (발행일 `YYYY-MM-DD`), `meta.sample` 은 실제 리포트에서 `false`
- `videos[].ctr` 썸네일 클릭률: API로 못 가져옴. 사용자가 Studio 값을 주면 넣고, 없으면 `null` (표에서 칸이 자동으로 숨겨짐)

API로 가져올 수 없는 것: 썸네일 노출수·클릭률, 48시간 조회수, 실시간 인기 동영상.

## 5. 완료된 것

- [x] 브랜드·선수 이미지 정리 및 웹용 변환
- [x] 리포트 디자인·템플릿, 두 선수 시안 (예시 수치, 제카는 실제 채널 규모에 맞춤)
- [x] GitHub 저장소 업로드
- [x] YouTube Analytics API 테스트: 두 채널 모두 성공, 수치 Studio와 일치
- [x] 자동 수집 Apps Script 작성 (`tools/apps-script/Code.gs`, 문법 검사만 완료. **실제 실행은 아직 안 됨**)

## 6. 남은 일 (순서대로)

1. **GitHub Pages 켜짐 확인**: `https://pionixlab.github.io/AOS-REPORTS/sample/zeka/` 가 열리는지
2. **GitHub 토큰 생성** (사용자 직접): Fine-grained, 저장소 `AOS-REPORTS` 만, Contents: Read and write, 1년
3. **제카 Apps Script 설정** (제카 채널 소유 Google 계정, `설정방법.md` 참고)
   - script.google.com 새 프로젝트 → Code.gs 붙여넣기 → 서비스에 YouTube Data API v3, YouTube Analytics API 추가 → 스크립트 속성 `GITHUB_TOKEN`
   - `collectLastMonth` 실행 → 권한 허용(사용자 직접) → `raw/zeka/2026-11.json` 이 저장소에 생기는지 확인 → `setup` 실행(매월 11일 수집, 12일 18시 메일 예약)
4. **표식 Apps Script 설정**: 같은 과정, Code.gs 맨 위 CONFIG 3줄만 변경
   ```javascript
   slug: 'pyosik',
   player: '표식', playerEn: 'PYOSIK', team: '농심레드포스',
   channel: '다표너TV', handle: '@pyosik-e8j', url: 'https://www.youtube.com/@pyosik-e8j',
   ```
5. **실제 11월 리포트 제작** (raw 데이터가 올라오면): 아래 7번 절차로 `zeka/2026-11/`, `pyosik/2026-11/` 생성 후 사용자 확인
6. **Apps Script 실행 중 오류가 나면** 로그를 보고 Code.gs 수정. 특히 확인할 부분: `creatorContentType`, `elapsedVideoTimeRatio`(시청 지속 곡선), `insightTrafficSourceDetail`(검색어) 쿼리
7. **매월 12일 자동 리포트 생성 예약**: Claude 예약 작업 등으로 매월 12일 오전(한국 시간)에 7번 절차 실행
8. **사용자 결정 사항 받기** (아직 미정)
   - 리포트 받을 이메일 주소 (Code.gs `CONFIG.mailTo`, 비우면 스크립트 실행 계정 이메일)
   - 클라이언트에게 직접 보낼지, 사용자가 검수 후 전달할지 (권장: 검수 후 전달)
   - 롱폼 기준: "해당 월 1일~말일 업로드, 3분 초과" (현재 구현). 4편보다 많거나 적을 때 처리
   - 저장소 공개 범위 (Public 유지 / GitHub Pro로 비공개 / 다른 호스팅)
   - 수신처·발신 표기 문구, 담당자 연락처 표기 여부

## 7. 매달 리포트 만드는 절차 (12일)

1. `raw/<slug>/<YYYY-MM>.json` 읽기 (Apps Script 가 11일에 올림)
2. 내용 검토: `videos` 가 이달 롱폼 목록. 4편이 아니면 `allUploads` 를 보고 사용자 기준에 맞게 정리
3. 수치를 근거로 한국어 글 필드 작성 (4번 항목 목록). 수치에 없는 주장은 쓰지 않음
4. `meta.sent` 에 발행일, `meta.sample` = false
5. `<slug>/<YYYY-MM>/index.html` = `template.html` 복사, `<slug>/<YYYY-MM>/data.json` = 완성 데이터
6. 커밋·푸시 → 1~2분 뒤 `https://pionixlab.github.io/AOS-REPORTS/<slug>/<YYYY-MM>/` 확인
7. 12일 18시에 Apps Script 가 링크를 이메일로 보냄

## 8. 작업 환경 메모

- 지난 세션은 클라우드에서 돌아가서 사용자 컴퓨터 브라우저를 쓸 수 없었음 (Remote Control 폴더가 "클라우드 세션에 제공되지 않음" 상태)
- 브라우저 작업(Apps Script 설정 등)은 **사용자 컴퓨터에서 직접 실행되는 Claude 세션**(Claude 데스크톱 앱의 Claude Code)에서 하는 것이 확실함
- 사용자 작업 폴더 예: `C:\Users\user\OneDrive\Desktop\CLAUD\AOS-REPORTS`
- 로그인, 권한 허용, GitHub 본인 확인은 반드시 사용자가 직접 함. 비밀번호·토큰을 채팅으로 받지 말 것
- 참고 자료: 기존 리포트는 Notion 페이지(배너 + 롱폼 4편 임베드 + Studio 개요 캡처) 형식이었고, 사용자가 "더 나은 구성이면 바꿔도 된다, 채널 분석을 더 자세히" 요청해서 현재 구성이 됨
