import { commonStyles } from '@/styles/common';
import { SpeechLocale } from '@/types/speech';
import { say } from '@/utils/speech';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from '@jamsch/expo-speech-recognition';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  selectedLocale: SpeechLocale;
  effectiveLocale: SpeechLocale;
  permissionGranted: boolean | null;
};

// Ce composant est un outil de test pour la reconnaissance vocale Android, permettant de vérifier que la configuration choisie fonctionne correctement sur l'appareil de l'utilisateur.

export default function AndroidSpeechTestModal({
  visible,
  onClose,
  selectedLocale,
  effectiveLocale,
  permissionGranted,
}: Props) {
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const recognizedTextRef = useRef('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  // ref en miroir de l'état pour que les handlers d'événements ne capturent pas une valeur périmée
  const awaitingConfirmationRef = useRef(false);
  const [validatedWords, setValidatedWords] = useState<string[]>([]);
  const wasVisibleRef = useRef(false);
  const visibleRef = useRef(visible);
  useEffect(() => { visibleRef.current = visible; }, [visible]);

  const updateRecognizedText = (v: string) => {
    recognizedTextRef.current = v;
    setRecognizedText(v);
  };

  const updateAwaitingConfirmation = (v: boolean) => {
    awaitingConfirmationRef.current = v;
    setAwaitingConfirmation(v);
  };

  const reset = () => {
    setIsListening(false);
    setSpeechError('');
    updateRecognizedText('');
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    setValidatedWords([]);
  };

  useEffect(() => {
    console.log('[AndroidSpeechTestModal] visible changed →', visible);
    if (visible) {
      wasVisibleRef.current = true;
      reset();
    } else if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      try { ExpoSpeechRecognitionModule.stop(); } catch (e) { console.warn('[AndroidSpeechTestModal] stop() threw on close:', e); }
      try { ExpoSpeechRecognitionModule.abort(); } catch (e) { console.warn('[AndroidSpeechTestModal] abort() threw on close:', e); }
      Speech.stop();
      reset();
    }
  }, [visible]);

  const startSpeechTest = async () => {
    console.log('[AndroidSpeechTestModal] startSpeechTest — effectiveLocale=', effectiveLocale);
    try {
      updateRecognizedText('');
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      setSpeechError('');

      const defaultService = ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
      const pkg = typeof defaultService === 'string' ? defaultService : defaultService?.packageName;
      console.log('[AndroidSpeechTestModal] using recognition service pkg:', pkg ?? 'default');

      ExpoSpeechRecognitionModule.start({
        lang: effectiveLocale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        androidRecognitionServicePackage: pkg || undefined,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
        },
      });
      console.log('[AndroidSpeechTestModal] ExpoSpeechRecognitionModule.start() called');
    } catch (e) {
      console.error('[AndroidSpeechTestModal] startSpeechTest threw:', e);
      setSpeechError('Impossible de démarrer la reconnaissance');
    }
  };

  // stoppe la reconnaissance avant de parler pour éviter que "oui/non" soit capturé comme nouvelle transcription
  const askForConfirmation = (transcript: string) => {
    console.log('[AndroidSpeechTestModal] askForConfirmation:', transcript);
    const clean = transcript.trim();
    if (!clean || awaitingConfirmationRef.current) return;
    setPendingTranscript(clean);
    updateAwaitingConfirmation(true);
    ExpoSpeechRecognitionModule.stop();
    say('Est-ce correct ?');
  };

  useSpeechRecognitionEvent('start', () => {
    console.log('[AndroidSpeechTestModal] event:start — visible=', visible);
    if (!visibleRef.current) return;
    setIsListening(true);
    setSpeechError('');
  });

  useSpeechRecognitionEvent('end', () => {
    console.log('[AndroidSpeechTestModal] event:end — visible=', visible, 'recognizedText=', recognizedTextRef.current);
    if (!visibleRef.current) return;
    setIsListening(false);
    const t = recognizedTextRef.current.trim();
    if (t && !awaitingConfirmationRef.current && !pendingTranscript) {
      askForConfirmation(t);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (!visibleRef.current) return;
    console.error('[AndroidSpeechTestModal] event:error — message=', event.message);
    setIsListening(false);
    setSpeechError(event.message || 'Erreur');
  });

  useSpeechRecognitionEvent('result', (event) => {
    const t = event.results?.[0]?.transcript?.trim() ?? '';
    console.log('[AndroidSpeechTestModal] event:result — visible=', visible, 'isFinal=', event.isFinal, 'transcript=', t);
    if (!visibleRef.current) return;
    if (!t) return;
    updateRecognizedText(t);
    if (awaitingConfirmationRef.current) return;
    if (event.isFinal) askForConfirmation(t);
  });

  const handleConfirmWord = () => {
    if (!pendingTranscript) return;
    setValidatedWords((prev) => [...prev, pendingTranscript].slice(0, 3));
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();
  };

  const handleRejectWord = async () => {
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();
    setSpeechError('');
    await startSpeechTest();
  };

  const progressText = `${validatedWords.length}/3`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={commonStyles.settingsSpeechModalOverlay}>
        <View style={commonStyles.settingsSpeechModalCard}>
          <Text style={commonStyles.settingsSpeechModalTitle}>
            Test Android speech recognizer
          </Text>

          <Text style={commonStyles.settingsSpeechModalText}>
            Parlez librement pour tester la reconnaissance vocale.
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Variante demandée :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {selectedLocale}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Variante utilisée :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {effectiveLocale}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Permission micro :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {permissionGranted ? 'accordée' : 'non accordée'}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Progression :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {progressText}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Dernier texte :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {recognizedText || 'Aucun'}
            </Text>
          </Text>

          {speechError ? (
            <Text style={commonStyles.settingsSpeechModalErrorText}>
              {speechError}
            </Text>
          ) : null}

          {awaitingConfirmation ? (
            <View style={commonStyles.settingsSpeechModalConfirmBlock}>
              <Text style={commonStyles.settingsSpeechModalRecognizedLine}>
                Reconnu :{' '}
                <Text style={commonStyles.settingsSpeechModalLineValue}>
                  {pendingTranscript}
                </Text>
              </Text>

              <Text style={commonStyles.settingsSpeechModalConfirmLabel}>
                Est-ce correct ?
              </Text>

              <View style={commonStyles.settingsSpeechModalConfirmButtonsRow}>
                <Pressable
                  onPress={handleConfirmWord}
                  style={commonStyles.settingsSpeechModalYesButton}
                >
                  <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                    Oui
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleRejectWord}
                  style={commonStyles.settingsSpeechModalNoButton}
                >
                  <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                    Non
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={startSpeechTest}
              disabled={isListening}
              style={[
                commonStyles.settingsSpeechModalTestButton,
                isListening && commonStyles.settingsSpeechModalTestButtonDisabled,
              ]}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                {isListening ? 'Écoute en cours...' : 'Tester'}
              </Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} style={commonStyles.settingsSpeechModalContinueButton}>
            <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
              Fermer
            </Text>
          </Pressable>

          {validatedWords.length >= 3 && (
            <Text style={commonStyles.settingsSpeechModalSuccessText}>
              3 mots validés avec succès ✓
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}
