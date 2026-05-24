export type SpeechModel = 'android' | 'vosk' | 'whisper';

export type StoredVoiceCommands = Record<string, string[]>;

export type SpeechLocale = 'fr-BE' | 'fr-FR' | 'fr-CA' | 'fr-CH'; // Android uniquement

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ModelInfo {
  name: string;
  version: string;
  size: string;
  files: string[];
  status: ModelStatus;
  errorMessage?: string;
  loadedPath?: string;
}