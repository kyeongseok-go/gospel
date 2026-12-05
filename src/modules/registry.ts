// 모듈 선언. 조직단위별 켜기·끄기는 DB 의 core_module_toggle 에 둔다.
export type ModuleStatus = 'active' | 'placeholder'

export interface ModuleDeclaration {
  id: string
  title: string
  status: ModuleStatus
  tablePrefix: string
}

export const MODULES: readonly ModuleDeclaration[] = [
  { id: 'forms', title: '신청·취합', status: 'active', tablePrefix: 'frm_' },
  { id: 'attendance', title: '출석', status: 'active', tablePrefix: 'att_' },
  { id: 'studio', title: '이미지·내보내기', status: 'active', tablePrefix: 'std_' },
  // 자리만 둔다(HANDOFF 결정 7). 구현하지 않는다.
  { id: 'games', title: '게임', status: 'placeholder', tablePrefix: 'gam_' },
  { id: 'board', title: '게시판', status: 'placeholder', tablePrefix: 'brd_' },
  { id: 'notice', title: '공지', status: 'placeholder', tablePrefix: 'ntc_' },
  { id: 'meetup', title: '소모임', status: 'placeholder', tablePrefix: 'mtp_' },
  { id: 'newcomer', title: '새가족', status: 'placeholder', tablePrefix: 'nwc_' },
]

export const activeModules = (): ModuleDeclaration[] => MODULES.filter((m) => m.status === 'active')
