/**
 * Gemini Live Multimodal WebSocket Client
 * Connects to Google's BidiGenerateContent WebSocket endpoint for
 * real-time bidirectional audio conversation with automatic session resumption.
 */

export type VoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Aoede';

export type LiveConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'listening'
  | 'speaking'
  | 'interrupted'
  | 'error';

export interface UsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  totalTokenCount?: number;
}

export interface GeminiLiveOptions {
  apiKey: string;
  voiceName?: VoiceName;
  systemInstruction?: string;
  model?: string;
  onAudioData: (base64Pcm: string) => void;
  onInterrupted: () => void;
  onTurnComplete: () => void;
  onTranscript?: (text: string, isUser: boolean) => void;
  onUsageUpdate?: (usage: UsageMetadata) => void;
  onStateChange: (state: LiveConnectionState) => void;
  onError: (error: string) => void;
}

export class GeminiLiveClient {
  private ws: WebSocket | null = null;
  private options: GeminiLiveOptions;
  private state: LiveConnectionState = 'disconnected';
  private isSessionReady = false;
  private isExplicitDisconnect = false;
  private lastResumptionHandle: string | null = null;
  private connectResolve: (() => void) | null = null;
  private connectReject: ((err: Error) => void) | null = null;

  constructor(options: GeminiLiveOptions) {
    this.options = options;
  }

  updateConfig(updates: Partial<GeminiLiveOptions>): void {
    this.options = { ...this.options, ...updates };
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
        if (this.isSessionReady) {
          resolve();
        } else {
          this.connectResolve = resolve;
          this.connectReject = reject;
        }
        return;
      }

      const apiKey = this.options.apiKey.trim();
      if (!apiKey) {
        const error = 'Please enter your Gemini API Key in Settings to connect.';
        this.setState('error');
        this.options.onError(error);
        reject(new Error(error));
        return;
      }

      this.setState('connecting');
      this.isSessionReady = false;
      this.isExplicitDisconnect = false;
      this.connectResolve = resolve;
      this.connectReject = reject;

      // Use v1beta endpoint for Gemini Live Multimodal WebSocket
      const endpoint = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      try {
        this.ws = new WebSocket(endpoint);
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : 'Failed to establish WebSocket connection.';
        this.setState('error');
        this.options.onError(errMsg);
        reject(err);
        return;
      }

      this.ws.onopen = () => {
        // Send initial setup handshake with session resumption enabled
        this.sendInitialSetup();
      };

      this.ws.onmessage = async (event: MessageEvent) => {
        await this.handleMessage(event.data);
      };

      this.ws.onerror = () => {
        const errorMsg = 'WebSocket network error. Check your API key and network connection.';
        this.setState('error');
        this.options.onError(errorMsg);
        if (this.connectReject) {
          this.connectReject(new Error(errorMsg));
          this.connectReject = null;
        }
      };

      this.ws.onclose = (event: CloseEvent) => {
        const reason = event.reason || `Code ${event.code}`;
        console.warn(`Gemini Live WebSocket closed: ${reason}`);

        if (this.connectReject) {
          this.connectReject(new Error(`WebSocket closed during connection: ${reason}`));
          this.connectReject = null;
          this.connectResolve = null;
        }

        // Auto-reconnect with Session Resumption when server limits or timeouts occur
        if (!this.isExplicitDisconnect && this.lastResumptionHandle && (event.code === 1000 || event.code === 1008 || event.code === 1006)) {
          console.log('Session connection limit reached, auto-resuming session with handle...');
          this.isSessionReady = false;
          this.setState('connecting');
          setTimeout(() => {
            if (!this.isExplicitDisconnect) {
              this.connect().catch((e) => {
                this.options.onError(`Session resumption failed: ${e.message}`);
                this.setState('disconnected');
              });
            }
          }, 800);
          return;
        }

        if (event.code === 1008 || event.code === 4003 || event.code === 403) {
          this.options.onError(
            `Authentication failed (${reason}). Please verify your Gemini API key.`
          );
        } else if (event.code === 429) {
          this.options.onError('Rate limit or quota reached (HTTP 429). Please wait a moment before reconnecting.');
        } else if (!event.wasClean && this.state !== 'disconnected') {
          this.options.onError(`Live session closed: ${reason}`);
        }

        this.isSessionReady = false;
        this.setState('disconnected');
      };
    });
  }

  private sendInitialSetup(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const voice = this.options.voiceName || 'Charon';
    const rawModel = this.options.model || 'gemini-3.1-flash-live-preview';
    const model = rawModel.startsWith('models/') ? rawModel : `models/${rawModel}`;
    const systemPrompt =
      this.options.systemInstruction ||
      'You are a friendly, intelligent voice companion powered by Gemini Live. Keep your answers natural, conversational, concise, and direct, optimized for real-time spoken dialogue.';

    const setupMessage: Record<string, unknown> = {
      setup: {
        model,
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice,
              },
            },
          },
        },
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        sessionResumption: this.lastResumptionHandle ? { handle: this.lastResumptionHandle } : {},
      },
    };

    this.ws.send(JSON.stringify(setupMessage));
  }

  /**
   * Streams a 16kHz 16-bit PCM chunk from the user's mic to Gemini.
   */
  sendAudioChunk(base64Pcm: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isSessionReady) return;

    const message = {
      realtimeInput: {
        audio: {
          mimeType: 'audio/pcm;rate=16000',
          data: base64Pcm,
        },
      },
    };

    this.ws.send(JSON.stringify(message));
  }

  /**
   * Streams an image frame (JPEG format) for multimodal visual understanding.
   */
  sendImageChunk(base64Jpeg: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isSessionReady) return;

    const message = {
      realtimeInput: {
        video: {
          mimeType: 'image/jpeg',
          data: base64Jpeg,
        },
      },
    };

    this.ws.send(JSON.stringify(message));
  }

  /**
   * Sends a written user turn via clientContent.
   */
  sendTextMessage(text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isSessionReady) return;

    const message = {
      clientContent: {
        turns: [
          {
            role: 'user',
            parts: [{ text }],
          },
        ],
        turnComplete: true,
      },
    };

    this.ws.send(JSON.stringify(message));
    this.options.onTranscript?.(text, true);
  }

  private async handleMessage(data: string | Blob): Promise<void> {
    let textData: string;
    if (data instanceof Blob) {
      textData = await data.text();
    } else {
      textData = data;
    }

    try {
      const response = JSON.parse(textData);

      // 1. Check for session ready confirmation
      if (response.setupComplete) {
        console.log('Gemini Live session setupComplete!');
        this.isSessionReady = true;
        this.setState('connected');
        if (this.connectResolve) {
          this.connectResolve();
          this.connectResolve = null;
          this.connectReject = null;
        }
        return;
      }

      // 2. Check for session resumption token update
      if (response.sessionResumptionUpdate?.newHandle) {
        this.lastResumptionHandle = response.sessionResumptionUpdate.newHandle;
      }

      // 3. Check for server-side error payload
      if (response.error) {
        let errorMsg = response.error.message || `Gemini Live error (Code ${response.error.code || 'unknown'})`;
        if (errorMsg.toLowerCase().includes('model') && errorMsg.toLowerCase().includes('not found')) {
          errorMsg += ' - Try switching to gemini-2.0-flash-exp in Settings.';
        }
        console.error('Gemini Live API Error:', response.error);
        this.setState('error');
        this.options.onError(errorMsg);
        if (this.connectReject) {
          this.connectReject(new Error(errorMsg));
          this.connectReject = null;
          this.connectResolve = null;
        }
        return;
      }

      // 4. Check for server content
      if (response.serverContent) {
        const { modelTurn, interrupted, turnComplete } = response.serverContent;

        // Barge-in interruption detection
        if (interrupted) {
          this.setState('interrupted');
          this.options.onInterrupted();
          setTimeout(() => {
            if (this.state === 'interrupted') {
              this.setState('listening');
            }
          }, 800);
          return;
        }

        // Process model parts
        if (modelTurn && Array.isArray(modelTurn.parts)) {
          for (const part of modelTurn.parts) {
            // Audio response chunk
            if (part.inlineData && part.inlineData.data) {
              this.setState('speaking');
              this.options.onAudioData(part.inlineData.data);
            }
            // Textual transcript if returned
            if (part.text && this.options.onTranscript) {
              this.options.onTranscript(part.text, false);
            }
          }
        }

        // Turn completed
        if (turnComplete) {
          this.options.onTurnComplete();
          if (this.state === 'speaking') {
            this.setState('listening');
          }
        }
      }

      // 5. Check for usageMetadata metrics
      if (response.usageMetadata && this.options.onUsageUpdate) {
        this.options.onUsageUpdate(response.usageMetadata);
      }
    } catch (e) {
      console.error('Error parsing Gemini Live WebSocket message:', e);
    }
  }

  disconnect(): void {
    this.isExplicitDisconnect = true;
    this.lastResumptionHandle = null;
    this.isSessionReady = false;
    if (this.ws) {
      try {
        this.ws.close(1000, 'User initiated disconnect');
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.setState('disconnected');
  }

  private setState(state: LiveConnectionState): void {
    this.state = state;
    this.options.onStateChange(state);
  }

  getState(): LiveConnectionState {
    return this.state;
  }

  getIsReady(): boolean {
    return this.isSessionReady;
  }
}
