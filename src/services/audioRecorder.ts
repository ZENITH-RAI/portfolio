/**
 * AudioRecorder captures microphone input, downsamples to 16,000 Hz,
 * encodes to 16-bit linear PCM (little-endian), and converts to Base64 chunks
 * suitable for the Gemini Live Multimodal WebSocket API.
 */

export interface AudioRecorderOptions {
  onAudioData: (base64Pcm: string) => void;
  onVolumeChange?: (volume: number) => void;
}

export class AudioRecorder {
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private onAudioData: (base64Pcm: string) => void;
  private onVolumeChange?: (volume: number) => void;
  private isRecording = false;
  private isMuted = false;
  private volumeInterval: number | null = null;

  constructor(options: AudioRecorderOptions) {
    this.onAudioData = options.onAudioData;
    this.onVolumeChange = options.onVolumeChange;
  }

  static async getMicrophones(): Promise<MediaDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter((d) => d.kind === 'audioinput');
    } catch {
      return [];
    }
  }

  async start(deviceId?: string): Promise<void> {
    if (this.isRecording) return;

    // Request high-quality speech microphone stream
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioContext = new AudioContextClass();

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
    
    // Analyser node for real-time visualization of user speech volume
    this.analyserNode = this.audioContext.createAnalyser();
    this.analyserNode.fftSize = 256;
    this.analyserNode.smoothingTimeConstant = 0.3;

    // 4096 sample buffer at e.g. 48kHz = ~85ms chunks
    const bufferSize = 4096;
    this.processorNode = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

    const inputSampleRate = this.audioContext.sampleRate;
    const targetSampleRate = 16000;

    this.processorNode.onaudioprocess = (event: AudioProcessingEvent) => {
      if (!this.isRecording || this.isMuted) return;

      const inputData = event.inputBuffer.getChannelData(0);
      
      // Downsample to 16kHz if needed
      const downsampled = this.downsample(inputData, inputSampleRate, targetSampleRate);
      
      // Convert Float32 to 16-bit linear PCM (little-endian)
      const pcm16 = this.floatTo16BitPCM(downsampled);

      // Convert to Base64
      const pcmBytes = new Uint8Array(pcm16.buffer, pcm16.byteOffset, pcm16.byteLength);
      const base64Pcm = this.uint8ArrayToBase64(pcmBytes);
      this.onAudioData(base64Pcm);
    };

    // Connect audio graph
    this.sourceNode.connect(this.analyserNode);
    this.analyserNode.connect(this.processorNode);
    // Connect to destination with muted gain to prevent feedback echo to speakers
    const silentGain = this.audioContext.createGain();
    silentGain.gain.value = 0;
    this.processorNode.connect(silentGain);
    silentGain.connect(this.audioContext.destination);

    this.isRecording = true;

    // Monitor volume for visualizer
    if (this.onVolumeChange && this.analyserNode) {
      const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
      this.volumeInterval = window.setInterval(() => {
        if (!this.isRecording || this.isMuted || !this.analyserNode) {
          this.onVolumeChange?.(0);
          return;
        }
        this.analyserNode.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const normalized = Math.min(1, average / 128);
        this.onVolumeChange?.(normalized);
      }, 50);
    }
  }

  setMute(muted: boolean): void {
    this.isMuted = muted;
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
    if (muted && this.onVolumeChange) {
      this.onVolumeChange(0);
    }
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  stop(): void {
    this.isRecording = false;

    if (this.volumeInterval !== null) {
      clearInterval(this.volumeInterval);
      this.volumeInterval = null;
    }

    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode = null;
    }

    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }

    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.onVolumeChange) {
      this.onVolumeChange(0);
    }
  }

  private downsample(buffer: Float32Array, inputRate: number, outputRate: number): Float32Array {
    if (inputRate === outputRate) return buffer;
    const ratio = inputRate / outputRate;
    const newLength = Math.round(buffer.length / ratio);
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetBuffer = 0;

    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
      let accum = 0;
      let count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
        accum += buffer[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }
    return result;
  }

  private floatTo16BitPCM(input: Float32Array): Int16Array {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return output;
  }

  private uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
    }
    return btoa(binary);
  }
}
