import { commonStyles } from '@/styles/common';
import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  commands: string[];
};

// Modal d'aide pour afficher les commandes disponibles

export default function HelpModal({ visible, onClose, commands }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={commonStyles.helpModalOverlay}>
        <View style={commonStyles.helpModalCard}>
          <Text style={commonStyles.helpModalTitle}>Commandes disponibles</Text>

          {commands.map((cmd, index) => (
            <Text
              key={index}
              style={index === commands.length - 1 ? commonStyles.helpModalLastCommand : commonStyles.helpModalCommand}
            >
              • {cmd}
            </Text>
          ))}

          <Pressable onPress={onClose} style={commonStyles.helpModalCloseButton}>
            <Text style={commonStyles.helpModalCloseText}>Fermer</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
