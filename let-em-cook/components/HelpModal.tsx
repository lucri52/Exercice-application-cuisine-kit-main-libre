import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  commands: string[];
};

export default function HelpModal({ visible, onClose, commands }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Commandes disponibles</Text>

          {commands.map((cmd, index) => (
            <Text
              key={index}
              style={index === commands.length - 1 ? styles.lastCommand : styles.command}
            >
              • {cmd}
            </Text>
          ))}

          <Pressable onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>Fermer</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFF8F2',
    borderRadius: 20,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5C4033',
    marginBottom: 12,
    textAlign: 'center',
  },
  command: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 8,
  },
  lastCommand: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 16,
  },
  closeButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#E9DCCF',
  },
  closeText: {
    color: '#5C4033',
    fontWeight: '600',
  },
});
