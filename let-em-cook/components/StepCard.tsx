import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';

type CardType = 'intro' | 'step' | 'finish';

type Props = {
  type: CardType;
  text: string;
  stepNumber: number;
  dishImage: ImageSourcePropType;
  cardWidth: number;
  cardSpacing: number;
};

export default function StepCard({ type, text, stepNumber, dishImage, cardWidth, cardSpacing }: Props) {
  const isIntro = type === 'intro';
  const isFinish = type === 'finish';

  const title = isIntro ? 'Navigation vocale' : isFinish ? 'Recette terminée' : `Étape ${stepNumber}`;

  return (
    <View style={[styles.card, { width: cardWidth, marginRight: cardSpacing }]}>
      {isIntro && (
        <Image source={dishImage} style={styles.heroImage} resizeMode="cover" />
      )}

      {isFinish && (
        <Ionicons name="checkmark-circle" size={64} color="#9BE27A" style={styles.finishIcon} />
      )}

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F6EEE3',
    borderRadius: 18,
    padding: 24,
    justifyContent: 'center',
    minHeight: 360,
  },
  heroImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 20,
  },
  finishIcon: {
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#3D2B1F',
    textAlign: 'center',
    marginBottom: 16,
  },
  body: {
    fontSize: 18,
    color: '#4A382C',
    lineHeight: 28,
    textAlign: 'center',
  },
});
