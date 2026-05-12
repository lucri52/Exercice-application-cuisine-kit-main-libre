import { ExpoSpeechRecognitionModule } from '@jamsch/expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';

export function useVoiceNavigation() {
  const [isListening, setIsListening] = useState(false);

  const recognitionActiveRef = useRef(false);
  const restartingRef = useRef(false);
  const permissionGrantedRef = useRef(false);
  const screenFocusedRef = useRef(false);
  const navigatingRef = useRef(false);

  const stopRecognitionNow = useCallback(() => {
    recognitionActiveRef.current = false;
    restartingRef.current = false;
    setIsListening(false);
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
    try { ExpoSpeechRecognitionModule.abort(); } catch {}
  }, []);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    if (permissionGrantedRef.current) return true;
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    permissionGrantedRef.current = permission.granted;
    return permission.granted;
  }, []);

  return {
    isListening,
    setIsListening,
    recognitionActiveRef,
    restartingRef,
    permissionGrantedRef,
    screenFocusedRef,
    navigatingRef,
    stopRecognitionNow,
    ensurePermission,
  };
}
