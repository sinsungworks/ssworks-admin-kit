# IP 를 아는 전권자 잔존 옵션 — 구현 플랜

> **For agentic workers:** 스펙 `docs/superpowers/specs/2026-12-09-admin-server-ip-survival-option-design.md` 를 먼저 읽는다. Task 마다 시험 먼저(RED) → 구현(GREEN) → 커밋. 작은 변경이라 executing-plans(같은 세션)로 돈다.

**Goal:** `ipAccess.requireReachableSuperAdmin`(기본 false)로 IP 를 아는 잔존을 켜고 끈다.

**Architecture:** 옵션을 `ResolvedIpAccessConfig` 로 해석 → IP 서비스는 설정으로 `withSuperAdminSurvival(…, { ipAware: true })` 와 `withSuperAdminGuard` 중 하나를 고르고, 역할 · 사용자 서비스는 새 내부 토큰 `IP_REACHABLE_SUPER_ADMIN` 으로 `{ ipAware }` 를 정한다.

**Tech Stack:** NestJS 12 · Kysely · vitest · 실 MariaDB 11.4 / 12.3

---

### Task 1: 옵션 (`ip-access/options.ts`)

- [ ] `options.test.ts` 에 시험: `resolveIpAccessConfig({})` 의 `requireReachableSuperAdmin` 은 `false` · `{ requireReachableSuperAdmin: true }` 면 `true` · `'yes'` 면 `ipAccess.requireReachableSuperAdmin 는 true · false 여야 한다` 로 멈춤 · 객체 아님 문구가 `{ extraScopes, requireReachableSuperAdmin }` 로. RED 확인.
- [ ] `AdminIpAccessOptions.requireReachableSuperAdmin?: boolean`(JSDoc — 기본 false · 켜면 0.15.0 동작) · `ResolvedIpAccessConfig.requireReachableSuperAdmin` · `OPTION_KEYS` · `resolveExtraScopes` 와 같은 problems 에 검사를 모은다. GREEN.

### Task 2: `withSuperAdminGuard` (`accounts/super-admin.ts`)

- [ ] `super-admin.test.ts` 에 시험: 가짜 trx 기록으로 첫 문장이 가드 행 잠금(`guardLocks` FOR UPDATE)이고, `lock` → `write(locked)` 순서이며 셈(users 셈 SELECT)을 하지 않는다. RED.
- [ ] 구현 — `lockSuperAdminGuard(trx)` → `steps.lock()` → `steps.write(locked)`. GREEN.

### Task 3: 배선 (토큰 · 모듈 · 서비스)

- [ ] `ip-access.module.test.ts` 에 시험: 옵션 없음 → `IP_REACHABLE_SUPER_ADMIN` 이 `false` · `IP_ACCESS_ENABLED` 는 `true` · 옵션 켬 → `true`. RED.
- [ ] `tokens.ts` 에 `IP_REACHABLE_SUPER_ADMIN` · 모듈 `useFactory`(설정에서) · export · 역할 · 사용자 서비스의 `@Optional() @Inject` 를 새 토큰으로(매개변수 이름 `reachableSuperAdmin`) · IP 서비스의 세 쓰기를 `this.guarded(trx, steps)` 하나로. GREEN.

### Task 4: 실 DB 시험

- [ ] `test-support/ip-access.ts` `ipAccessConfig` 가 옵션을 받는다(기존 시그니처 유지).
- [ ] 기존 IP 를 아는 잔존 시험을 옵션 켬으로: `ip-access.survival`(서비스 설정) · `ip-access.wiring`(`bootAdminApp({ ipAccess: { requireReachableSuperAdmin: true } })`). `super-admin.ip` 는 리터럴 `ipAware` 라 그대로.
- [ ] 꺼짐 시험 o1 ~ o4(스펙 §4). 11.4 · 12.3 에서 `pnpm test:db`.

### Task 5: 문서 · changeset

- [ ] README(IP 접근 제어 · 사용자 · 계정의 잔존 줄) · `docs/01-phase0.md` ipAccess 행 · CLAUDE.md IP 줄 · 2f-1 스펙 §13 쪽 한 줄 · changeset minor(admin-server — 쓰는 쪽이 할 일) · 진행 표.
- [ ] `pnpm check` · `pnpm test:db`(11.4 · 12.3) 초록 → 커밋.
