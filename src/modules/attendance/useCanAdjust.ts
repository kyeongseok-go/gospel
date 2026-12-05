import { ROLE_ACTIONS } from '../../core/can'
import { useSession } from '../../core/session'

/** 보정값 입력칸을 보일지만 정한다. 실제로 막는 것은 서버(att_save_adjustment). */
export function useCanAdjust(): boolean {
  const me = useSession((s) => s.me)
  return !!me && me.roles.some((r) => ROLE_ACTIONS[r.role].includes('staff.manage'))
}
