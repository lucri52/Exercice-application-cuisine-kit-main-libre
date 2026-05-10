import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { useRef, useState } from 'react';
import vosk from 'react-native-vosk';
import { unzip } from 'react-native-zip-archive';
import { ModelInfo, ModelStatus } from '../types/speech';

const MODEL_DIR = FileSystem.documentDirectory + 'vosk-model-fr/';
const ZIP_ASSET = require('../assets/models/vosk_fr.zip');

export function useVoskModel() {
  const [status, setStatus] = useState<ModelStatus>('idle');
  const [modelPath, setModelPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const loadingRef = useRef(false);
  const listenersRef = useRef<{ remove: () => void }[]>([]);

  const load = async () => {
    if (loadingRef.current || status === 'ready') return;
    loadingRef.current = true;
    setStatus('loading');
    setError(null);

    try {
      const dirInfo = await FileSystem.getInfoAsync(MODEL_DIR);
      if (!dirInfo.exists) {
        const [asset] = await Asset.loadAsync(ZIP_ASSET);
        if (!asset.localUri) throw new Error('Asset zip introuvable');
        const zipDest = FileSystem.cacheDirectory + 'vosk-fr.zip';
        await FileSystem.copyAsync({ from: asset.localUri, to: zipDest });
        await unzip(zipDest, MODEL_DIR);
        await FileSystem.deleteAsync(zipDest, { idempotent: true });
      }

      const cleanPath = MODEL_DIR.replace('file://', '');
      await vosk.loadModel(cleanPath);

      setModelPath(MODEL_DIR);
      setStatus('ready');
    } catch (e: any) {
      setError(e?.message ?? 'Erreur inconnue');
      setStatus('error');
    } finally {
      loadingRef.current = false;
    }
  };

  const start = (
    onPartial: (text: string) => void,
    onResult: (text: string) => void,
    onError?: (err: string) => void,
  ) => {
    listenersRef.current.forEach((l) => l.remove());
    listenersRef.current = [];

    vosk
      .start()
      .then(() => {
        setIsListening(true);

        // Pas de vrais partials natifs pour l’instant → on utilise onResult comme pseudo-partial
        listenersRef.current.push(
          vosk.onResult((res: string) => {
            onPartial(res);
          }),
        );

        listenersRef.current.push(
          vosk.onFinalResult((res: string) => {
            onResult(res);
            setIsListening(false);
          }),
        );

        listenersRef.current.push(
          vosk.onError((err: string) => {
            onError?.(String(err));
            setIsListening(false);
          }),
        );
      })
      .catch((e: any) => {
        onError?.(e?.message ?? 'Impossible de démarrer');
      });
  };

  const stop = () => {
    try {
      vosk.stop();
    } catch {}
    listenersRef.current.forEach((l) => l.remove());
    listenersRef.current = [];
    setIsListening(false);
  };

  const reset = async () => {
    stop();
    try {
      await FileSystem.deleteAsync(MODEL_DIR, { idempotent: true });
    } catch {}
    setStatus('idle');
    setModelPath(null);
    setError(null);
  };

  const info: ModelInfo = {
    name: 'Vosk fr-FR',
    version: '0.22',
    size: '~42 MB',
    files: ['am/', 'conf/', 'graph/', 'ivector/'],
    status,
    errorMessage: error ?? undefined,
    loadedPath: modelPath ?? undefined,
  };

  return { load, reset, start, stop, isListening, modelPath, status, error, info };
}