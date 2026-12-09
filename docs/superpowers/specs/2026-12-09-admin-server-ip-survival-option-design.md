# admin-server — IP 를 아는 전권자 잔존을 옵션으로(기본 꺼짐)

작성일: 2026-12-09 · 상태: 확정(사람 승인 — 2026-12-09) · 선행: 2f-1 스펙 `docs/superpowers/specs/2026-10-15-admin-server-ip-access-design.md` ② R1 · P3 · P4 · P5 · P14 · §5-3, 2g 스펙 `docs/superpowers/specs/2026-10-20-admin-kit-ringside-feedback-2-design.md` F6

## 1. 요청

사람(2026-12-09): 「IP 제한 기능에서 최고 관리자 중 하나라도 전체 접근 가능해야 하는 제약은 옵션으로 전환(기본값은 꺼짐)」. 팀 관리 UX(PR #3l)와 같은 새 버전(0.16.0)으로 낸다.

지금(0.15.0): `AdminIpAccessModule` 을 붙이면 잔존 셈이 **늘** IP 를 아는 셈이다 — 재직 ∧ `'*'` ∧ 적용 층이 `global`(사용자 · 팀 규칙에 좁혀지지 않음)인 사람만 센다(2f-1 R1 · P4). 그 수를 1 → 0 으로 만드는 IP 규칙 쓰기 셋 · 역할 수정 · 삭제 · 사용자의 역할 · 팀 변경 · 퇴사가 409 `lastSuperAdmin` 이다. 끌 수 없다.

## 2. 결정

| #   | 결정                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O1  | **코어 옵션 `ipAccess.requireReachableSuperAdmin?: boolean`** — 기본 `false`. 기존 `ipAccess` 객체(확장 범위 옵션과 같은 자리)의 둘째 키다. `boolean` 이 아니면 기동에서 멈춘다(확장 범위 문제와 모아 한 번에). 해석 값은 `ResolvedIpAccessConfig.requireReachableSuperAdmin`                                                                                                                                                                                                                       |
| O2  | **꺼짐** — ① IP 쓰기(코어 갈래 셋)는 잔존 셈을 하지 않는다. 🔴 그래도 가드 행(`superAdminSurvival`)은 트랜잭션 첫 문장으로 잡는다 — IP 쓰기끼리 줄을 서야 자기 잠금 판정(쓴 뒤 비잠금 읽기)이 다른 IP 쓰기의 커밋을 본다(2f-1 §5-3 · 시험 r2). 셈 없이 순서만 지키는 `withSuperAdminGuard(trx, steps)`(센티넬 → `lock()` → `write()`)를 `accounts/super-admin.ts` 에 둔다 ② 역할 · 사용자 쓰기는 IP 를 모르는 셈(재직 ∧ `'*'`) — 2d 계정 잔존은 IP 와 무관하게 그대로다 ③ 자기 잠금 409 는 그대로다 |
| O3  | **켜짐** — 0.15.0 동작 그대로(IP 쓰기는 `{ ipAware: true }`, 역할 · 사용자도 `{ ipAware: true }`)                                                                                                                                                                                                                                                                                                                                                                                                   |
| O4  | **토큰** — `IP_ACCESS_ENABLED` 는 「IP 모듈이 있다」 그대로 둔다(역할 모듈의 `ipAccess.manage` 전권 전용 기동 검사 — 2g F6 — 가 쓴다). 새 내부 토큰 `IP_REACHABLE_SUPER_ADMIN`(값 = O1 해석 값)을 `AdminIpAccessModule` 이 전역으로 내고, 역할 · 사용자 서비스가 `@Optional()` 로 받아 `{ ipAware }` 를 정한다. 모듈이 없으면 토큰도 없다 → IP 를 모르는 셈(지금과 같다)                                                                                                                            |
| O5  | **전권 전용 검사(2g F6)는 그대로** — 옵션이 꺼지면 좁은 `ipAccess.manage` 보유자가 전권자 전원을 가둘 수 있어 이유가 더 세진다                                                                                                                                                                                                                                                                                                                                                                      |
| O6  | **문구 그대로** — `lastSuperAdmin` 은 IP 모듈이 없어도 참인 문장으로 이미 넓혀 두었다(2f-1 P14). 꺼짐에서는 역할 · 사용자의 IP 를 모르는 잔존만 이 문구를 낸다                                                                                                                                                                                                                                                                                                                                      |
| O7  | **확장 범위는 그대로** — 원래 잔존 · 가드 행 · 자기 잠금 밖이다                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| O8  | **버전** — minor(0.x 에서 기본 동작이 바뀐다). changeset: 올리면 IP 를 아는 잔존이 꺼진다 — 예전처럼 쓰려면 `ipAccess: { requireReachableSuperAdmin: true }`. 꺼진 동안 전권자 전원이 사용자 · 팀 규칙에 묶일 수 있고 그때 복구는 SQL 이다(자기 잠금은 요청자 하나만 지킨다)                                                                                                                                                                                                                        |

## 3. 바뀌는 파일

```
packages/admin-server/src/
  ip-access/options.ts            O1 — 키 · 해석 · 검사
  accounts/super-admin.ts         O2 ① — withSuperAdminGuard
  ip-access/ip-access.service.ts  O2 ① · O3 — 갈래(설정으로)
  ip-access/ip-access.module.ts   O4 — IP_REACHABLE_SUPER_ADMIN 제공 · export
  tokens.ts                       O4
  roles/roles.service.ts · users/users.service.ts   O4 — 받는 토큰
packages/admin-server/README.md   IP 접근 제어 · 사용자 · 계정 절
docs/01-phase0.md                 ipAccess 옵션 행
CLAUDE.md                         admin-server 규약의 IP 줄
.changeset/admin-server-ip-survival-option.md
```

## 4. 시험

- 단위: 옵션(기본 false · true · `boolean` 아님 → 멈춤 · 모르는 키 문구) · `withSuperAdminGuard`(센티넬이 첫 문장 · 셈 없음) · 모듈(토큰 값이 옵션을 따른다 · `IP_ACCESS_ENABLED` 는 그대로 true).
- 실 DB: 기존 IP 를 아는 잔존 시험(`ip-access.survival` · `ip-access.wiring` · `super-admin.ip`)은 옵션을 켜고 돈다. 꺼짐 — (o1) 마지막 도달 가능 전권자에게 user 규칙 → 201 (o2) HTTP 로 그 사람을 팀 규칙 팀으로 옮기기 → 200 (o3) 꺼져도 마지막 전권자 퇴사 · 역할 내리기는 409(IP 를 모르는 잔존) (o4) 꺼져도 동시 IP 쓰기 둘은 가드에서 줄을 서 뒤의 쪽이 자기 잠금 409(r2 를 꺼짐으로).
- MariaDB 11.4 · 12.3 둘 다.

## 10. 구현 중 정정

- §4 o3 은 서비스가 아니라 HTTP(끈 앱 — `ip-access.wiring.db.test.ts` 끝 묶음)로 잰다 — 역할 · 사용자 서비스는 옵션을 직접 보지 않고 토큰으로 받으므로, 토큰이 false 로 닿은 앱에서 마지막 재직 전권자의 역할에서 `'*'` 를 빼면 409 인지가 배선까지 잰다. 서비스 층의 IP 를 모르는 잔존은 기존 (s5) 가 잰다.
- §4 o4 는 새 시험 대신 `ip-access.race.db.test.ts` 의 가드 대기 · r2 를 꺼짐 · 켜짐 두 갈래로 돌린다(`SURVIVAL_MODES`) — 레이스 파일의 서비스는 기본 설정이라 바뀐 기본값에서 이미 꺼짐 갈래를 돌고 있었다.
- 새 꺼짐 시험(o1 · o1′ · o2 · o2′ · o3)이 무는지 — IP 서비스 갈래와 모듈 토큰을 옛 동작(늘 켜짐)으로 바꿔 돌리면 다섯 모두 실패했다.
- 자기 잠금이 꺼짐에서도 그대로인지를 서비스 시험 하나로 더했다(`ip-access.survival.db.test.ts`).
- HANDOFF 는 고치지 않았다 — 팀 관리 UX 브랜치(같은 0.16.0)가 같은 절을 고친다. 진행 표(CLAUDE.md · `01-phase0.md` §8)에만 적었다.
- §3 의 `test-support/ip-access.ts` 줄은 뺐다 — `ipAccessConfig` 는 이미 `ipAccess` 를 받았다(확장 범위 때).
- 최종 리뷰 반영:
  - (I1) 기본값이 꺼짐으로 바뀌자 레이스 파일의 r1a(스냅샷 ON · OFF) · r3 이 꺼짐 갈래만 돌아, 켜짐 갈래의 잠금 단계(`lockScopeRef` 가 셈 앞)를 아무도 재지 않았다. 둘 다 `SURVIVAL_MODES` 로 두 갈래를 돈다 — `create` 의 `lockScopeRef` 를 `write` 로 옮기면 12.3 에서 켜짐 갈래 r1a · r3 이 실패하는 것을 확인했다.
  - 낡은 주석(`super-admin.ts` 머리 · `SurvivalCount` · `ip-access.module.ts` 머리)을 옵션 · `IP_REACHABLE_SUPER_ADMIN` 기준으로 고치고, `AdminServerOptions.ipAccess` JSDoc 에 새 키를 적었다.
  - changeset — 꺼진 동안의 확인 수단(미리보기 `becomesLocked`)과 `lastSuperAdmin` 문구 덮기(`messages.accounts.lastSuperAdmin`)를 적었다.
  - 배선 시험 — o3 이 o2′ 의 상태에 기대지 않게 U 의 역할을 직접 비우고, IP 쓰기의 옵션 → 해석 설정 → 갈래를 HTTP 로도 잰다(켠 앱 user 규칙 409 · 끈 앱 201).
