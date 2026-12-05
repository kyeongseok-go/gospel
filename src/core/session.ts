import { create } from 'zustand'
import { rpc } from '../lib/supabase'
import type { Actor, Role } from './can'

export interface MeRole {
  role: Role
  unitId: string
  unitName: string
  unitKind: string
}

export interface Me {
  staffId: string
  label: string
  roles: MeRole[]
}

interface SessionState {
  me: Me | null
  loaded: boolean
  error: string | null
  refresh: () => Promise<void>
}

export const useSession = create<SessionState>((set) => ({
  me: null,
  loaded: false,
  error: null,
  refresh: async () => {
    try {
      const me = await rpc<Me | null>('core_me')
      set({ me, loaded: true, error: null })
    } catch (e) {
      set({ me: null, loaded: true, error: e instanceof Error ? e.message : '알 수 없는 오류' })
    }
  },
}))

export function toActor(me: Me | null): Actor | null {
  return me ? { roles: me.roles.map(({ role, unitId }) => ({ role, unitId })) } : null
}
