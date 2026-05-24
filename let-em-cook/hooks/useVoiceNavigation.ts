import { ExpoSpeechRecognitionModule } from '@jamsch/expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';

export function useVoiceNavigation() {
  // État exposé à l'UI pour afficher si une session d'écoute est active
  const [isListening, setIsListening] = useState(false);
  // État exposé à l'UI pour savoir si l'écran courant est au premier plan
  const [screenFocused, setScreenFocusedState] = useState(false);

  // Indique si la reconnaissance vocale est considérée comme active côté logique interne
  const recognitionActiveRef = useRef(false);
  // Évite de lancer plusieurs redémarrages automatiques en parallèle
  const restartingRef = useRef(false);
  // Mémorise si la permission micro a déjà été accordée
  const permissionGrantedRef = useRef(false);
  // Ref miroir de l'état de focus pour lecture synchrone dans les callbacks
  const screenFocusedRef = useRef(false);
  // Verrou utilisé pour empêcher certaines actions pendant une navigation d'écran
  const navigatingRef = useRef(false);

  const setScreenFocused = useCallback((v: boolean) => {
    // Met à jour à la fois la ref interne et l'état React exposé au composant
    screenFocusedRef.current = v;
    setScreenFocusedState(v);
  }, []);

  const stopRecognitionNow = useCallback(() => {
    // Réinitialise immédiatement l'état interne de reconnaissance
    recognitionActiveRef.current = false;
    restartingRef.current = false;
    setIsListening(false);

    // Arrêt "best effort" : on tente stop puis abort sans casser l'app en cas d'erreur native
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
    try { ExpoSpeechRecognitionModule.abort(); } catch {}
  }, []);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    // Évite de redemander la permission si elle a déjà été validée auparavant
    if (permissionGrantedRef.current) return true;

    // Demande l'autorisation micro au système natif
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();

    // Met en cache le résultat pour les appels suivants
    permissionGrantedRef.current = permission.granted;
    return permission.granted;
  }, []);

  return {
    isListening,
    setIsListening,
    screenFocused,
    setScreenFocused,
    recognitionActiveRef,
    restartingRef,
    permissionGrantedRef,
    screenFocusedRef,
    navigatingRef,
    stopRecognitionNow,
    ensurePermission,
  };
}