/**
 * AudioPlayer handles continuous, gapless playback of 24,000 Hz 16-bit PCM
 * audio streams from the Gemini Live Multimodal API, including instant
 * interruption and volume analysis for visual feedback.
 */

export interface AudioPlayerOptions {
  onVolumeChange?: (volume: number) => void;
  onPlaybackStateChange?: (isPlaying: boolean) => void;
}

export class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private scheduledTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onVolumeChange?: (volume: number) => void;
  private onPlaybackStateChange?: (isPlaying: boolean) => void;
  private volumeInterval: number | null = null;
  private isPlaying = false;
  private targetSampleRate = 24000;

  constructor(options: AudioPlayerOptions = {}) {
    this.onVolumeChange = options.onVolumeChange;
    this.onPlaybackStateChange = options.onPlaybackStateChange;
  }

  private initContext(): void {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      // Initialize with 24kHz to match Gemini Live's audio output natively
      this.audioContext = new AudioContextClass({ sampleRate: this.targetSampleRate });
      
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.analyserNode.smoothingTimeConstant = 0.2;
      this.analyserNode.connect(this.audioContext.destination);

      this.scheduledTime = this.audioContext.currentTime;

      // Start volume monitor loop
      const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
      this.volumeInterval = window.setInterval(() => {
        if (!this.audioContext || !this.analyserNode) {
          this.onVolumeChange?.(0);
          return;
        }

        const now = this.audioContext.currentTime;
        const stillPlaying = this.scheduledTime > now && this.activeSources.length > 0;
        
        if (stillPlaying !== this.isPlaying) {
          this.isPlaying = stillPlaying;
          this.onPlaybackStateChange?.(this.isPlaying);
        }

        if (stillPlaying) {
          this.analyserNode.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          const normalized = Math.min(1, average / 110);
          this.onVolumeChange?.(normalized);
        } else {
          this.onVolumeChange?.(0);
        }
      }, 50);
    }
  }

  async resume(): Promise<void> {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  /**
   * Schedules a raw base64-encoded 24kHz 16-bit PCM audio chunk for gapless playback.
   */
  async playChunk(base64Pcm: string): Promise<void> {
    this.initContext();
    if (!this.audioContext || !this.analyserNode) return;

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    // Decode base64 to binary
    const binary = atob(base64Pcm);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    // Read 16-bit signed PCM samples
    const dataView = new DataView(bytes.buffer);
    const sampleCount = bytes.length / 2;
    const float32Data = new Float32Array(sampleCount);

    for (let i = 0; i < sampleCount; i++) {
      const int16 = dataView.getInt16(i * 2, true); // little-endian
      float32Data[i] = int16 < 0 ? int16 / 0x8000 : int16 / 0x7fff;
    }

    if (sampleCount === 0) return;

    // Create an AudioBuffer matching Gemini's output rate
    const audioBuffer = this.audioContext.createBuffer(1, sampleCount, this.targetSampleRate);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.analyserNode);

    // Schedule seamlessly
    const now = this.audioContext.currentTime;
    if (this.scheduledTime < now) {
      this.scheduledTime = now + 0.02; // tiny jitter cushion
    }

    source.start(this.scheduledTime);
    this.scheduledTime += audioBuffer.duration;

    this.activeSources.push(source);

    source.onended = () => {
      const index = this.activeSources.indexOf(source);
      if (index > -1) {
        this.activeSources.splice(index, 1);
      }
      source.disconnect();
    };
  }

  /**
   * Instantly stops playback and cancels queued buffers when user barges in or speech is interrupted.
   */
  interrupt(): void {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Source may already have ended
      }
    }
    this.activeSources = [];

    if (this.audioContext) {
      this.scheduledTime = this.audioContext.currentTime;
    }

    if (this.isPlaying) {
      this.isPlaying = false;
      this.onPlaybackStateChange?.(false);
    }
    this.onVolumeChange?.(0);
  }

  stop(): void {
    this.interrupt();

    if (this.volumeInterval !== null) {
      clearInterval(this.volumeInterval);
      this.volumeInterval = null;
    }

    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

