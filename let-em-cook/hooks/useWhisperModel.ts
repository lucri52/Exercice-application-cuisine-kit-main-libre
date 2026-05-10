import { Asset } from 'expo-asset';
import { Audio } from 'expo-av';
import { useRef, useState } from 'react';
import { initWhisper, type WhisperContext } from 'whisper.rn';
import { ModelInfo, ModelStatus } from '../types/speech';

export function useWhisperModel() {
  const [status, setStatus] = useState<ModelStatus>('idle');
  const [context, setContext] = useState<WhisperContext | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  const load = async () => {
    if (status === 'ready' || status === 'loading') return;

    setStatus('loading');
    setError(null);

    try {
      const [asset] = await Asset.loadAsync(
        require('../assets/models/ggml-small-cv11-french.bin'),
      );

      if (!asset.localUri) {
        throw new Error('Modèle GGML introuvable');
      }

      const ctx = await initWhisper({
        filePath: asset.localUri,
      });

      setContext(ctx);
      setStatus('ready');
    } catch (e: any) {
      setError(e?.message ?? 'Erreur inconnue');
      setStatus('error');
    }
  };

  const start = async (
    onPartial: (text: string) => void,
    onResult: (text: string) => void,
    onError?: (err: string) => void,
  ) => {
    if (!context) {
      onError?.('Modèle non chargé');
      return;
    }

    if (isListening) {
      onError?.('Whisper écoute déjà');
      return;
    }

    const { granted } = await Audio.requestPermissionsAsync();
    if (!granted) {
      onError?.('Permission microphone refusée');
      return;
    }

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { stop, subscribe } = await (context as any).transcribeRealtime({
        language: 'fr',
        realtimeAudioSec: 30,
        realtimeAudioSliceSec: 1,
        tokenTimestamps: false,
      });

      stopRef.current = stop;
      setIsListening(true);

      subscribe((evt: any) => {
        const rawText =
          evt?.data?.result ??
          evt?.result?.result ??
          evt?.result ??
          evt?.text ??
          '';

        const text = String(rawText).trim();
        if (!text) return;

        if (evt?.isCapturing === true) {
          onPartial(text);
        } else {
          onResult(text);
        }
      });
    } catch (e: any) {
      stopRef.current = null;
      setIsListening(false);
      onError?.(e?.message ?? 'Erreur Whisper realtime');
    }
  };

  const stop = async () => {
    try {
      stopRef.current?.();
    } catch {}

    stopRef.current = null;
    setIsListening(false);

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
    } catch {}
  };

  const transcribe = async (audioPath: string): Promise<string> => {
    if (!context) {
      throw new Error('Modèle non chargé');
    }

    const job = await (context as any).transcribe(audioPath, {
      language: 'fr',
      temperature: 0,
    });

    const result =
      job?.result ??
      job?.data?.result ??
      (job?.promise ? (await job.promise)?.result : '');

    return String(result ?? '').trim();
  };

  const release = async () => {
    await stop();

    try {
      await context?.release();
    } catch {}

    setContext(null);
    setStatus('idle');
    setError(null);
  };

  const info: ModelInfo = {
    name: 'Whisper small FR (GGML)',
    version: 'bofenghuang/whisper-small-cv11-french',
    size: '~244 MB',
    files: ['ggml-small-cv11-french.bin'],
    status,
    errorMessage: error ?? undefined,
  };

  return {
    load,
    release,
    start,
    stop,
    transcribe,
    context,
    isListening,
    status,
    error,
    info,
  };
}