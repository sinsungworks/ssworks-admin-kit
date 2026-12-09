---
'@ssworks/admin-server': minor
---

IP 를 아는 전권자 잔존을 옵션으로 바꾼다 — **기본 꺼짐**(스펙 `docs/superpowers/specs/2026-12-09-admin-server-ip-survival-option-design.md`).

**쓰는 쪽이 할 일**

1. 🔴 바뀐 기본 동작 — `AdminIpAccessModule` 을 쓰는 앱만 해당한다. 0.15.0 까지는 IP 모듈을 붙이면 「재직 ∧ 전체 권한(`'*'`) ∧ 사용자 · 팀 규칙에 좁혀지지 않은」 관리자가 한 명은 남아야 했다(그 수를 0 으로 만드는 IP 규칙 쓰기 · 역할 수정 · 삭제 · 사용자의 역할 · 팀 변경 · 퇴사가 409 `lastSuperAdmin`). 이제 기본은 꺼짐이다.
   - 예전처럼 쓰려면 코어 옵션에 `ipAccess: { requireReachableSuperAdmin: true }` 를 넣는다(`extraScopes` 와 같은 객체).
   - 꺼진 동안 IP 규칙 쓰기는 이 셈을 하지 않는다 — 전권자 전원이 사용자 · 팀 규칙에 묶일 수 있고, 그때 복구는 SQL 이다(README "IP 접근 제어 — 잠겼을 때").
   - 꺼져도 그대로인 것: 역할 · 사용자 쓰기의 IP 를 모르는 잔존(재직 ∧ `'*'` 한 명 이상 — 409 `lastSuperAdmin`), 자기 잠금 409, IP 쓰기끼리의 줄 서기(`guard_locks`), `ipAccess.manage` 전권 전용 기동 검사.
   - 꺼진 동안 규칙이 전권자를 가두는지는 저장 전 미리보기(`GET /admin/ip-access/preview` 의 `becomesLocked` · `summary.newlyLocked`)로 본다 — 관리 화면 `IpAccessManager` 는 저장 전에 이미 이 미리보기를 보여 준다.
   - 409 `lastSuperAdmin` 기본 문구는 「…접속 IP 제한을 푸세요」 를 그대로 둔다. 꺼진 앱에서 IP 언급이 어색하면 코어 옵션 `messages: { accounts: { lastSuperAdmin: '…' } }` 로 덮는다.
2. `ipAccess.requireReachableSuperAdmin` 이 `true` · `false` 가 아니면 기동에서 멈춘다.

**새 API**

- 코어 옵션 `AdminIpAccessOptions.requireReachableSuperAdmin?: boolean`(기본 `false`).
