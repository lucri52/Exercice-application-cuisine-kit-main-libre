import { ModelStatus, SpeechModel } from '@/types/speech';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Props = {
  recognized: string;
  action: string;
  locale: string;
  model: SpeechModel;
  voskStatus?: ModelStatus;
  isListening: boolean;
};

function getMicStatus(isListening: boolean, model: SpeechModel, voskStatus?: ModelStatus) {
  if (isListening) return 'écoute active';
  if (model === 'vosk') {
    if (voskStatus === 'loading') return 'chargement modèle...';
    if (voskStatus === 'idle' || voskStatus === 'error') return 'modèle non chargé';
  }
  return 'relance...';
}

export default function VoiceStatus({ recognized, action, locale, model, voskStatus, isListening }: Props) {
  return (
    <>
      {model === 'android' && (
        <View style={styles.infoRow}>
          <Text style={styles.infoText}>Variante vocale : {locale}</Text>
        </View>
      )}

      <View style={styles.infoRow}>
        <Text style={styles.infoText}>
          Statut micro : {getMicStatus(isListening, model, voskStatus)} | {model}
        </Text>
      </View>

      {recognized ? (
        <View style={styles.recognizedWrapper}>
          <Text style={styles.recognizedText}>Entendu : {recognized}</Text>
          <Text style={styles.actionText}>Action : {action || 'Aucune'}</Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    alignItems: 'center',
    marginTop: 6,
  },
  infoText: {
    color: '#F6EEE3',
    fontSize: 13,
  },
  recognizedWrapper: {
    marginTop: 12,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  recognizedText: {
    color: '#F6EEE3',
    fontSize: 14,
    textAlign: 'center',
  },
  actionText: {
    color: '#F6EEE3',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
