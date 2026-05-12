import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.center}>
          <Pressable style={styles.card} onPress={() => {}}>
            <Text style={styles.title}>{title}</Text>

            <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
              {(isHelp ? HELP_COMMANDS : list).map((item, index) => (
                <Text key={index} style={styles.item}>• {item}</Text>
              ))}
            </ScrollView>

            <View style={styles.actions}>
              <Pressable onPress={onClose} style={styles.closeButton}>
                <Text style={styles.closeText}>Fermer</Text>
              </Pressable>

              <Pressable onPress={onPlay} style={styles.playButton}>
                <Ionicons name="play" size={18} color="#FFFFFF" />
                <Text style={styles.playText}>Play</Text>
              </Pressable>
            </View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  center: {
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFF8F0',
    borderRadius: 18,
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3D2B1F',
    marginBottom: 16,
  },
  listScroll: {
    maxHeight: 320,
  },
  item: {
    fontSize: 16,
    color: '#4A382C',
    marginBottom: 8,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  closeButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#E6DED2',
  },
  closeText: {
    color: '#3D2B1F',
    fontWeight: '600',
  },
  playButton: {
    backgroundColor: '#9BE27A',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
