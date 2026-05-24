declare module 'whisper.rn' {
  export interface WhisperContext {
    transcribe(audioPath: string, options?: { language?: string }): Promise<{ result: string }>;
    release(): Promise<void>;
  }
  export function initWhisper(options: { filePath: string }): Promise<WhisperContext>;
}