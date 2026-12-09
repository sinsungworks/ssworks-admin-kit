# 검증 — admin-ui 팀 관리 UX axion 정본 (PR #3l, 2026-12-09)

스펙 `docs/superpowers/specs/2026-12-09-admin-ui-teams-axion-ux-design.md` §7 · 플랜 `docs/superpowers/plans/2026-12-09-admin-ui-teams-axion-ux.md` Task 9.

## 1. 저장소

- 브랜치 `feat/admin-ui-teams-axion-ux` · 끝 커밋 `69a6942`(브라우저 확인 정정 둘 — 이 기록 커밋 직전)
- `pnpm check` 초록(lint → typecheck → test → build → check:dts) — 워크스페이스 2693 테스트(198 파일). 브라우저 확인 정정 전 2690
- `changeset status --verbose` — minor: `admin-ui-teams-axion-ux.md`(admin-shared · admin-ui) → fixed 라 admin-shared · admin-server · admin-ui 모두 0.16.0, major 없음. 첫 줄 경고 「admin-ui must depend on the current version of admin-shared: 0.15.0 vs workspace:>=0.16.0」 은 peer 하한을 판 상향보다 먼저 올린 탓이다 — Version Packages 뒤 사라진다(75b87a3 선례)

## 2. 스모크(`$LOCALAPPDATA/Temp/admin-kit-teams-smoke` — 확인 뒤 지움)

- tarball: `ssworks-admin-shared-0.15.0.tgz` · `ssworks-admin-ui-0.15.0.tgz`(이 브랜치 — 0.16.0 예정분, 판 번호는 changeset 이 올린다). 정정 둘 뒤 admin-ui 를 다시 빌드 · pack · lockfile 과 `node_modules/.vite` 를 지우고 설치(설치본 `dist/index.js` md5 = 저장소 dist) · `vite --force`
- 설치 판: vue 3.5.47 · vuetify 4.3.6 · vue-router 5.6.1 · pinia 4.1.0 · @he-tree/vue 2.10.5 · vite 8.4.1 · vue-tsc 3.4.1 · typescript 6.0.3 · @vitejs/plugin-vue 6.1.1 · vite-plugin-vuetify 2.1.3 · pnpm 12.8.1(`allowBuilds: { vue-demi: false }`)
- `pnpm peers check` — 하나: admin-ui 의 peer `@ssworks/admin-shared >=0.16.0` 에 설치본 0.15.0(위 §1 과 같은 이유 — tarball 판 번호가 아직 0.15.0)
- 페이지 `TeamsPage.vue` = README 「조직」 의 새 조립 예 + 「좁은 화면」 예 그대로(`useCompact('lg')` · `useCompactPane` · `useTeamTree({ … topLevel: true, canAct })` · [최상위 팀 추가] 는 `teams.editing.value` 일 때만). `canAct` 는 루트(1)의 삭제 · 이동과 관리본부(3)의 삭제를 막는다(휴지통 금지 확인용). 메모리 어댑터(지연 150ms)는 2열 요청을 `window.memberCalls`, 팀 쓰기를 `window.writeCalls` 에 적는다. 409 는 `ApiClient` 의 `onError` 규약(한 매크로태스크 뒤 · `handled` 가 아니면 전역 토스트)을 흉내 낸다
- `vue-tsc --noEmit` 오류 0 · `vite build` 통과(청크 크기 경고만) — README 예가 발행 d.ts 로 컴파일된다

## 3. 실브라우저(Google Chrome — Claude in Chrome, `vite dev` 5181, 2026-12-09)

넓은 화면은 창 폭 2558px, 좁은 화면은 1000px(`innerWidth` 984 — `lg` 1280 미만). 끌기는 확장의 `left_click_drag`(실제 HTML5 끌기 — 마우스를 한 번에 옮긴다), 끄는 도중의 강조 · 자리 표시처럼 화면을 멈춰 잴 수 없는 것은 `DragEvent` 를 보내 계산된 스타일로 쟀다.

| #   | 항목           | 기대                                                                                                                                                           | 실제                                                                                                                                                                                                                                                                                                                                       |
| --- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 평소           | ⋮ · 끌기 없음, 행 클릭이 고르기 · 2열 바뀜, 고른 행 강조                                                                                                       | 단추는 접기 셋 · [팀 편집] · [사용자 추가]뿐, `[draggable="true"]` 0 · 강남지점 클릭 → `--active` 강조 · 2열 첫 쪽 요청 하나(`4/true/p1`) · 부제 「user001 · 강남지점」 · 오른쪽 역할                                                                                                                                                   |
| 2   | [팀 편집]      | 검색 비워지고 꺼짐, ⋮ 보임, 행 클릭이 고르지 않고 강조 사라짐, 아래 막대에 휴지통 + [편집 완료]                                                                | 「지점」 을 쳐 둔 검색이 `''` · disabled · ⋮ 아홉(「「팀」 메뉴」) · 강조 0 · 판교지점 클릭 → 요청 · 강조 없음 · 휴지통 + [편집 완료] · [최상위 팀 추가] 보임 · 이름 커서 `auto`                                                                                                                                                       |
| 3   | 끌기           | 같은 상위 안도 「팀 이동」 확인, [취소] 면 원위치 · 요청 없음, [이동] 이면 저장, 다른 상위도 같다, 제자리면 창 없음                                             | 분당 → 강남 앞: 「「분당지점」 팀을 「영업본부」 아래로 옮깁니다. 하위 팀과 소속 인원이 함께 이동합니다.」 · [취소] → 원래 순서 · 쓰기 0 · 다시 끌어 [이동] → `move 6 → 2 before 4` · 순서 바뀜 · 토스트. 빈팀 → 영업본부 아래: 같은 확인 · [취소] → 원위치. 몇 px 끌어 제자리: 창 · 쓰기 없음                                         |
| 4   | 휴지통         | 끌어 올리면 빨간 바탕, 못 지우는 팀은 금지, 「빈팀」 → 「팀 삭제」 확인 → 삭제, 인원 있는 팀 → 확인 뒤 서버 문구 토스트 · 트리 그대로                           | 🔴 처음엔 빨리 끌어 놓으면 확인이 뜨지 않았다 → §4 정정 ①. 정정 뒤: 강남지점 → 「팀 삭제」 확인 → [삭제] → `remove 4` · 토스트 「소속 인원이 있는 팀은 삭제할 수 없습니다.」 · 트리 그대로. 빈팀 → `remove 9` · 「「빈팀」을(를) 지웠습니다.」 · 트리에서 빠짐. 관리본부(삭제 거부) → 창 · 쓰기 없음. 강조: `rgba(176, 0, 32, 0.2)` 바탕 · `dashed` error 테두리 · `dragleave` 에 꺼짐 |
| 4′  | 휴지통(Task 5) | 끌지 않고 누르기만 한 팀 + 바깥 파일을 휴지통에 놓으면 받지 않는다 · 브라우저가 파일을 열지 않는다                                                             | 판교지점을 누르고 떼기만 → 파일 든 `dragenter` · `dragover` · `drop`: 셋 다 `defaultPrevented` · `dropEffect` `none` · 강조 없음 · 확인 창 없음                                                                                                                                                                                             |
| 5   | ⋮              | 항목 · 아이콘 · 순서, 첫째의 위로 · 막내의 아래로 꺼짐, 위로 뒤 포커스가 그 팀 ⋮, 이동 창의 상위 팀 · 위치 · 지금 자리면 [이동] 꺼짐 · 고른 자리로 저장          | 이름 변경 `mdi-pencil` · 하위 팀 추가 `mdi-plus` · 위로 이동 `mdi-arrow-up` · 아래로 이동 `mdi-arrow-down` · 다른 팀 아래로 이동… `mdi-file-tree` · 삭제 `mdi-delete`. 강남(첫째) 위로 꺼짐 · 분당(막내) 아래로 꺼짐. 판교 위로 → 확인 없이 `move 5 → 2 before 4` · 토스트 · 포커스 「「판교지점」 메뉴」. 이동 창: 열 때 비어 있음(§4-4 #2) · 상위 팀 「최상위 · 한강투자그룹 · └ 영업본부 · 　└ 판교지점 · 　└ 강남지점 · └ 관리본부 · …」(지금 상위 포함 · 자기 없음) · 위치 「맨 앞 · 판교지점 다음 · 강남지점 다음」 · 「강남지점 다음」(지금 자리) → [이동] 꺼짐 · 관리본부 + 「인사팀 다음」 → `move 6 → 3 before 8` · 토스트 |
| 6   | 모양           | chevron 단추, 들여쓰기 28px, 트리 선이 펼침 단추 가운데, 자리 표시 40px · primary 점선                                                                         | 펼침 `mdi-chevron-down` 40×40 · 내용 x 25 → 53 → 81(28씩) · 세로 선 x 45 · 73 = 부모 펼침 단추 가운데 x 45 · 73 · 가로 선 10px · 자리 표시 `he-tree-drag-placeholder` 높이 40 · `dashed 1px rgb(24, 103, 192)`(primary) · 바탕 primary 0.12 · 비어 있음. 트리 선 조정 불필요                                                         |
| 7   | 2열            | 스위치 기본 켜짐, 치는 대로(300ms), Enter · ✕, 부제 · 역할, 루트 150명 · 스크롤 전 첫 쪽 하나 · 스크롤하면 둘째 쪽                                             | 스위치 checked · 루트 → 「총 150명」 · 100행 · 요청 `1/true/p1` 하나 → 스크롤 끝 → `p2` · 150행. 「user00」 치는 중 요청 없음 → 멈추면 `user00` 하나(9행). 같은 글자 Enter → 요청 없음. 「1」 + 즉시 Enter → `user001` 하나(뒤따른 지연이 겹치지 않음). ✕ → 즉시 키워드 없이. 스위치 끔 → `recursive: false` · 루트 직속 0명 「인원」 문구 |
| 8   | 좁은 화면      | 한 칸씩, 팀을 누르면 2열(`?pane=members`), 뒤로 막대 · 브라우저 뒤로, 휴지통 없음, 2열이 페이지 스크롤로 다음 쪽, `?pane=user` 로 바로 들어가면 앞 칸            | `column-layout--compact` · 보이는 칸 하나 · 높이 내용대로(페이지 스크롤). 편집 모드: 휴지통 없음 · ⋮ 아홉. 루트 → `?pane=members` · 「팀 목록」 막대 · 첫 쪽 하나 → 페이지 끝 → `p2` · 150행. 사람 → `?pane=user` · 「인원 목록」 막대 · 「고른 사람: 사람2」. 브라우저 뒤로 → members. 「팀 목록」 → history back(길이 그대로 · forward 에 members). `?pane=user` 직접 → 트리. 🔴 그 뒤 팀을 고르면 2열인데 주소가 `?pane=user` 로 남았다 → §4 정정 ②. 정정 뒤: 팀 → `?pane=members`(replace — 길이 11 그대로) · 사람 → `?pane=user`(push — 12) |
| 9   | 2열 여백(사람 보고) | 검색 칸 테두리에 스위치 막대 · 총계 · 행 글자가 맞고, 고른 행 바탕 · [사용자 추가] 가 트리 행 · [팀 편집] 과 같은 안쪽 8px | 🔴 처음엔 스위치 막대가 4px 바깥 · 행 글자가 4px 안쪽 · [사용자 추가] 가 칸 끝까지 붙었다 → §4 정정 ③. 정정 뒤 넓은 화면(칸 x 417 — 창을 더 넓힐 수 없어 스모크만 `useCompact('md')`): 검색 칸 · 막대 · 총계 · 행 이름 모두 429(+12) · 고른 행 바탕 425(+8) · 둥근 4px · 역할 오른쪽 708 = 검색 칸 오른쪽 723 − 스크롤 막대 15 · [사용자 추가] 425–727(+8, 트리 [팀 편집] 과 같음). 좁은 화면(칸 x 16): 넷 모두 28 · 역할 오른쪽 940 = 검색 칸 오른쪽 · [사용자 추가] +8 |

콘솔: 항목마다 `read_console_messages`(error · warn) — 앱 · 킷의 오류 · 경고 없음(스모크 어댑터가 일부러 남긴 `[smoke]` 줄 하나뿐).

## 4. 정정

1. `fix(admin-ui): TeamTree 휴지통 — dragenter 도 받는다(브라우저 확인)` — `4a334f1`. 문서 전체에 끌기 기록기를 달아 보니 휴지통엔 `dragenter` 만 오고 `dragover` 없이 `dragend` 였다. Chrome 은 취소된 `dragenter` 로 놓을 곳을 정한다 — he-tree 는 자기 놓을 곳에서 그렇게 해 트리 안 놓기는 멀쩡했다. `TeamTrash` 가 `dragenter` 를 `dragover` 와 같은 처리기로 받는다. 시험 둘(받는 끌기 · 못 지우는 팀의 `dragenter`)
2. `fix(admin-ui): useCompactPane open — 보이는 칸이 아니라 쿼리와 견준다(브라우저 확인)` — `69a6942`. 시험 하나(닿을 수 없는 칸으로 들어와 팀을 고른 뒤 `open`)
3. `fix(admin-ui): TeamUserList 여백 — 트리와 같은 기하(브라우저 확인)` — `b8881d0`. 사람이 「사용자 목록 여백이 맞지 않는다」 고 보고. 원인 셋: README 예시대로 `#bottom` 에 단추만 넣으면 여백 상자가 없어 칸 끝까지 붙는다 · VListItem 기본 안쪽 16px(검색 칸은 12px) · compact 스위치 막대(36px)가 입력 칸(28px)보다 넓어 양옆으로 4px 나온다. `#bottom` 을 킷이 트리와 같은 8px 상자로 감싸고(슬롯이 없으면 없다), 목록 `4px 8px` · 행 `rounded` · 행 안쪽 4px, 스위치 `margin-inline-start: 4px`. 시험 셋(구조 · 클래스 — 값은 위 표 9). changeset · README 예시도 고쳤다

스펙 §10 에 세 줄을 더했다.

## 5. 남긴 일

- **이동 창 뒤 포커스** — 「다른 팀 아래로 이동…」 창이 닫히면 포커스가 `BODY` 로 떨어진다. 창을 연 메뉴 항목이 메뉴와 함께 사라지기 때문이다. 스펙 §4-2-1 #8 은 ⋮ 위로 · 아래로 뒤만 정한다 — 이동 창 뒤 포커스(옮긴 팀의 ⋮ 로)는 정하지 않았다. 끌기 확인 [취소] 뒤도 `BODY`(마우스 흐름이라 영향 작음). 최종 리뷰 판단: 후속(§6 h)
- **빠른 끌기의 놓을 자리** — 확장의 `left_click_drag` 는 마우스를 한 번에 옮겨 he-tree 가 받는 `dragover` 가 적다. 다른 상위로의 첫 두 시도(판교 아래 빈 곳 · 강남 아래 절반)는 he-tree 가 제자리로 계산해 창이 뜨지 않았고(제자리 규칙대로), 셋째(빈팀 → 판교 아래)에서 떴다. 사람 손의 끌기는 `dragover` 가 이어지므로 따로 재지 않았다
- **끄는 도중 화면** — 휴지통 강조 · 금지 커서 · 자리 표시는 끄는 도중 화면을 멈출 수 없어 `DragEvent` 로 쟀다. 합성 `DragEvent` 에서는 `dropEffect` 를 쓸 수 없어(늘 `none`) 「move」 효과는 단위 시험(`team-tree.render.test.ts`)이 잰다
- 한글 IME 조합 중 검색 · Safari 의 `keyCode 229` Enter · 터치 끌기는 이 환경(Windows Chrome · 확장 입력)에서 재지 않았다

## 6. 최종 리뷰(Task 10 — opus · 브랜치 전체 · HEAD `ee00bfb`)

판정: 머지해도 된다 — Critical · Important 없음. 리뷰어가 `src/components/team` · `src/composables` · `src/components/ui`(671) · admin-shared(309) 시험을 다시 돌렸다.

**고친 Minor**(시험 먼저 · 같은 커밋)

1. 휴지통 표시 조건이 `remove` 만 봤다 — `move` 어댑터가 없거나 `canAct` 가 모든 팀의 `move` 를 막으면 끌어 올 팀이 없는데 휴지통이 그려졌다. `move` · `remove` 를 둘 다 보는 `anyTrashable` 로(스펙 §4-2-1 #5 정정). 시험 하나
2. `pendingFocus` 가 낡을 수 있었다 — 위로 · 아래로 뒤 재조회가 실패하면 `nodes` 가 그대로라 약속이 남아, 한참 뒤 다른 재조회(이름 저장 등)에서 포커스가 그 팀의 ⋮ 로 튀었다. 트리를 다시 누르거나(`onPress`) 키를 치면(`onKeydownCapture`) 잊는다 — 사람의 새 동작이 이긴다. 리뷰 제안(「포커스가 사라졌을 때만 돌린다」)은 이름 입력칸이 닫혀 포커스가 `BODY` 로 떨어지는 경우를 못 막아 이 길을 골랐다. 시험 둘(누르기 · 키)
3. ⋮ 항목 키가 문구였다 — `messages` 로 두 문구가 같아지면 키가 겹친다. 킷이 정하는 아이콘으로. 시험은 없다 — Vue 는 같은 순서로 다시 그릴 때 겹친 키를 알리지 않아(빠른 길) 옛 코드에서도 통과하는 시험만 만들어졌다
4. README — 좁은 화면에서 페이지 감싸개의 고정 높이를 풀고 `overflow: hidden` 을 두지 않는다는 한 줄 · peer 표 admin-shared 용도에 「팀 트리 함수」

**그대로 둔 것**(리뷰 판단에 동의)

- 닫힌 이동 창의 후보 계산(`moving` 이 남는다) — 비용이 작고, 닫히는 동안 창 글자를 지킨다
- a. 숲 모양 최상위 후보 — `team-tree.test.ts` 가 이미 잰다
- b. 창이 열린 동안 바깥 재조회로 고른 값이 사라지면 `placement` 가 null 이라 [이동] 이 꺼진다 — 「맨 앞」 으로 조용히 되돌리면 모르는 자리로 옮겨질 수 있다
- c. 같은 상위 끌기의 확인 문장은 A9 · §4-3 #6 그대로. `moveConfirm` 에 셋째 인자(`sameParent`)를 깨지지 않게 더하는 것은 후속 제안. 쓰기 권한을 잃은 뒤 남는 `editing` 은 바인딩 `&& canWrite()` 와 핸들러가 가린다
- d · e. `via` 이름 · Vuetify 클래스로 재기 · 휴지통을 글자로 찾기 — 저장소 시험 규약 안
- f. 한글 조합 중 지연 검색 — 순번 가드 · `handled` 로 틀린 화면 · 토스트가 없다. 비용은 요청 한 번
- g. `useCompactPane` 주소 비교가 어긋나면 replace 로 떨어진다(안전). 팀 화면은 해시를 쓰지 않는다

**h. 후속** — 이동 창 뒤 포커스. 0.15.0 「옮기기」 도 같았고(이번에 생긴 문제가 아니다) §4-2-1 #8 계약 밖이라 이 PR 에서 고치지 않는다. 이 PR 이 이 창을 키보드 사용자의 주 경로로 올렸으니 다음 킷 PR 에서: `onReparent` 가 `pendingFocus = { teamNo, via: 'menu' }` 를 걸고, 새 상위 팀이 접혀 있으면 펼치며, 취소(창 닫힘 신호가 `TeamTree` 에 없다)는 스펙 §4-2-1 #8 에 한 줄로 먼저 정한다.
