// Gemini Multimodal Live API (Bidirectional WebSocket) Client
// Full-Duplex Real-Time Voice Conversation with Barge-in Interruption Support

import { ZENITH_SYSTEM_PROMPT, getGeminiApiKey } from './geminiService'
import { logChatMessage } from './supabaseClient'

export type LiveConnectionState = 'idle' | 'connecting' | 'connected' | 'error' | 'closed'

export type LiveCallbacks = {
  onStateChange: (state: LiveConnectionState, errorMsg?: string) => void
  onTranscriptReceived?: (role: 'user' | 'assistant', text: string) => void
  onUserVolume?: (volume: number) => void // 0.0 to 1.0 for visualizer
  onAiVolume?: (volume: number) => void // 0.0 to 1.0 for visualizer
  onAiSpeakingChange?: (isSpeaking: boolean) => void
}

// Convert Float32 audio samples to 16-bit Linear PCM Little-Endian
function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const output = new DataView(new ArrayBuffer(input.length * 2))
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]))
    output.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return output.buffer
}

// Downsample float32 audio to 16000Hz mono if source sample rate differs
function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input
  const ratio = inputSampleRate / 16000
  const newLength = Math.round(input.length / ratio)
  const result = new Float32Array(newLength)
  let offsetResult = 0
  let offsetInput = 0
  while (offsetResult < result.length) {
    const nextOffsetInput = Math.round((offsetResult + 1) * ratio)
    let accum = 0
    let count = 0
    for (let i = offsetInput; i < nextOffsetInput && i < input.length; i++) {
      accum += input[i]
      count++
    }
    result[offsetResult] = count > 0 ? accum / count : 0
    offsetResult++
    offsetInput = nextOffsetInput
  }
  return result
}

// Convert ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const len = bytes.byteLength
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary)
}

// Convert Base64 (24kHz 16-bit PCM little-endian) to Float32Array
function base64ToFloat32Array(base64: string): Float32Array {
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const dataView = new DataView(bytes.buffer)
  const float32 = new Float32Array(bytes.length / 2)
  for (let i = 0; i < float32.length; i++) {
    const int16 = dataView.getInt16(i * 2, true)
    float32[i] = int16 < 0 ? int16 / 0x8000 : int16 / 0x7fff
  }
  return float32
}

export class GeminiLiveSession {
  private ws: WebSocket | null = null
  private inputAudioCtx: AudioContext | null = null
  private outputAudioCtx: AudioContext | null = null
  private mediaStream: MediaStream | null = null
  private processorNode: ScriptProcessorNode | null = null
  private inputAnalyser: AnalyserNode | null = null
  private outputAnalyser: AnalyserNode | null = null
  private outputGainNode: GainNode | null = null
  private activeSources: AudioBufferSourceNode[] = []
  private nextPlayTime = 0
  private isMuted = false
  private isDestroyed = false
  private callbacks: LiveCallbacks
  private volumeAnimId: number | null = null

  constructor(callbacks: LiveCallbacks) {
    this.callbacks = callbacks
  }

  private getFormattedModel(): string {
    const liveModel =
      (import.meta.env.VITE_GEMINI_LIVE_MODEL as string) ||
      (import.meta.env.GEMINI_LIVE_MODEL as string) ||
      (typeof process !== 'undefined' ? (process.env.GEMINI_LIVE_MODEL || process.env.VITE_GEMINI_LIVE_MODEL) : '') ||
      'models/gemini-3.8-live'
    return liveModel.startsWith('models/') ? liveModel : `models/${liveModel}`
  }

  public async start(apiKeyOverride?: string) {
    this.isDestroyed = false
    const apiKey = (apiKeyOverride || getGeminiApiKey()).trim()

    if (!apiKey) {
      this.callbacks.onStateChange('error', 'Missing Gemini API key. Add VITE_GEMINI_API_KEY in .env or enter it in settings.')
      return
    }

    this.callbacks.onStateChange('connecting')

    try {
      // 1. Initialize Microphone Audio Stream
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      // 2. Setup Audio Contexts
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      this.inputAudioCtx = new AudioCtx()
      this.outputAudioCtx = new AudioCtx({ sampleRate: 24000 })

      this.outputGainNode = this.outputAudioCtx.createGain()
      this.outputAnalyser = this.outputAudioCtx.createAnalyser()
      this.outputAnalyser.fftSize = 256
      this.outputGainNode.connect(this.outputAnalyser)
      this.outputAnalyser.connect(this.outputAudioCtx.destination)

      this.inputAnalyser = this.inputAudioCtx.createAnalyser()
      this.inputAnalyser.fftSize = 256

      // Start volume monitor loop for visualizers
      this.startVolumeMonitoring()

      // 3. Connect to Gemini Multimodal Live API via WebSocket
      const liveEndpoint = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`
      this.ws = new WebSocket(liveEndpoint)

      this.ws.onopen = () => {
        if (this.isDestroyed) return
        this.callbacks.onStateChange('connected')

        // Target Gemini Live model: configurable, defaults to models/gemini-3.8-live
        const formattedModel = this.getFormattedModel()

        const setupMessage = {
          setup: {
            model: formattedModel,
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: 'Charon', // Deep calm male voice for Zenith
                  },
                },
              },
            },
            systemInstruction: {
              parts: [{ text: ZENITH_SYSTEM_PROMPT }],
            },
          },
        }

        this.ws?.send(JSON.stringify(setupMessage))

        // Start Mic Audio Streaming to WebSocket
        this.startMicrophoneCapture()
      }

      this.ws.onmessage = async (event) => {
        let text = ''
        if (event.data instanceof Blob) {
          text = await event.data.text()
        } else {
          text = event.data
        }

        try {
          const message = JSON.parse(text)
          this.handleServerMessage(message)
        } catch (err) {
          console.warn('Failed to parse WebSocket message:', err)
        }
      }

      this.ws.onerror = (err) => {
        console.error('Gemini Live WebSocket error:', err)
        this.callbacks.onStateChange('error', 'Gemini Live WebSocket connection failed. Please ensure your API key is valid and has Gemini Live access.')
      }

      this.ws.onclose = (event) => {
        console.log('Gemini Live WebSocket closed:', event.code, event.reason)
        if (!this.isDestroyed) {
          let reasonText = event.reason || ''
          if (event.code === 1008 || event.code === 4403 || reasonText.toLowerCase().includes('api_key') || reasonText.includes('403')) {
            reasonText = 'Gemini API key rejected or unauthorized. Please verify the key in .env or settings.'
          } else if (event.code === 1007 || reasonText.toLowerCase().includes('model') || reasonText.includes('not found')) {
            reasonText = `Model '${this.getFormattedModel()}' rejected by Gemini endpoint. Check model access on your key.`
          } else if (!reasonText && event.code !== 1000) {
            reasonText = `Connection closed (code ${event.code}). Verify API key permissions.`
          }
          this.callbacks.onStateChange('error', reasonText)
        }
      }
    } catch (err: any) {
      console.error('Failed to start Gemini Live session:', err)
      this.callbacks.onStateChange('error', err?.message || 'Could not access microphone.')
    }
  }

  // Handle incoming server packets from Gemini
  private handleServerMessage(message: any) {
    if (!message.serverContent) return

    const { modelTurn, turnComplete, interrupted } = message.serverContent

    // BARGE-IN INTERRUPTION: If user speaks, Gemini signals interrupted = true
    if (interrupted) {
      console.log('User interrupted Gemini Live speech (barge-in triggered)')
      this.stopAllAudioPlayback()
      this.callbacks.onAiSpeakingChange?.(false)
      return
    }

    if (modelTurn) {
      for (const part of modelTurn.parts) {
        // Text transcript if available
        if (part.text) {
          this.callbacks.onTranscriptReceived?.('assistant', part.text)
        }
        // Native PCM Audio chunk from Gemini (24kHz, 16-bit mono)
        if (part.inlineData && part.inlineData.data) {
          this.playAudioChunk(part.inlineData.data)
        }
      }
    }

    if (turnComplete) {
      this.callbacks.onTranscriptReceived?.('assistant', '[Turn complete]')
    }
  }

  // Stream microphone chunks to Gemini WebSocket
  private startMicrophoneCapture() {
    if (!this.inputAudioCtx || !this.mediaStream) return

    const source = this.inputAudioCtx.createMediaStreamSource(this.mediaStream)
    source.connect(this.inputAnalyser!)

    // Use ScriptProcessorNode for wide cross-browser audio buffer extraction
    const bufferSize = 2048
    this.processorNode = this.inputAudioCtx.createScriptProcessor(bufferSize, 1, 1)

    this.processorNode.onaudioprocess = (e) => {
      if (this.isMuted || !this.ws || this.ws.readyState !== WebSocket.OPEN) return

      const inputData = e.inputBuffer.getChannelData(0)
      // Downsample to 16kHz
      const downsampled = downsampleTo16k(inputData, this.inputAudioCtx!.sampleRate)
      // Convert to 16-bit PCM ArrayBuffer
      const pcm16 = floatTo16BitPCM(downsampled)
      const base64Chunk = arrayBufferToBase64(pcm16)

      const realtimePayload = {
        realtimeInput: {
          mediaChunks: [
            {
              mimeType: 'audio/pcm;rate=16000',
              data: base64Chunk,
            },
          ],
        },
      }

      this.ws.send(JSON.stringify(realtimePayload))
    }

    source.connect(this.processorNode)
    this.processorNode.connect(this.inputAudioCtx.destination)
  }

  // Playback incoming 24kHz audio from Gemini
  private playAudioChunk(base64Data: string) {
    if (!this.outputAudioCtx || !this.outputGainNode) return

    try {
      const float32Samples = base64ToFloat32Array(base64Data)
      if (float32Samples.length === 0) return

      const audioBuffer = this.outputAudioCtx.createBuffer(1, float32Samples.length, 24000)
      audioBuffer.getChannelData(0).set(float32Samples)

      const source = this.outputAudioCtx.createBufferSource()
      source.buffer = audioBuffer
      source.connect(this.outputGainNode)

      const currentTime = this.outputAudioCtx.currentTime
      const startTime = Math.max(currentTime, this.nextPlayTime)
      source.start(startTime)

      this.nextPlayTime = startTime + audioBuffer.duration
      this.activeSources.push(source)
      this.callbacks.onAiSpeakingChange?.(true)

      source.onended = () => {
        const idx = this.activeSources.indexOf(source)
        if (idx !== -1) this.activeSources.splice(idx, 1)
        if (this.activeSources.length === 0) {
          this.callbacks.onAiSpeakingChange?.(false)
        }
      }
    } catch (err) {
      console.warn('Error playing Gemini audio chunk:', err)
    }
  }

  // Instantly cut off all playing AI audio when interrupted
  public stopAllAudioPlayback() {
    for (const source of this.activeSources) {
      try {
        source.stop()
        source.disconnect()
      } catch {}
    }
    this.activeSources = []
    if (this.outputAudioCtx) {
      this.nextPlayTime = this.outputAudioCtx.currentTime
    }
    this.callbacks.onAiSpeakingChange?.(false)
  }

  // Send optional text to the live session
  public sendText(prompt: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return

    const payload = {
      clientContent: {
        turns: [
          {
            role: 'user',
            parts: [{ text: prompt }],
          },
        ],
        turnComplete: true,
      },
    }

    this.ws.send(JSON.stringify(payload))
    logChatMessage('user', prompt, { mode: 'gemini-live-text' })
  }

  public setMute(muted: boolean) {
    this.isMuted = muted
  }

  public getIsMuted(): boolean {
    return this.isMuted
  }

  private startVolumeMonitoring() {
    const inputData = new Uint8Array(128)
    const outputData = new Uint8Array(128)

    const update = () => {
      if (this.isDestroyed) return

      if (this.inputAnalyser && !this.isMuted) {
        this.inputAnalyser.getByteFrequencyData(inputData)
        let sum = 0
        for (let i = 0; i < inputData.length; i++) sum += inputData[i]
        const avg = sum / inputData.length / 255
        this.callbacks.onUserVolume?.(avg)
      } else {
        this.callbacks.onUserVolume?.(0)
      }

      if (this.outputAnalyser && this.activeSources.length > 0) {
        this.outputAnalyser.getByteFrequencyData(outputData)
        let sum = 0
        for (let i = 0; i < outputData.length; i++) sum += outputData[i]
        const avg = sum / outputData.length / 255
        this.callbacks.onAiVolume?.(avg)
      } else {
        this.callbacks.onAiVolume?.(0)
      }

      this.volumeAnimId = requestAnimationFrame(update)
    }

    this.volumeAnimId = requestAnimationFrame(update)
  }

  public destroy() {
    this.isDestroyed = true
    if (this.volumeAnimId) cancelAnimationFrame(this.volumeAnimId)

    this.stopAllAudioPlayback()

    if (this.processorNode) {
      try {
        this.processorNode.disconnect()
      } catch {}
      this.processorNode = null
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop())
      this.mediaStream = null
    }

    if (this.inputAudioCtx) {
      try {
        this.inputAudioCtx.close()
      } catch {}
      this.inputAudioCtx = null
    }

    if (this.outputAudioCtx) {
      try {
        this.outputAudioCtx.close()
      } catch {}
      this.outputAudioCtx = null
    }

    if (this.ws) {
      try {
        this.ws.close()
      } catch {}
      this.ws = null
    }

    this.callbacks.onStateChange('closed')
  }
}
