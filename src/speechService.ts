// Speech & Voice Service for Zenith Rai Gemini Live Experience

export function hasSpeechSynthesis(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function hasSpeechRecognition(): boolean {
  if (typeof window === 'undefined') return false
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
}

function getBestZenithVoice(): SpeechSynthesisVoice | null {
  if (!hasSpeechSynthesis()) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices || voices.length === 0) return null

  // Prefer English male or natural voices
  const preferred =
    voices.find(
      (v) =>
        v.lang.startsWith('en') &&
        (v.name.includes('Male') ||
          v.name.includes('Natural') ||
          v.name.includes('David') ||
          v.name.includes('Guy') ||
          v.name.includes('George') ||
          v.name.includes('James'))
    ) ||
    voices.find((v) => v.lang.startsWith('en')) ||
    voices[0]

  return preferred
}

export function speakGreeting(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!hasSpeechSynthesis()) return resolve(false)

    try {
      window.speechSynthesis.cancel() // clear any queue

      const utterance = new SpeechSynthesisUtterance("Hey it's Zenith Rai. Wanna talk?")
      utterance.rate = 1.0
      utterance.pitch = 0.95 // slightly deeper, confident young developer voice

      const voice = getBestZenithVoice()
      if (voice) utterance.voice = voice

      utterance.onend = () => resolve(true)
      utterance.onerror = (e) => {
        console.warn('Speech error/blocked:', e)
        resolve(false)
      }

      window.speechSynthesis.speak(utterance)

      // Resolve true if synthesis starts
      setTimeout(() => {
        if (window.speechSynthesis.speaking) resolve(true)
      }, 200)
    } catch (err) {
      console.warn('Speech synthesis exception:', err)
      resolve(false)
    }
  })
}

export function speakText(text: string, onStart?: () => void, onEnd?: () => void) {
  if (!hasSpeechSynthesis()) return

  try {
    window.speechSynthesis.cancel()

    // Clean markdown symbols for cleaner speech
    const cleanText = text
      .replace(/[*_#`~[\]]/g, '')
      .replace(/https?:\/\/\S+/g, 'link on website')
      .trim()

    if (!cleanText) return

    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.rate = 1.05
    utterance.pitch = 0.95

    const voice = getBestZenithVoice()
    if (voice) utterance.voice = voice

    utterance.onstart = () => onStart?.()
    utterance.onend = () => onEnd?.()
    utterance.onerror = () => onEnd?.()

    window.speechSynthesis.speak(utterance)
  } catch (err) {
    console.warn('Failed to speak text:', err)
    onEnd?.()
  }
}

export function stopSpeaking() {
  if (hasSpeechSynthesis()) {
    try {
      window.speechSynthesis.cancel()
    } catch {}
  }
}

export function startVoiceRecognition(
  onTranscript: (text: string) => void,
  onEnd?: () => void,
  onError?: (err: any) => void
): { stop: () => void } | null {
  if (!hasSpeechRecognition()) {
    console.warn('Speech recognition not supported in this browser.')
    return null
  }

  try {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const recognition = new SpeechRec()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'

    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript
      if (transcript) {
        onTranscript(transcript)
      }
    }

    recognition.onerror = (event: any) => {
      console.warn('Voice recognition error:', event.error)
      onError?.(event.error)
    }

    recognition.onend = () => {
      onEnd?.()
    }

    recognition.start()

    return {
      stop: () => {
        try {
          recognition.stop()
        } catch {}
      },
    }
  } catch (err) {
    console.warn('Error starting speech recognition:', err)
    onError?.(err)
    return null
  }
}
