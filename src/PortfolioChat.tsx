import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Clock,
  Send,
  X,
  MessageSquare,
  Radio,
} from 'lucide-react'
import { AudioPlayer } from './services/audioPlayer'
import { AudioRecorder } from './services/audioRecorder'
import { GeminiLiveClient, type LiveConnectionState, type VoiceName } from './services/geminiLive'
import { soundEffects } from './services/soundEffects'
import { OrbVisualizer } from './components/OrbVisualizer'
import { ZENITH_SYSTEM_PROMPT, askGeminiZenith, getGeminiApiKey } from './geminiService'
import { fetchChatHistory, logChatMessage } from './supabaseClient'

type Message = {
  id: string
  role: 'user' | 'assistant'
  content: string
  modelUsed?: string
  time?: string
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600'

type PortfolioChatProps = {
  open: boolean
  onOpen: (trigger: HTMLButtonElement) => void
  onClose: () => void
}

export function PortfolioChat({ open, onOpen, onClose }: PortfolioChatProps) {
  const [activeTab, setActiveTab] = useState<'live' | 'text'>('live')
  const [connectionState, setConnectionState] = useState<LiveConnectionState>('disconnected')
  const [isMuted, setIsMuted] = useState(false)
  const [callDuration, setCallDuration] = useState(0)
  const [userVolume, setUserVolume] = useState(0)
  const [aiVolume, setAiVolume] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const selectedVoice: VoiceName = 'Charon'
  const selectedModel: string =
    import.meta.env.VITE_GEMINI_LIVE_MODEL || 'gemini-3.1-flash-live-preview'

  // Text chat state
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content:
        "Hey! It's Zenith Rai. I'm 23, living in Kathmandu, and building backend and AI systems independently. Ask me anything about my projects, resume, or engineering stack!",
    },
  ])
  const [textLoading, setTextLoading] = useState(false)

  // Service References from live-llm architecture
  const audioRecorderRef = useRef<AudioRecorder | null>(null)
  const audioPlayerRef = useRef<AudioPlayer | null>(null)
  const liveClientRef = useRef<GeminiLiveClient | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  // 1. Load Supabase conversation history
  useEffect(() => {
    if (open) {
      fetchChatHistory().then((history) => {
        if (history && history.length > 0) {
          const mapped: Message[] = history.map((h, idx) => ({
            id: h.id || `hist-${idx}`,
            role: h.role,
            content: h.content,
            modelUsed: h.metadata?.model,
            time: h.created_at ? new Date(h.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
          }))
          setMessages((prev) => [prev[0], ...mapped])
        }
      })
    }
  }, [open])

  const isConnected =
    connectionState !== 'disconnected' &&
    connectionState !== 'connecting' &&
    connectionState !== 'error'

  // 3. Call duration counter
  useEffect(() => {
    let timer: number | null = null
    if (isConnected) {
      timer = window.setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      setCallDuration(0)
    }
    return () => {
      if (timer) clearInterval(timer)
    }
  }, [isConnected])

  // 4. Scroll to bottom in text view
  useEffect(() => {
    if (open && activeTab === 'text' && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [messages, open, activeTab, textLoading])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // Teardown live session
  const disconnectSession = () => {
    soundEffects.playDisconnect()

    if (audioRecorderRef.current) {
      audioRecorderRef.current.stop()
      audioRecorderRef.current = null
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.stop()
      audioPlayerRef.current = null
    }
    if (liveClientRef.current) {
      liveClientRef.current.disconnect()
      liveClientRef.current = null
    }

    setConnectionState('disconnected')
    setUserVolume(0)
    setAiVolume(0)
    setIsMuted(false)
  }

  // Start Gemini Live Call (Exact live-llm pattern)
  const startLiveCall = async () => {
    setErrorMessage(null)

    const keyToUse = getGeminiApiKey()
    if (!keyToUse) {
      setErrorMessage('Gemini API key is not configured. Please set VITE_GEMINI_API_KEY in your environment.')
      return
    }

    try {
      setConnectionState('connecting')

      // 1. Initialize AudioPlayer (24kHz native PCM playback)
      const audioPlayer = new AudioPlayer({
        onVolumeChange: (vol) => setAiVolume(vol),
        onPlaybackStateChange: (isPlaying) => {
          if (isPlaying) {
            setConnectionState('speaking')
          } else if (liveClientRef.current?.getState() !== 'interrupted') {
            setConnectionState('listening')
          }
        },
      })
      await audioPlayer.resume()
      audioPlayerRef.current = audioPlayer

      // 2. Initialize GeminiLiveClient (Full-Duplex WebSocket)
      const liveClient = new GeminiLiveClient({
        apiKey: keyToUse,
        voiceName: selectedVoice,
        model: selectedModel,
        systemInstruction: ZENITH_SYSTEM_PROMPT,
        onAudioData: (base64Pcm) => {
          audioPlayer.playChunk(base64Pcm)
        },
        onInterrupted: () => {
          audioPlayer.interrupt()
          soundEffects.playInterrupt()
          setConnectionState('interrupted')
        },
        onTurnComplete: () => {
          // AI turn finished
        },
        onTranscript: (text, isUser) => {
          if (text) {
            setMessages((prev) => [
              ...prev,
              {
                id: 'live_' + Date.now(),
                role: isUser ? 'user' : 'assistant',
                content: text,
                modelUsed: selectedModel,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ])
            logChatMessage(isUser ? 'user' : 'assistant', text, {
              source: 'gemini-live-websocket',
              model: selectedModel,
            })
          }
        },
        onStateChange: (state) => {
          setConnectionState(state)
        },
        onError: (err) => {
          console.error('Gemini Live error:', err)
          setErrorMessage(err)
          disconnectSession()
        },
      })
      liveClientRef.current = liveClient

      // 3. Connect WebSocket handshake
      await liveClient.connect()

      // 4. Initialize AudioRecorder (16kHz linear PCM streaming)
      const audioRecorder = new AudioRecorder({
        onAudioData: (base64Pcm) => {
          liveClient.sendAudioChunk(base64Pcm)
        },
        onVolumeChange: (vol) => {
          setUserVolume(vol)
        },
      })

      await audioRecorder.start()
      audioRecorderRef.current = audioRecorder

      // Play pleasant rising connect chime
      soundEffects.playConnect()
      setConnectionState('listening')
    } catch (err: unknown) {
      console.error('Call initialization failed:', err)
      const msg = err instanceof Error ? err.message : 'Failed to connect to Gemini Live.'
      setErrorMessage(msg)
      disconnectSession()
    }
  }

  // Toggle Mute
  const toggleMute = () => {
    if (!audioRecorderRef.current) return
    const nextMute = !isMuted
    audioRecorderRef.current.setMute(nextMute)
    setIsMuted(nextMute)
  }

  // Interrupt Barge-In Button
  const interruptAi = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.interrupt()
      soundEffects.playInterrupt()
      setConnectionState('listening')
    }
  }

  const handleClose = () => {
    disconnectSession()
    onClose()
  }

  // Text Mode Submit
  const handleTextSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const q = draft.trim()
    if (!q || textLoading) return

    setDraft('')
    setTextLoading(true)

    const userMsg: Message = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMsg])
    logChatMessage('user', q, { client: 'portfolio-text' })

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }))
      const { text, modelUsed } = await askGeminiZenith(q, history, getGeminiApiKey())

      const assistantMsg: Message = {
        id: 'ast_' + Date.now(),
        role: 'assistant',
        content: text,
        modelUsed,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }

      setMessages((prev) => [...prev, assistantMsg])
      logChatMessage('assistant', text, { model: modelUsed })
    } catch (err) {
      console.error('Text chat error:', err)
    } finally {
      setTextLoading(false)
    }
  }

  return (
    <div className="portfolio-chat fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Floating Launcher Button */}
      <button
        type="button"
        aria-label="Talk to Zenith (Live)"
        aria-haspopup="dialog"
        aria-expanded={open}
        hidden={open}
        onClick={(event) => {
          onOpen(event.currentTarget)
        }}
        className={`${
          open ? 'hidden' : 'inline-flex'
        } chat-launcher relative size-14 items-center justify-center rounded-full border border-indigo-200 bg-white/95 p-1 text-slate-900 shadow-xl shadow-indigo-950/15 backdrop-blur-xl hover:border-indigo-300 ${focus}`}
      >
        <div
          aria-hidden="true"
          className="chat-launcher-label absolute right-full mr-3 flex items-center gap-2 whitespace-nowrap rounded-full border border-indigo-200 bg-white/95 px-4 py-2 text-sm font-bold tracking-tight text-slate-900 shadow-xl shadow-indigo-950/10 backdrop-blur-xl"
        >
          <span>Talk to Zenith</span>
          <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-white">
            LIVE
          </span>
        </div>
        <div className="relative size-full">
          <img
            src="/image/zenith/image.jpg"
            alt="Zenith Rai"
            className="size-full rounded-full object-cover ring-2 ring-indigo-500/20"
          />
          <span className="absolute bottom-0 right-0 size-3.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
        </div>
      </button>

      {/* Main Dialog Modal */}
      {open && (
        <section
          role="dialog"
          aria-labelledby="portfolio-chat-title"
          className="flex h-[min(41rem,calc(100dvh_-_2.5rem))] w-[min(29rem,calc(100vw_-_2rem))] flex-col overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-2xl shadow-indigo-950/40 motion-safe:transition-all"
        >
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between border-b border-violet-100 bg-gradient-to-r from-violet-100 via-indigo-50 to-white px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <img
                  src="/image/zenith/image.jpg"
                  alt="Zenith Rai"
                  className="size-10 rounded-2xl border border-violet-200/80 object-cover shadow-sm ring-2 ring-violet-500/20"
                />
                <span className="absolute -bottom-1 -right-1 size-3 rounded-full bg-emerald-500 ring-2 ring-white" />
              </div>
              <div>
                <h2 id="portfolio-chat-title" className="text-sm font-bold text-slate-900">
                  Zenith Rai
                </h2>
                <p className="text-[11px] text-slate-500">23 · Kathmandu · Independent Problem Solver</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Tab Selector */}
              <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-medium text-slate-600">
                <button
                  type="button"
                  onClick={() => setActiveTab('live')}
                  className={`rounded-lg px-2.5 py-1 transition flex items-center gap-1 ${
                    activeTab === 'live' ? 'bg-white text-violet-800 shadow-sm font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  <Phone className="size-3" />
                  Live
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  className={`rounded-lg px-2.5 py-1 transition flex items-center gap-1 ${
                    activeTab === 'text' ? 'bg-white text-violet-800 shadow-sm font-semibold' : 'hover:text-slate-900'
                  }`}
                >
                  <MessageSquare className="size-3" />
                  Text
                </button>
              </div>

              {/* Close */}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-xl text-slate-600 hover:bg-slate-100"
              >
                <X className="size-4" />
              </button>
            </div>
          </header>

          {/* TAB 1: GEMINI LIVE WITH ORB VISUALIZER */}
          {activeTab === 'live' && (
            <div className="flex flex-1 flex-col items-center justify-between p-6 bg-white text-slate-800 select-none">
              {/* Call Header / Status */}
              <div className="text-center">
                <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 border border-slate-200/80 px-3.5 py-1 text-xs text-slate-700 shadow-sm">
                  <span
                    className={`size-2 rounded-full ${
                      isConnected
                        ? 'bg-emerald-500 animate-ping'
                        : connectionState === 'connecting'
                        ? 'bg-amber-500 animate-pulse'
                        : 'bg-indigo-500'
                    }`}
                  />
                  <span className="font-semibold tracking-wide">
                    {isConnected
                      ? `LIVE CONVERSATION · ${formatDuration(callDuration)}`
                      : connectionState === 'connecting'
                      ? 'CONNECTING TO ZENITH LIVE...'
                      : 'Zenith Live'}
                  </span>
                </div>
                {connectionState !== 'disconnected' && (
                  <p className="mt-1.5 text-xs text-indigo-600 font-medium">
                    {connectionState === 'speaking'
                      ? 'Zenith is talking...'
                      : connectionState === 'listening'
                      ? 'Listening to you... speak naturally!'
                      : connectionState === 'interrupted'
                      ? 'Interrupted! Listening to you...'
                      : ''}
                  </p>
                )}
              </div>

              {/* Central Glowing Orb Visualizer from live-llm */}
              <div className="relative my-2 flex size-64 items-center justify-center">
                <OrbVisualizer
                  state={connectionState}
                  userVolume={userVolume}
                  aiVolume={aiVolume}
                />
                {/* Small Central Avatar Floating in Center of the Orb */}
                <div className="pointer-events-none absolute size-16 overflow-hidden rounded-full border-2 border-white shadow-xl ring-2 ring-indigo-500/20">
                  <img src="/image/zenith/image.jpg" alt="Zenith" className="size-full object-cover" />
                </div>
              </div>

              {/* Dynamic Subtitle / Live Guidance */}
              <div className="w-full text-center px-4 min-h-[1.5rem]">
                {errorMessage ? (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-2 text-xs text-rose-700">
                    <p className="font-semibold">{errorMessage}</p>
                  </div>
                ) : isConnected ? (
                  <p className="text-xs text-slate-600 italic leading-relaxed">
                    {connectionState === 'speaking'
                      ? '“Speaking to you in real-time. Just talk to interrupt me anytime!”'
                      : '“I’m listening! Ask me about my projects, background, or stack.”'}
                  </p>
                ) : null}
              </div>

              {/* Control Dock */}
              <div className="flex items-center gap-4 mt-2">
                {isConnected ? (
                  <>
                    {/* Mute Mic */}
                    <button
                      type="button"
                      onClick={toggleMute}
                      title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                      className={`grid size-12 place-items-center rounded-full transition shadow-md ${
                        isMuted
                          ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {isMuted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
                    </button>

                    {/* End Call Button */}
                    <button
                      type="button"
                      onClick={disconnectSession}
                      title="End Live Call"
                      className="grid size-16 place-items-center rounded-full bg-rose-600 text-white shadow-xl shadow-rose-600/30 hover:bg-rose-700 transition hover:scale-105"
                    >
                      <PhoneOff className="size-7" />
                    </button>

                    {/* Manual Interrupt (Barge-In) Button */}
                    <button
                      type="button"
                      onClick={interruptAi}
                      title="Interrupt Zenith (Barge-in)"
                      disabled={connectionState !== 'speaking'}
                      className={`grid size-12 place-items-center rounded-full transition shadow-md ${
                        connectionState === 'speaking'
                          ? 'bg-violet-600 text-white animate-pulse hover:bg-violet-700'
                          : 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed'
                      }`}
                    >
                      <Radio className="size-5" />
                    </button>
                  </>
                ) : (
                  /* Start Live Call Button */
                  <button
                    type="button"
                    onClick={startLiveCall}
                    disabled={connectionState === 'connecting'}
                    className="flex items-center gap-2.5 rounded-full bg-emerald-600 px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-500 transition hover:scale-105 disabled:bg-slate-300 disabled:text-slate-500"
                  >
                    <Phone className="size-5" />
                    {connectionState === 'connecting' ? 'Connecting to Live...' : 'Talk to Zenith AI'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: TEXT CHAT WITH SUPABASE HISTORY */}
          {activeTab === 'text' && (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div
                ref={logRef}
                role="log"
                tabIndex={0}
                className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-[#faf9ff] p-4 text-xs"
              >
                {messages.map((m) => (
                  <div key={m.id} className="space-y-1">
                    {m.role === 'user' ? (
                      <div className="ml-auto flex w-fit max-w-[85%] flex-col items-end">
                        <p className="rounded-2xl rounded-tr-sm bg-violet-700 px-3.5 py-2.5 text-sm text-white break-words shadow-sm">
                          {m.content}
                        </p>
                        {m.time && <span className="mr-1 mt-0.5 text-[10px] text-slate-400">{m.time}</span>}
                      </div>
                    ) : (
                      <div className="flex w-fit max-w-[92%] flex-col items-start">
                        <div className="rounded-2xl rounded-tl-sm border border-violet-100 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-sm leading-relaxed">
                          <p className="whitespace-pre-line">{m.content}</p>
                        </div>
                        {m.time && <span className="ml-1 mt-0.5 text-[10px] text-slate-400">{m.time}</span>}
                      </div>
                    )}
                  </div>
                ))}
                {textLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="size-2 animate-ping rounded-full bg-violet-500" />
                    <span>Zenith is typing...</span>
                  </div>
                )}
              </div>

              {/* Text Input Footer */}
              <div className="border-t border-violet-100 bg-white p-3">
                <form
                  onSubmit={handleTextSubmit}
                  className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 pl-3 focus-within:border-violet-400"
                >
                  <input
                    type="text"
                    placeholder="Ask Zenith about his projects, resume..."
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={textLoading}
                    className="flex-1 bg-transparent text-sm text-slate-900 outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || textLoading}
                    className="grid size-8 place-items-center rounded-xl bg-violet-700 text-white disabled:bg-violet-100 disabled:text-violet-400"
                  >
                    <Send className="size-4" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
