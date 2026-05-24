import { commonStyles } from '@/styles/common';
import { ModelStatus, SpeechModel } from '@/types/speech';
import { getMicStatus } from '@/utils/text';
import React from 'react';
import { Text, View } from 'react-native';

type Props = {
  recognized: string;
  action: string;
  locale: string;
  model: SpeechModel;
  voskStatus?: ModelStatus;
  isListening: boolean;
};

// Affiche le statut de la reconnaissance vocale et les commandes reconnues.

export default function VoiceStatus({ recognized, action, locale, model, voskStatus, isListening }: Props) {
  return (
    <>
      {model === 'android' && (
        <View style={commonStyles.voiceInfoSmallRow}>
          <Text style={commonStyles.voiceStatusText}>Variante vocale : {locale}</Text>
        </View>
      )}

      <View style={commonStyles.voiceInfoSmallRow}>
        <Text style={commonStyles.voiceStatusText}>
          Statut micro : {getMicStatus(isListening, model, voskStatus)} | {model}
        </Text>
      </View>

      {recognized ? (
        <View style={commonStyles.recognizedWrapper}>
          <Text style={commonStyles.voiceStatusRecognizedText}>Entendu : {recognized}</Text>
          <Text style={commonStyles.voiceStatusActionText}>Action : {action || 'Aucune'}</Text>
        </View>
      ) : null}
    </>
  );
}
