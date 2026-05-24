import { commonStyles } from '@/styles/common';
import { SpeechLocale, StoredVoiceCommands } from '@/types/speech';
import { say } from '@/utils/speech';
import { normalizeText } from '@/utils/text';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from '@jamsch/expo-speech-recognition';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';

type VoiceCommandConfig = {
  id: string;
  label: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  commandConfig: VoiceCommandConfig | null;
  effectiveLocale: SpeechLocale;
  commandStore: StoredVoiceCommands;
  onSaved: (nextStore: StoredVoiceCommands) => void;
};

// Ce composant gère l'apprentissage d'une nouvelle commande vocale : il écoute l'utilisateur prononcer la commande, lui demande de confirmer le texte reconnu, et valide la commande si elle est répétée 3 fois de manière cohérente.

export default function LearningModal({
  visible,
  onClose,
  commandConfig,
  effectiveLocale,
  commandStore,
  onSaved,
}: Props) {
  const [learningValidatedWords, setLearningValidatedWords] = useState<string[]>([]);
  const [learningCandidate, setLearningCandidate] = useState('');
  const [learningListening, setLearningListening] = useState(false);
  const [learningError, setLearningError] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const recognizedTextRef = useRef('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const awaitingConfirmationRef = useRef(false);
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
    setLearningValidatedWords([]);
    setLearningCandidate('');
    setLearningError('');
    setLearningListening(false);
    updateRecognizedText('');
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
  };

  useEffect(() => {
    console.log('[LearningModal] visible changed →', visible, '| commandConfig=', commandConfig?.id);
    if (visible) {
      wasVisibleRef.current = true;
      reset();
      if (commandConfig) {
        say(`Ajout d'une commande pour ${commandConfig.label}. Dites-la trois fois.`);
      }
    } else if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      try { ExpoSpeechRecognitionModule.stop(); } catch (e) { console.warn('[LearningModal] stop() threw:', e); }
      try { ExpoSpeechRecognitionModule.abort(); } catch (e) { console.warn('[LearningModal] abort() threw:', e); }
      Speech.stop();
    }
  }, [visible]);

  const startLearningRecognition = async () => {
    console.log('[LearningModal] startLearningRecognition — effectiveLocale=', effectiveLocale);
    try {
      updateRecognizedText('');
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      setLearningError('');

      const defaultService = ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
      const pkg = typeof defaultService === 'string' ? defaultService : defaultService?.packageName;
      console.log('[LearningModal] recognition service pkg:', pkg ?? 'default');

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
      console.log('[LearningModal] ExpoSpeechRecognitionModule.start() called');
    } catch (e) {
      console.error('[LearningModal] startLearningRecognition threw:', e);
      setLearningError('Impossible de démarrer la reconnaissance');
    }
  };

  const askForConfirmation = (transcript: string) => {
    const clean = transcript.trim();
    if (!clean || awaitingConfirmationRef.current) return;
    setPendingTranscript(clean);
    updateAwaitingConfirmation(true);
    ExpoSpeechRecognitionModule.stop();
    say('Est-ce correct ?');
  };

  useSpeechRecognitionEvent('start', () => {
    console.log('[LearningModal] event:start — visible=', visible);
    if (!visibleRef.current) return;
    setLearningListening(true);
    setLearningError('');
  });

  useSpeechRecognitionEvent('end', () => {
    console.log('[LearningModal] event:end — visible=', visible, 'recognized=', recognizedTextRef.current);
    if (!visibleRef.current) return;
    setLearningListening(false);
    const t = recognizedTextRef.current.trim();
    if (t && !awaitingConfirmationRef.current && !pendingTranscript) {
      askForConfirmation(t);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (!visibleRef.current) return;
    console.error('[LearningModal] event:error — message=', event.message);
    setLearningListening(false);
    setLearningError(event.message || 'Erreur');
  });

  useSpeechRecognitionEvent('result', (event) => {
    const t = event.results?.[0]?.transcript?.trim() ?? '';
    console.log('[LearningModal] event:result — visible=', visible, 'isFinal=', event.isFinal, 'transcript=', t);
    if (!visibleRef.current) return;
    if (!t) return;
    updateRecognizedText(t);
    if (awaitingConfirmationRef.current) return;
    if (event.isFinal) askForConfirmation(t);
  });

  // valide le mot prononcé : 1ère occurrence → définit le candidat, suivantes → vérifient la cohérence
  const handleConfirmLearningWord = async () => {
    console.log('[LearningModal] handleConfirmLearningWord — pending=', pendingTranscript, 'candidate=', learningCandidate, 'validated=', learningValidatedWords.length);
    if (!pendingTranscript || !commandConfig) return;

    const normalized = normalizeText(pendingTranscript);
    console.log('[LearningModal] normalized=', normalized);
    if (!normalized) return;

    if (learningValidatedWords.length === 0) {
      setLearningCandidate(normalized);
      setLearningValidatedWords([normalized]);
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      updateRecognizedText('');
      Speech.stop();
      return;
    }

    // mot différent du candidat — on rejette pour ne pas enregistrer une commande incohérente
    if (normalized !== learningCandidate) {
      setLearningError(
        `Commande différente détectée : "${normalized}" au lieu de "${learningCandidate}".`,
      );
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      updateRecognizedText('');
      Speech.stop();
      return;
    }

    const nextValidated = [...learningValidatedWords, normalized].slice(0, 3);
    setLearningValidatedWords(nextValidated);
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();

    if (nextValidated.length >= 3) {
      const existing = commandStore[commandConfig.id] ?? [];
      if (!existing.includes(learningCandidate)) {
        const nextStore = {
          ...commandStore,
          [commandConfig.id]: [...existing, learningCandidate],
        };
        onSaved(nextStore);
      }

      Alert.alert(
        'Commande enregistrée',
        `"${learningCandidate}" a été ajoutée pour "${commandConfig.label}".`,
      );

      onClose();
    }
  };

  const handleRejectWord = async () => {
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();
    setLearningError('');
    await startLearningRecognition();
  };

  const learningProgressText = `${learningValidatedWords.length}/3`;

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
            Ajouter une commande
          </Text>

          <Text style={commonStyles.settingsSpeechModalText}>
            Dites la nouvelle commande 3 fois.
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Action :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {commandConfig?.label ?? 'Aucune'}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Progression :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {learningProgressText}
            </Text>
          </Text>

          <Text style={commonStyles.settingsSpeechModalLine}>
            Dernier texte :{' '}
            <Text style={commonStyles.settingsSpeechModalLineValue}>
              {recognizedText || 'Aucun'}
            </Text>
          </Text>

          {learningCandidate ? (
            <Text style={commonStyles.settingsSpeechModalLine}>
              Mot cible :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {learningCandidate}
              </Text>
            </Text>
          ) : null}

          {learningError ? (
            <Text style={commonStyles.settingsSpeechModalErrorText}>
              {learningError}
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
                  onPress={handleConfirmLearningWord}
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
              onPress={startLearningRecognition}
              disabled={learningListening || learningValidatedWords.length >= 3}
              style={[
                commonStyles.settingsSpeechModalTestButton,
                (learningListening || learningValidatedWords.length >= 3) &&
                  commonStyles.settingsSpeechModalTestButtonDisabled,
              ]}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                {learningListening ? 'Écoute en cours...' : 'Dire la commande'}
              </Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} style={commonStyles.settingsSpeechModalContinueButton}>
            <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
              Fermer
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
