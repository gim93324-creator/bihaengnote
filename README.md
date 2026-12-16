# 테이크오프 스터디 v5

토익 학습과 제주항공 객실승무원 지원 준비를 한 곳에서 쓰는 독립 학습 웹사이트입니다. 제주항공 공식 서비스나 ETS 공식 문제집이 아닙니다.

## 처음 배포하기: GitHub → Render

1. ZIP을 **압축 해제**하고, 새 GitHub 저장소의 최상위에 이 파일들 전체를 올립니다. `package.json`, `render.yaml`, `server.mjs`, `src/`, `scripts/`, **`.github/workflows/jeju-monitor.yml`**이 보여야 합니다. ZIP 자체나 개인 체험 HTML을 업로드하는 게 아닙니다. 숨김 폴더가 누락되지 않도록 Git으로 올리는 것을 권합니다.
2. Render에서 **New → Blueprint**로 해당 저장소를 연결합니다. 다른 프로젝트에 올라간 서비스를 덮어쓰지 마세요. `render.yaml`의 앱은 게스트 체험에 API 키가 필요 없습니다.
3. 수동 Web Service라면 Node 22, Build `npm ci && npm run build`, Start `npm start`, Health Check `/api/health`를 입력합니다. 실제 주소에서 홈 및 `/api/health`를 테스트합니다.
4. 계정 저장이 필요하면 Render 환경에 `PUBLIC_ORIGIN=https://서비스주소`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `DATABASE_URL`, 충분히 긴 `SESSION_SECRET`을 설정합니다. Google OAuth 등록 redirect URI는 `https://서비스주소/auth/callback`입니다. 게스트 기록은 해당 브라우저에서만 저장됩니다. Google 및 PostgreSQL 실제 연결은 운영 주소에서 따로 확인하세요.

로컬 실행:

```sh
npm ci
npm run build
npm test
npm start
```

## 제주항공 채용 소식: 공개한 뒤 1시간 간격 켜기

- GitHub 저장소 **Settings → Secrets and variables → Actions → Variables**에서 `JEJU_MONITOR_ENABLED`를 `true`로 설정합니다. 기본은 꺼져 있습니다. Actions가 기본 브랜치에 피드 JSON을 커밋할 수 있는지 확인합니다. 기본 브랜치가 PR 강제일 경우 이 작업에 맞는 별도 브랜치·PR·배포 흐름을 마련하세요.
- **Actions → Jeju Air public source check → Run workflow**로 기본 브랜치에서 한 차례 실행합니다. Render가 기본 브랜치의 새 커밋을 자동 배포하도록 설정합니다. 로그에서 공식 출처 확인 결과를 살피고, 서비스 `/#feed`에서 결과와 공개 스냅샷 날짜를 대조합니다.
- 매시 17분(UTC, 한국도 분은 동일)에 제주항공 채용 사이트의 [공개 사이트맵](https://jejuair.recruiter.co.kr/app/seo/sitemap.xml)에서 공고 링크를 확인합니다. 제목상 객실승무원 관련 링크만 표시합니다. 접수 상태는 원문 기준입니다. 접속 오류 시 이전 링크를 보존하며, 결과 0개가 전체 모집 부재를 뜻하지 않습니다. 링크가 바뀌면 반영하고 변화가 없어도 대략 6시간 간격으로 공개 스냅샷을 갱신해 불필요한 재배포를 줄입니다. 실행 기록 자체는 GitHub Actions에서 시간별로 볼 수 있습니다.
- **관련 글·후기 검색**은 선택입니다. 결과의 보관 및 공개 표시를 허용하는 [Brave Search API](https://brave.com/search/api/) 권한·요금제를 확인한 경우에만 Actions secret `JEJU_SEARCH_KEY`와 Actions 변수 `JEJU_SEARCH_LICENSE=confirmed`를 추가하세요. 제목과 HTTPS 링크만 저장하며, 글 전문·개인식별정보·로그인 전용 후기·유료 콘텐츠를 가져오지 않습니다. 후기와 기사는 공식 기출이나 채용 공고가 아닙니다. 키를 GitHub 파일에 넣지 마세요.
- GitHub 예약 실행은 [공식 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)상 지연되거나 누락될 수 있습니다. 공개 저장소는 장기 비활성 시 예약 실행이 중지될 수 있습니다. 이 패키지를 받는 것만으로 자동 확인이 시작되는 건 아닙니다.
- 새 공고 링크를 알아도 **지원 준비도 기준은 자동으로 바뀌지 않습니다.** 회사 공고 원문에서 유효 성적·제출 단계·마감 일시를 읽고 기준과 체크리스트를 별도 검증한 뒤 업데이트합니다.

## 기능과 출처

- 포근한 밤 / 핑크공주를 홈이나 설정에서 변경합니다. 테마가 바뀌어도 파일·퀴즈·코인은 같은 기록을 씁니다.
- 흰둥이 돌보기를 삭제했습니다. 기본 공개판은 오리지널 피규어 6종 및 각 6개 스킨을 수집합니다. 실물 3D 모델이 아닌 입체 느낌의 벡터 일러스트입니다. 별 코인은 첫 문제 풀이 및 집중 완료로 얻으며 현금 결제나 랜덤 구매는 없습니다. 기존 게스트 기록의 코인 잔액은 같은 브라우저·같은 주소에서 이어집니다.
- 집중 타이머 및 학습 계획에서 선택 가능한 시간은 15·25·40·45분입니다.
- 지원 준비도는 [제주항공 공식 하반기 채용 보도자료](https://www.jejuair.net/ko/about/newsDetail.do?billboardNo=0000000800), [기업 등록 원문 보관본](https://www.saramin.co.kr/zf_user/jobs/view?rec_idx=54668480) 기준입니다. 2026년 하반기 **마감된 회차**이며, 표시는 주요 조건 자가 확인일 뿐 합격률이나 자격 판정이 아닙니다. 어학은 점수·응시일·성적발표일·국내 시행 여부로, 국민체력100은 별도의 2차 조건으로 분리했습니다. 실제 제출 가능 시각 및 시험 회차는 원문으로 확인합니다.
- [제주항공 공식 현직자 팁 영상](https://www.youtube.com/watch?v=CsSCARTTUuA)은 면접 준비 참고입니다. 웹앱의 질문·답변은 별도로 작성한 예상 질문과 연습 예시입니다.
- 디자인: [Versailles Trianon](https://www.chateauversailles.fr/sites/default/files/trianon_brochure_en_jan-2020-planche_bd.pdf#page=9)과 [The Wallace Collection](https://www.wallacecollection.org/explore/)의 공예 장식에서 분위기만 참고했습니다. 궁전과 피규어 그림은 구현용으로 새로 그렸습니다.
- ZIP에는 개인 검토판에만 들어가는 짱구 이름·그림·기존 v8 이미지가 포함되지 않습니다. 공개·수익화할 때 이 캐릭터를 추가하려면 별도로 권리자의 허락 범위를 확인하고 합법적으로 제공받은 자료만 넣으세요.

## 2026-12-16 출시 준비판
- Part 5 자체 제작 문제 9개(난이도별 3개)를 추가해 총 63문항입니다.
- 문제 화면에서 ETS 공식 공개 예제로 이동할 수 있습니다. 공식 문제를 복제하거나 재게시하지 않습니다.
- 현 버전은 GitHub/Render 배포용입니다. 이 파일이 있다고 해서 온라인 배포가 완료된 것은 아닙니다.
- 배포 전 테스트: `npm ci && npm run build && npm test`. OAuth·DB를 설정하지 않으면 학습 기록은 브라우저에만 저장됩니다.
