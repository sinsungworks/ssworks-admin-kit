// TeamMoveDialog 의 기본 문구 — 공개 · 얼림(3i E1 · E3).
//
// 정본: ssworks-axion-admin packages/frontend/src/components/team/TeamMoveDialog.vue(제목 · 안내 · 「맨 앞」 · 「{팀} 다음」)
// 바꾼 점: 하드코딩 문구를 키로 뺐다. 단어는 중립 「인원」 · 「팀」(축 UX 스펙 §2-1 ④).

export interface TeamMoveDialogMessages {
  title: string
  message: (teamName: string) => string
  parentLabel: string
  positionLabel: string
  first: string
  after: (teamName: string) => string
  noData: string
  cancel: string
  confirm: string
}

/** 기본 문구 — 공개(3i E1). 🔴 얼린다(E3) — 앱이 펼쳐 일부만 덮는다 */
export const DEFAULT_TEAM_MOVE_DIALOG_MESSAGES: Readonly<TeamMoveDialogMessages> =
  Object.freeze<TeamMoveDialogMessages>({
    title: '팀 이동',
    message: (teamName) => `「${teamName}」과(와) 하위 팀이 함께 옮겨집니다.`,
    parentLabel: '상위 팀',
    positionLabel: '위치',
    first: '맨 앞',
    after: (teamName) => `${teamName} 다음`,
    noData: '맞는 팀이 없습니다.',
    cancel: '취소',
    confirm: '이동',
  })
