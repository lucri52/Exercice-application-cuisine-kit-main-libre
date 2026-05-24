import { SpeechLocale, SpeechModel } from '@/types/speech';
import {
  ExpoSpeechRecognitionModule,
  addSpeechRecognitionListener,
} from '@jamsch/expo-speech-recognition';
import { useFocusEffect } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useVoiceNavigation } from './useVoiceNavigation';
import { getVoskStatus, useVoskModel, whenVoskReady } from './useVoskModel';

export function useVoiceSession({
  localeRef,
  modelRef,
  model,
  onResult,
  continuous = true,
  interimResults = false,
}: {
  localeRef: { current: SpeechLocale };
  modelRef: { current: SpeechModel };
  model: SpeechModel;
  onResult: (text: string) => void;
  continuous?: boolean;
  interimResults?: boolean;
}) {
  const {
    isListening,
    setIsListening,
    setScreenFocused,
    recognitionActiveRef,
    restartingRef,
    screenFocusedRef,
    navigatingRef,
    stopRecognitionNow,
    ensurePermission,
  } = useVoiceNavigation();

  const vosk = useVoskModel();
  const voskRef = useRef(vosk);
  voskRef.current = vosk;

  const voiceSessionRef = useRef(0);
  const onResultRef = useRef(onResult);
  const restartRef = useRef<() => void>(() => {});
  // suit l'état natif réel ; vosk.isListening a un cycle de rendu de retard
  const voskRunningRef = useRef(false);
  const voskStartRef = useRef<() => void>(() => {});
  const androidSubsRef = useRef<{ remove: () => void }[]>([]);
  // bloque les résultats quand l'app est en arrière-plan — la reconnaissance peut continuer à tourner
  const suspendedRef = useRef(false);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // ── Android listener helpers ───────────────────────────────────────

  // retire tous les listeners de reconnaissance Android en cours
  const teardownAndroid = useCallback(() => {
    androidSubsRef.current.forEach((s) => s.remove());
    androidSubsRef.current = [];
  }, []);

  // branche les quatre listeners Android : start, end, error, result
  const setupAndroid = useCallback(() => {
    androidSubsRef.current = [
      addSpeechRecognitionListener('start', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = true;
        setIsListening(true);
      }),
      addSpeechRecognitionListener('end', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = false;
        setIsListening(false);
        if (!navigatingRef.current) restartRef.current();
      }),
      addSpeechRecognitionListener('error', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = false;
        setIsListening(false);
        if (!navigatingRef.current) restartRef.current();
      }),
      addSpeechRecognitionListener('result', (event) => {
        if (!screenFocusedRef.current) return;
        if (navigatingRef.current) return;
        if (suspendedRef.current) return;
        const transcript =
          event.results
            ?.find((r: any) => r?.transcript?.trim())
            ?.transcript?.trim() ??
          event.results?.[0]?.transcript?.trim() ??
          '';
        if (!transcript) return;
        onResultRef.current(transcript);
      }),
    ];
  }, []);

  // ── Android ───────────────────────────────────────────────────────

  // lance la reconnaissance Android avec la locale et le service de reconnaissance actifs
  const startAndroidNavigation = useCallback(
    async (sessionId?: number) => {
      try {
        if (!screenFocusedRef.current) return;
        if (recognitionActiveRef.current) return;
        if (navigatingRef.current) return;

        const granted = await ensurePermission();
        if (!granted) return;

        if (!screenFocusedRef.current) return;
        if (sessionId != null && sessionId !== voiceSessionRef.current) return;

        const defaultService =
          ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
        const servicePackage =
          typeof defaultService === 'string'
            ? defaultService
            : defaultService?.packageName;

        recognitionActiveRef.current = true;

        ExpoSpeechRecognitionModule.start({
          lang: localeRef.current,
          interimResults,
          maxAlternatives: 1,
          continuous,
          requiresOnDeviceRecognition: false,
          addsPunctuation: false,
          androidRecognitionServicePackage: servicePackage,
        });
      } catch {
        recognitionActiveRef.current = false;
      }
    },
    [continuous, interimResults, ensurePermission],
  );

  const restartAndroidNavigation = useCallback(() => {
    if (!screenFocusedRef.current) return;
    if (restartingRef.current) return;
    if (navigatingRef.current) return;

    restartingRef.current = true;
    recognitionActiveRef.current = false;

    const sessionId = voiceSessionRef.current;
    setTimeout(async () => {
      try {
        if (
          screenFocusedRef.current &&
          !navigatingRef.current &&
          sessionId === voiceSessionRef.current
        ) {
          await startAndroidNavigation(sessionId);
        }
      } finally {
        restartingRef.current = false;
      }
    }, 300);
  }, [startAndroidNavigation]);

  useEffect(() => {
    restartRef.current = restartAndroidNavigation;
  }, [restartAndroidNavigation]);

  // ── Vosk ──────────────────────────────────────────────────────────

  // démarre l'écoute Vosk si le modèle est prêt, sinon déclenche le chargement
  const startVoskListening = useCallback(() => {
    console.log('[useVoiceSession] startVoskListening — screenFocused=', screenFocusedRef.current, 'navigating=', navigatingRef.current, 'voskRunning=', voskRunningRef.current, 'status=', voskRef.current.status);
    if (!screenFocusedRef.current || navigatingRef.current || voskRunningRef.current) return;
    const liveStatus = getVoskStatus();
    if (liveStatus !== 'ready') {
      if (liveStatus === 'idle') voskRef.current.load();
      return;
    }
    const v = voskRef.current;

    voskRunningRef.current = true;
    setIsListening(true);

    v.start(
      (text: string) => {
        const trimmed = text.trim();
        if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current && trimmed) {
          onResultRef.current(trimmed);
        }
      },
      (text: string) => {
        voskRunningRef.current = false;
        setIsListening(false);
        const trimmed = text.trim();
        if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current && trimmed) {
          onResultRef.current(trimmed);
        }
        if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current) {
          setTimeout(() => {
            if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current) {
              voskStartRef.current();
            }
          }, 300);
        }
      },
      () => {
        voskRunningRef.current = false;
        setIsListening(false);
        if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current) {
          setTimeout(() => {
            if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current) {
              voskStartRef.current();
            }
          }, 300);
        }
      },
    );
  }, []);

  useEffect(() => {
    voskStartRef.current = startVoskListening;
  }, [startVoskListening]);


  // ── React le changement de modèle ───────────────

  const modelInitRef = useRef(false);
  useEffect(() => {
    if (!modelInitRef.current) {
      modelInitRef.current = true;
      return;
    }
    if (!screenFocusedRef.current) return;

    // Arrête le modèle actif
    teardownAndroid();
    stopRecognitionNow();
    if (voskRunningRef.current) {
      voskRef.current.stop();
      voskRunningRef.current = false;
    }
    restartingRef.current = false;
    setIsListening(false);

    // Démarre le nouveau model
    voiceSessionRef.current += 1;
    const sessionId = voiceSessionRef.current;

    if (modelRef.current === 'vosk') {
      // Delai le démarrage de Vosk pour laisser le temps à l'UI de se stabiliser après le changement de modèle,
      setTimeout(() => {
        if (screenFocusedRef.current && !navigatingRef.current && !voskRunningRef.current) {
          startVoskListening();
        }
      }, 500);
    } else {
      setupAndroid();
      startAndroidNavigation(sessionId);
    }
  }, [model]); 

  // ── Focus lifecycle ───────────────────────────────────────────────

  useFocusEffect(
    useCallback(() => {
      voiceSessionRef.current += 1;
      const sessionId = voiceSessionRef.current;
      setScreenFocused(true);
      navigatingRef.current = false;

      if (modelRef.current === 'vosk') {
        voskRunningRef.current = false;
        const v = voskRef.current;
        if (v.status === 'ready') {
          startVoskListening();
        } else {
          if (v.status !== 'loading') v.load();
        }

        // l'écran peut monter avant que le modèle ait fini de se charger
        const cancelReady = whenVoskReady(() => {
          if (screenFocusedRef.current && !voskRunningRef.current) {
            startVoskListening();
          }
        });

        return () => {
          cancelReady();
          setScreenFocused(false);
          voiceSessionRef.current += 1;
          voskRunningRef.current = false;
          voskRef.current.stop();
          Speech.stop();
        };
      }

      // Android branch
      setupAndroid();
      startAndroidNavigation(sessionId);

      return () => {
        teardownAndroid();
        setScreenFocused(false);
        voiceSessionRef.current += 1;
        recognitionActiveRef.current = false;
        restartingRef.current = false;

        try { ExpoSpeechRecognitionModule.abort(); } catch {}
        try { ExpoSpeechRecognitionModule.stop(); } catch {}

        Speech.stop();
      };
    }, [startAndroidNavigation, startVoskListening, setupAndroid, teardownAndroid]),
  );

  // ── AppState: redémarre la reconnaissance après sommeil/réveil ────────────────

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        suspendedRef.current = true;
        return;
      }

      if (nextState !== 'active') return;
      suspendedRef.current = false;
      if (!screenFocusedRef.current || navigatingRef.current) return;

      if (modelRef.current === 'vosk') {
        setTimeout(() => {
          if (screenFocusedRef.current && !navigatingRef.current && !suspendedRef.current && !voskRunningRef.current) {
            voskStartRef.current();
          }
        }, 700);
      } else {
        if (!recognitionActiveRef.current && !restartingRef.current) {
          teardownAndroid();
          setupAndroid();
          const sessionId = voiceSessionRef.current;
          setTimeout(() => startAndroidNavigation(sessionId), 400);
        }
      }
    });
    return () => subscription.remove();
  }, [startAndroidNavigation, setupAndroid, teardownAndroid]); 

  // ── Stop ──────────────────────────────────────────────────────────

  const stop = useCallback(() => {
    Speech.stop();
    teardownAndroid();
    if (modelRef.current === 'vosk') {
      voskRef.current.stop();
      voskRunningRef.current = false;
      setIsListening(false);
    } else {
      stopRecognitionNow();
    }
  }, [stopRecognitionNow, teardownAndroid]);

  return { isListening, navigatingRef, stop };
}
