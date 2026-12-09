import { BusinessError, CommonErrorCodes } from '@ssworks/admin-shared'
import type { Connection } from 'mariadb'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { GUARD_LOCK_SUPER_ADMIN } from '../accounts/super-admin.js'
import { AdminTeamsService } from '../teams/teams.service.js'
import { TEAM_MESSAGES } from '../teams/errors.js'
import { testPrincipal } from '../test-support/accounts.js'
import { seedRole, seedTeam, seedUser, type SeededUser } from '../test-support/auth.js'
import {
  holdGuard,
  settle,
  snapshotKysely,
  underHeld,
  whileHeld,
} from '../test-support/concurrency.js'
import { createTestDatabase, type TestDatabase } from '../test-support/db.js'
import { ipAccessConfig, ipRulesOf, resetIpRules } from '../test-support/ip-access.js'
import { IP_ACCESS_MESSAGES } from './errors.js'
import { AdminIpAccessService } from './ip-access.service.js'

// 🔴 IP 쓰기의 잠금(2f-1 스펙 §5-3 · §5-4 · §5-5 · §9-2 r1~r3). 공개 서비스 메서드를 거친다 — 부품을 따로 부르면 순서 회귀를
//    못 잡는다. 요청자는 일반 관리자라 잔존 셈은 늘 이미 0 이다(전권자 없음 — 잔존은 통과, 가드는 그대로 잡는다). 가드 행
//    순서는 잔존 옵션(ipAccess.requireReachableSuperAdmin)과 무관하다 — IP 쓰기를 부르는 시험(가드 · r1a · r2 · r3)은 꺼짐 · 켜짐
//    둘 다 잰다. 켜짐은 셈이 DML 앞에서 읽기 뷰를 열어 스냅샷 격리 1020 회귀를 잡는 갈래다.

let t: TestDatabase
let a: SeededUser
let b: SeededUser
const A_IP = '10.1.2.3'
const B_IP = '192.168.1.2'

beforeAll(async () => {
  t = await createTestDatabase()
  const plain = await seedRole(t.db, { roleName: 'race-plain', permissions: [] })
  a = await seedUser(t.db, { roleNo: plain, userId: 'race-a' })
  b = await seedUser(t.db, { roleNo: plain, userId: 'race-b' })
})

afterAll(async () => {
  await t?.drop()
})

beforeEach(async () => {
  await resetIpRules(t.db)
})

const principal = (user: SeededUser) => testPrincipal(user.userNo, ['setting.ipAccess:write'])
/** reachable — 옵션 ipAccess.requireReachableSuperAdmin. 기본 꺼짐(셈 없이 가드만) · 켜짐(IP 를 아는 잔존) 둘 다 가드를 잡는다 */
const service = (db: TestDatabase['db'] = t.db, reachable = false) =>
  new AdminIpAccessService(
    db,
    ipAccessConfig(false, 'req.ip', { requireReachableSuperAdmin: reachable }),
    undefined,
  )

/** 🔴 가드 행 순서는 잔존 옵션과 무관하다(2026-12-09 옵션 스펙 O2 ①) — 꺼짐 · 켜짐을 같은 시험으로 잰다 */
const SURVIVAL_MODES = [
  ['잔존 옵션 꺼짐(기본)', false],
  ['잔존 옵션 켜짐', true],
] as const

function codeOf(error: unknown): string | undefined {
  return error instanceof BusinessError ? error.code : undefined
}

describe.each(SURVIVAL_MODES)(
  '🔴 IP 쓰기 셋은 잔존 가드 행을 잡는다 — 읽기는 잡지 않는다(%s)',
  (_mode, reachable) => {
    it('만들기 · 수정 · 삭제는 가드를 쥔 동안 기다리고, 목록 · 미리보기는 기다리지 않는다', async () => {
      const [v4, v6] = await resetIpRules(t.db)
      const writes: [string, () => Promise<unknown>][] = [
        [
          'create',
          () =>
            service(t.db, reachable).create(
              { scopeType: 'global', scopeRefNo: null, cidr: '172.16.0.0/12' },
              principal(a),
              A_IP,
            ),
        ],
        [
          'update',
          () =>
            service(t.db, reachable).update(
              v6!,
              { description: '가드', revision: 0 },
              principal(a),
              A_IP,
            ),
        ],
        ['remove', () => service(t.db, reachable).remove(v6!, { revision: 1 }, principal(a), A_IP)],
      ]
      for (const [name, write] of writes) {
        const { waited, result } = await underHeld(t, holdGuard(GUARD_LOCK_SUPER_ADMIN), write)
        expect(waited, name).toBe(true)
        if (!result.ok) throw result.error
      }
      const reads: [string, () => Promise<unknown>][] = [
        ['list', () => service(t.db, reachable).list()],
        [
          'preview',
          () => service(t.db, reachable).preview({ op: 'delete', ruleNo: v4! }, principal(a), A_IP),
        ],
      ]
      for (const [name, read] of reads) {
        const { waited, result } = await underHeld(t, holdGuard(GUARD_LOCK_SUPER_ADMIN), read)
        expect(waited, name).toBe(false)
        if (!result.ok) throw result.error
      }
    })
  },
)

describe.each([
  ['ON', true],
  ['OFF', false],
] as const)('스냅샷 격리 %s', (label, snapshot) => {
  it.each(SURVIVAL_MODES)(
    '🔴 (r1a) 팀 삭제가 팀 행을 먼저 쥠 → 그 팀 규칙 만들기가 기다렸다 400 scopeRefNo(1020 없음 · %s)',
    async (_mode, reachable) => {
      const team = await seedTeam(t.db, `race-r1a-${label}-${reachable ? 'on' : 'off'}`)
      const db = await snapshotKysely(t, snapshot)
      try {
        const result = await whileHeld(
          t,
          async (connection: Connection) => {
            await holdGuard('teamTree')(connection)
            await connection.query('select team_no from teams where team_no = ? for update', [team])
            await connection.query('delete from teams where team_no = ?', [team])
          },
          () =>
            service(db, reachable).create(
              { scopeType: 'team', scopeRefNo: team, cidr: '10.0.0.0/8' },
              principal(a),
              A_IP,
            ),
          { expectWait: true },
        )
        expect(result.ok).toBe(false)
        if (result.ok) return
        expect(codeOf(result.error)).toBe(CommonErrorCodes.ERR_COMMON_VALIDATION)
        expect((result.error as BusinessError).message).toBe(IP_ACCESS_MESSAGES.noScopeTeam)
      } finally {
        await db.destroy()
      }
    },
  )

  it('🔴 (r1b) 규칙 쓰기가 팀 행을 먼저 쥠 → 팀 삭제가 기다렸다 그 규칙을 세어 409', async () => {
    const team = await seedTeam(t.db, `race-r1b-${label}`)
    const db = await snapshotKysely(t, snapshot)
    try {
      const result = await whileHeld(
        t,
        async (connection: Connection) => {
          await holdGuard(GUARD_LOCK_SUPER_ADMIN)(connection)
          await connection.query('select team_no from teams where team_no = ? for update', [team])
          await connection.query(
            "insert into ip_access_rules (scope_type, scope_ref_no, cidr) values ('team', ?, '10.0.0.0/8')",
            [team],
          )
        },
        () => new AdminTeamsService(db).remove(team),
        { expectWait: true },
      )
      expect(result.ok).toBe(false)
      if (result.ok) return
      expect(codeOf(result.error)).toBe(CommonErrorCodes.ERR_TEAM_HAS_IP_RULES)
      expect((result.error as BusinessError).message).toBe(TEAM_MESSAGES.teamHasIpRules)
    } finally {
      await db.destroy()
    }
  })
})

describe.each(SURVIVAL_MODES)('🔴 (r2) IP 쓰기끼리 가드에서 줄을 선다(%s)', (_mode, reachable) => {
  it('각자는 자기 잠금을 통과하는 삭제 둘(서로를 살리는 global 행) — 뒤의 쪽이 409, 행 하나가 남는다', async () => {
    const [toA, toB] = await resetIpRules(t.db, [
      { scopeType: 'global', cidr: '10.0.0.0/8' },
      { scopeType: 'global', cidr: '192.168.0.0/16' },
    ])
    // A(10.x)는 B 의 행을, B(192.168.x)는 A 의 행을 지운다 — 각자는 자기 행이 남아 통과한다. 둘 다 커밋되면 둘 다 잠긴다
    const result = await whileHeld(
      t,
      holdGuard(GUARD_LOCK_SUPER_ADMIN),
      () =>
        Promise.all([
          settle(service(t.db, reachable).remove(toB!, { revision: 0 }, principal(a), A_IP)),
          settle(service(t.db, reachable).remove(toA!, { revision: 0 }, principal(b), B_IP)),
        ]),
      { expectWait: true, waiters: 2 },
    )
    if (!result.ok) throw result.error
    const outcomes = result.value
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1)
    const failed = outcomes.find((outcome) => !outcome.ok)
    expect(failed && !failed.ok ? (failed.error as BusinessError).message : '').toBe(
      IP_ACCESS_MESSAGES.selfLockout,
    )
    expect(await ipRulesOf(t.db)).toHaveLength(1)
  })
})

// 🔴 켜짐 갈래는 셈(비잠금)이 DML 앞에서 읽기 뷰를 연다 — 참조 잠금이 잠금 단계 밖으로 나가면 켜짐에서만 1020 이 난다(최종 리뷰 I1)
describe.each(SURVIVAL_MODES)(
  '🔴 (r3) 스냅샷 격리 ON — 참조 잠금이 읽기 뷰보다 먼저다(%s)',
  (_mode, reachable) => {
    it('대상 사용자의 로그인 실패가 행을 쥔 동안 그 사용자 규칙 만들기가 기다렸다 성공한다(1020 없음)', async () => {
      const db = await snapshotKysely(t, true)
      try {
        const result = await whileHeld(
          t,
          async (connection: Connection) => {
            await connection.query(
              'select login_fail_count from users where user_no = ? for update',
              [b.userNo],
            )
            await connection.query(
              'update users set login_fail_count = login_fail_count + 1 where user_no = ?',
              [b.userNo],
            )
          },
          () =>
            service(db, reachable).create(
              { scopeType: 'user', scopeRefNo: b.userNo, cidr: '10.0.0.0/8' },
              principal(a),
              A_IP,
            ),
          { expectWait: true },
        )
        if (!result.ok) throw result.error
        expect(result.value.item).toMatchObject({ scopeType: 'user', scopeRefNo: b.userNo })
      } finally {
        await db.destroy()
      }
    })
  },
)
