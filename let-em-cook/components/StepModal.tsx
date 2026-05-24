import { colors, commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

// Liste des commandes disponibles sur l'écran des étapes — à garder en phase avec recipe-steps.tsx
const HELP_COMMANDS = [
  'étape suivante',
  'étape précédente',
  'terminer',
  'ingrédients',
  'ustensiles',
  'répéter',
  'fermer les ingrédients',
  'fermer les ustensiles',
  "fermer l'aide",
  'fermer la fenêtre',
  'retour à la recette',
  'ouvre les paramètres',
  'menu principal',
];

type Props = {
  visible: boolean;
  title: string;
  list: string[];
  isHelp: boolean;
  onClose: () => void;
  onPlay: () => void;
};

export default function StepModal({ visible, title, list, isHelp, onClose, onPlay }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={commonStyles.stepModalOverlay}>
        <Pressable style={commonStyles.stepModalBackdrop} onPress={onClose} />

        <View style={commonStyles.stepModalCenter}>
          <Pressable style={commonStyles.stepModalCard} onPress={() => {}}>
            <Text style={commonStyles.stepModalTitle}>{title}</Text>

            <ScrollView style={commonStyles.stepModalListScroll} showsVerticalScrollIndicator={false}>
              {(isHelp ? HELP_COMMANDS : list).map((item, index) => (
                <Text key={index} style={commonStyles.recipeListItem}>• {item}</Text>
              ))}
            </ScrollView>

            <View style={commonStyles.stepModalActions}>
              <Pressable onPress={onClose} style={commonStyles.stepModalCloseButton}>
                <Text style={commonStyles.stepModalCloseText}>Fermer</Text>
              </Pressable>

              <Pressable onPress={onPlay} style={commonStyles.stepModalPlayButton}>
                <Ionicons name="play" size={18} color={colors.white} />
                <Text style={commonStyles.stepModalPlayText}>Play</Text>
              </Pressable>
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
