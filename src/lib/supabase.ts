import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// 번들에 들어가도 되는 것은 URL 과 anon 키뿐이다.
const url = import.meta.env.VITE_SUPABASE_URL ?? 'http://127.0.0.1:54321'
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const supabase: SupabaseClient = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'gospel-auth' },
})

/** 익명 세션이 없으면 만든다. 신청·링크 열기 전에 부른다. */
export async function ensureSession(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw new Error('서버에 연결하지 못했어요. 통신 상태를 확인해 주세요.')
}

/** RPC 호출 한 경로. 오류는 사용자에게 보여 줄 한국어 메시지로 바꾼다. */
export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  await ensureSession()
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(friendlyError(error.message))
  return data as T
}

export function friendlyError(message: string): string {
  if (/fetch|network|Failed to/i.test(message)) return '통신이 끊겼어요. 잠시 뒤 다시 시도해 주세요.'
  return message
}
