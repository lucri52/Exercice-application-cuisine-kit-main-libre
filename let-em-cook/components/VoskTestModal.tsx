import { commonStyles } from '@/styles/common';
import { useVoskModel } from '@/hooks/useVoskModel';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

const say = (text: string) => {
  Speech.stop();
  Speech.speak(text, { language: 'fr-FR', pitch: 1, rate: 0.95 });
};

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function VoskTestModal({ visible, onClose }: Props) {
  const vosk = useVoskModel();
  const [isListening, setIsListening] = useState(false);
  const [voskPartial, setVoskPartial] = useState('');
  const [voskResult, setVoskResult] = useState('');
  const [voskTestError, setVoskTestError] = useState('');

  useEffect(() => {
    if (visible) {
      vosk.stop();
      setIsListening(false);
      setVoskPartial('');
      setVoskResult('');
      setVoskTestError('');
    } else {
      vosk.stop();
      Speech.stop();
      setIsListening(false);
      setVoskPartial('');
      setVoskResult('');
      setVoskTestError('');
    }
  }, [visible]);

  const startVoskTest = () => {
    setIsListening(true);
    setVoskPartial('');
    setVoskResult('');
    setVoskTestError('');

    vosk.start(
      (partial) => setVoskPartial(partial),
      (result) => {
        setIsListening(false);
        setVoskResult(result);
        setVoskPartial('');
        say(`Résultat : ${result}`);
      },
      (err) => {
        setIsListening(false);
        setVoskTestError(err);
        say('Erreur lors de la reconnaissance.');
      },
    );
  };

  const stopVoskTest = () => {
    vosk.stop();
    setIsListening(false);
    say('Écoute arrêtée.');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={commonStyles.settingsSpeechModalOverlay}>
        <View style={commonStyles.settingsSpeechModalCard}>
          <Text style={commonStyles.settingsSpeechModalTitle}>Test Vosk</Text>

          <Text style={commonStyles.settingsSpeechModalText}>
            Appuyez sur Écouter, parlez en français, puis Arrêter.
          </Text>

          {voskPartial !== '' && (
            <Text style={commonStyles.settingsSpeechModalLine}>
              En cours :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>{voskPartial}</Text>
            </Text>
          )}

          {voskResult !== '' && (
            <Text style={commonStyles.settingsSpeechModalLine}>
              Résultat :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>{voskResult}</Text>
            </Text>
          )}

          {voskTestError !== '' && (
            <Text style={commonStyles.settingsSpeechModalErrorText}>
              {voskTestError}
            </Text>
          )}

          {!isListening ? (
            <Pressable
              onPress={startVoskTest}
              style={commonStyles.settingsSpeechModalTestButton}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                {voskResult ? 'Réessayer' : 'Écouter'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={stopVoskTest}
              style={commonStyles.settingsSpeechModalTestButton}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                Arrêter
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
