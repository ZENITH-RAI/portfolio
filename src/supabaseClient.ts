import { createClient } from '@supabase/supabase-js'

const env =
  typeof import.meta !== 'undefined' && (import.meta as any).env
    ? (import.meta as any).env
    : typeof process !== 'undefined'
      ? process.env
      : {}

const supabaseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || 'https://xtdqezhwbgwflycakfen.supabase.co'
const supabaseAnonKey =
  env?.VITE_SUPABASE_ANON_KEY || env?.SUPABASE_ANON_KEY || 'sb_publishable_XgjAjDDatEX0D1zWgsoRXA_5ppNs0jz'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type ChatRecord = {
  id?: string
  session_id: string
  role: 'user' | 'assistant'
  content: string
  metadata?: Record<string, any>
  created_at?: string
}

export function getSessionId(): string {
  let sid = sessionStorage.getItem('zenith_chat_session')
  if (!sid) {
    sid = 'sess_' + Math.random().toString(36).substring(2, 12) + '_' + Date.now()
    sessionStorage.setItem('zenith_chat_session', sid)
  }
  return sid
}

export async function logChatMessage(role: 'user' | 'assistant', content: string, metadata: Record<string, any> = {}) {
  try {
    const sessionId = getSessionId()
    const { error } = await supabase.from('chat_messages').insert([
      {
        session_id: sessionId,
        role,
        content,
        metadata,
      },
    ])
    if (error) {
      console.warn('Supabase log message note:', error.message)
    }
  } catch (err) {
    console.warn('Failed to log message to Supabase:', err)
  }
}

export async function fetchChatHistory(): Promise<ChatRecord[]> {
  try {
    const sessionId = getSessionId()
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })

    if (error) {
      console.warn('Supabase fetch history note:', error.message)
      return []
    }
    return (data as ChatRecord[]) || []
  } catch (err) {
    console.warn('Failed to fetch chat history from Supabase:', err)
    return []
  }
}
