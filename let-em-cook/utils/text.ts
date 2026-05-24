import { ModelStatus, SpeechModel } from '@/types/speech';

export const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function getMicStatus(isListening: boolean, model: SpeechModel, voskStatus?: ModelStatus | string): string {
  if (isListening) return 'écoute active';
  if (model === 'vosk') {
    if (voskStatus === 'loading') return 'chargement modèle...';
    if (voskStatus === 'idle' || voskStatus === 'error') return 'modèle non chargé';
  }
  return 'relance...';
}
