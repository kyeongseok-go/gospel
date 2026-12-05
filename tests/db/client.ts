import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321'
const key = process.env.SUPABASE_ANON_KEY ?? ''

/** 새 익명 세션 하나 = 새 기기 하나 */
export async function anonClient(): Promise<SupabaseClient> {
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const { error } = await client.auth.signInAnonymously()
  if (error) throw error
  return client
}

export async function staffClient(token: string, pin = '1234'): Promise<SupabaseClient> {
  const client = await anonClient()
  const { data, error } = await client.rpc('claim_invite', { token, pin })
  if (error) throw error
  if (!data.ok) throw new Error(`claim 실패: ${JSON.stringify(data)}`)
  return client
}

export async function unitId(client: SupabaseClient, name: string, kind: string): Promise<string> {
  const { data, error } = await client.from('core_org_unit').select('id').eq('name', name).eq('kind', kind)
  if (error) throw error
  if (!data || data.length === 0) throw new Error(`단위 없음: ${name}`)
  return data[0].id as string
}

export async function cellOf(client: SupabaseClient, district: string, cell: string): Promise<string> {
  const d = await unitId(client, district, 'district')
  const { data, error } = await client.from('core_org_unit').select('id').eq('parent_id', d).eq('name', cell)
  if (error) throw error
  return data![0].id as string
}
