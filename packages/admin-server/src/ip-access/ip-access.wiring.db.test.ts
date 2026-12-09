import type { NestExpressApplication } from '@nestjs/platform-express'
import { CommonErrorCodes, errorRespSchema, stringifyJSON } from '@ssworks/admin-shared'
import request, { type Response } from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ACCOUNT_MESSAGES } from '../accounts/errors.js'
import { bootAdminApp } from '../test-support/admin-app.js'
import { seedRole, seedTeam, seedUser, type SeededUser } from '../test-support/auth.js'
import { createTestDatabase, type TestDatabase } from '../test-support/db.js'
import { testDbServer } from '../test-support/db-url.js'
import { resetIpRules, seedIpRule } from '../test-support/ip-access.js'

// 잔존 토큰 IP_REACHABLE_SUPER_ADMIN 이 Nest DI 로 역할 · 사용자 서비스에 닿는지(2f-1 스펙 P3 · P5 · §9-2 s2 → 2026-12-09 옵션
// 스펙 O4 — 0.15.0 까지는 표시 토큰 IP_ACCESS_ENABLED). 리터럴 ipAware 로 만든 서비스 테스트(super-admin.ip.db.test.ts)는 이것을
// 못 잰다 — 모듈 exports 에서 토큰이 빠지거나 서비스의 @Optional() @Inject 가 사라져도 셈이 조용히 "IP 를 모르는" 셈으로 돌아가
// 그쪽 테스트는 그대로 초록이다. 첫 묶음은 옵션 ipAccess.requireReachableSuperAdmin 을 켠 앱, 끝 묶음은 끈 앱(기본)이다.
// 🔴 두 케이스 모두 IP 를 아는 셈이면 409, 모르는 셈이면 200 이 되게 짠다. 🔴 전권자 셈은 DB 전역 상태라 이 파일이 자기 DB 를
// 갖는다(전권자는 R 과 U 둘뿐). 요청 주소는 정규화 뒤 127.0.0.1 이다(supertest 듀얼스택 — §14 R1-④).

const LOCAL = '127.0.0.1'

let t: TestDatabase
let app: NestExpressApplication
let rRole: bigint
let uRole: bigint
let reachable: SeededUser
let pinned: SeededUser

beforeAll(async () => {
  t = await createTestDatabase()
  uRole = await seedRole(t.db, { roleName: 'wire-u', permissions: ['*'] })
  rRole = await seedRole(t.db, { roleName: 'wire-r', permissions: ['*'] })
  // R: 요청자(user 규칙에 묶임 → "어디서나 닿는" 전권자가 아니다) · U: 규칙 없음 → global 층, 유일한 도달 가능 전권자
  pinned = await seedUser(t.db, { roleNo: rRole, userId: 'wire-r' })
  reachable = await seedUser(t.db, { roleNo: uRole, userId: 'wire-u' })
  app = await bootAdminApp(
    { ...testDbServer(), database: t.name, connectionLimit: 4 },
    { ipAccess: { requireReachableSuperAdmin: true } },
  )
})

afterAll(async () => {
  await app?.close()
  await t?.drop()
})

beforeEach(async () => {
  await resetIpRules(t.db)
  await seedIpRule(t.db, { scopeType: 'user', scopeRefNo: pinned.userNo, cidr: `${LOCAL}/32` })
})

async function signInPinned() {
  const agent = request.agent(app.getHttpServer())
  await agent
    .post('/admin/auth/login')
    .send({ userId: pinned.userId, password: pinned.password })
    .expect(200)
  return agent
}

function expectLastSuperAdmin(response: Response): void {
  expect(response.status).toBe(409)
  const body = errorRespSchema.parse(response.body)
  expect(body.code).toBe(CommonErrorCodes.ERR_COMMON_CONFLICT)
  expect(body.message).toBe(ACCOUNT_MESSAGES.lastSuperAdmin)
}

describe('잔존 토큰 → IP 를 아는 셈 (HTTP · 옵션 켬)', () => {
  it('🔴 사용자 — 도달 가능한 유일한 전권자를 팀 규칙이 있는 팀으로 옮기면 409, 소속 그대로(시나리오 B)', async () => {
    const team = await seedTeam(t.db, 'wire-team')
    await seedIpRule(t.db, { scopeType: 'team', scopeRefNo: team, cidr: '10.0.0.0/8' })
    const agent = await signInPinned()
    const response = await agent
      .patch(`/admin/users/${reachable.userNo}`)
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ teamNo: team, revision: 0 }))
    expectLastSuperAdmin(response)
    const rows = await t.db
      .selectFrom('teamUserMap')
      .select('teamNo')
      .where('userNo', '=', reachable.userNo)
      .execute()
    expect(rows).toEqual([])
  })

  it('🔴 역할 — 도달 가능한 유일한 전권자의 역할에서 * 를 빼면 409, 권한 그대로', async () => {
    const agent = await signInPinned()
    const response = await agent
      .patch(`/admin/roles/${uRole}`)
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ permissions: [], revision: 0 }))
    expectLastSuperAdmin(response)
    const role = await t.db
      .selectFrom('roles')
      .select(['permissions', 'revision'])
      .where('roleNo', '=', uRole)
      .executeTakeFirstOrThrow()
    expect(role.revision).toBe(0)
    expect(JSON.stringify(role.permissions)).toContain('*')
  })

  it('🔴 IP 쓰기 — 도달 가능한 유일한 전권자를 user 규칙으로 묶으면 409, 규칙 행이 늘지 않는다(옵션 → 해석 설정 → 셈)', async () => {
    const agent = await signInPinned()
    const response = await agent
      .post('/admin/ip-access')
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ scopeType: 'user', scopeRefNo: reachable.userNo, cidr: '10.0.0.0/8' }))
    expectLastSuperAdmin(response)
    const rows = await t.db
      .selectFrom('ipAccessRules')
      .select('ruleNo')
      .where('scopeType', '=', 'user')
      .where('scopeRefNo', '=', reachable.userNo)
      .execute()
    expect(rows).toEqual([])
  })
})

describe('잔존 옵션 꺼짐(기본) — 토큰이 false 로 닿아 IP 를 모르는 셈 (HTTP · 2026-12-09 옵션 스펙 O2 ② · O4)', () => {
  // 🔴 앞 묶음과 같은 모양(R: 요청자 · user 규칙에 묶임, U: 유일한 도달 가능 전권자)을 자기 DB 에 둔다 — 이 묶음은 상태를 바꾼다
  let o: TestDatabase
  let offApp: NestExpressApplication
  let oRRole: bigint
  let oURole: bigint
  let oPinned: SeededUser
  let oReachable: SeededUser

  beforeAll(async () => {
    o = await createTestDatabase()
    oURole = await seedRole(o.db, { roleName: 'wire-off-u', permissions: ['*'] })
    oRRole = await seedRole(o.db, { roleName: 'wire-off-r', permissions: ['*'] })
    oPinned = await seedUser(o.db, { roleNo: oRRole, userId: 'wire-off-r' })
    oReachable = await seedUser(o.db, { roleNo: oURole, userId: 'wire-off-u' })
    offApp = await bootAdminApp({ ...testDbServer(), database: o.name, connectionLimit: 4 })
    await resetIpRules(o.db)
    await seedIpRule(o.db, { scopeType: 'user', scopeRefNo: oPinned.userNo, cidr: `${LOCAL}/32` })
  })

  afterAll(async () => {
    await offApp?.close()
    await o?.drop()
  })

  async function signIn() {
    const agent = request.agent(offApp.getHttpServer())
    await agent
      .post('/admin/auth/login')
      .send({ userId: oPinned.userId, password: oPinned.password })
      .expect(200)
    return agent
  }

  // 🔴 첫 케이스다 — U 가 아직 유일한 도달 가능 전권자일 때 재야 켠 갈래(409)와 갈린다. 만든 규칙은 지워 뒤 케이스에 물려주지 않는다
  it('(o1 · HTTP) IP 쓰기 — 도달 가능한 유일한 전권자를 user 규칙으로 묶어도 201(옵션 → 해석 설정 → 가드만)', async () => {
    const agent = await signIn()
    const response = await agent
      .post('/admin/ip-access')
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ scopeType: 'user', scopeRefNo: oReachable.userNo, cidr: '10.0.0.0/8' }))
    expect(response.status).toBe(201)
    await o.db
      .deleteFrom('ipAccessRules')
      .where('scopeType', '=', 'user')
      .where('scopeRefNo', '=', oReachable.userNo)
      .execute()
  })

  it('🔴 (o2) 도달 가능한 유일한 전권자를 팀 규칙이 있는 팀으로 옮겨도 200 — 재직 ∧ * 는 둘이다', async () => {
    const team = await seedTeam(o.db, 'wire-off-team')
    await seedIpRule(o.db, { scopeType: 'team', scopeRefNo: team, cidr: '10.0.0.0/8' })
    const agent = await signIn()
    const response = await agent
      .patch(`/admin/users/${oReachable.userNo}`)
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ teamNo: team, revision: 0 }))
    expect(response.status).toBe(200)
    const rows = await o.db
      .selectFrom('teamUserMap')
      .select('teamNo')
      .where('userNo', '=', oReachable.userNo)
      .execute()
    expect(rows).toEqual([{ teamNo: team }])
  })

  it('(o2′) 그 사람의 역할에서 * 를 빼도 200 — 요청자(R)가 재직 ∧ * 로 남는다', async () => {
    const agent = await signIn()
    const response = await agent
      .patch(`/admin/roles/${oURole}`)
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ permissions: [], revision: 0 }))
    expect(response.status).toBe(200)
  })

  it('🔴 (o3) 꺼져도 IP 를 모르는 잔존은 그대로 — 마지막 재직 전권자의 역할에서 * 를 빼면 409', async () => {
    // o2′ 가 만든 상태(U 의 역할에 * 없음)를 직접 맞춘다 — 이 케이스만 돌려도(-t) R 이 마지막 재직 전권자다
    await o.db
      .updateTable('roles')
      .set({ permissions: JSON.stringify([]) })
      .where('roleNo', '=', oURole)
      .execute()
    const agent = await signIn()
    const response = await agent
      .patch(`/admin/roles/${oRRole}`)
      .set('Content-Type', 'application/json')
      .send(stringifyJSON({ permissions: [], revision: 0 }))
    expectLastSuperAdmin(response)
  })
})
