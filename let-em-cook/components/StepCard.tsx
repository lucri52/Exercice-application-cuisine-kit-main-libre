import { colors, commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, ImageSourcePropType, Text, View } from 'react-native';

type CardType = 'intro' | 'step' | 'finish';

type Props = {
  type: CardType;
  text: string;
  stepNumber: number;
  dishImage: ImageSourcePropType;
  cardWidth: number;
  cardSpacing: number;
};

// Ce composant est utilisé pour afficher les cartes d'introduction, d'étape et de fin dans la navigation vocale.

export default function StepCard({ type, text, stepNumber, dishImage, cardWidth, cardSpacing }: Props) {
  const isIntro = type === 'intro';
  const isFinish = type === 'finish';

  const title = isIntro ? 'Navigation vocale' : isFinish ? 'Recette terminée' : `Étape ${stepNumber}`;

  // width et marginRight viennent des props — le reste des styles est dans commonStyles
  return (
    <View style={[commonStyles.stepCardBase, { width: cardWidth, marginRight: cardSpacing }]}>
      {isIntro && (
        <Image source={dishImage} style={commonStyles.stepCardHeroImage} resizeMode="cover" />
      )}

      {isFinish && (
        <Ionicons name="checkmark-circle" size={64} color={colors.playGreen} style={commonStyles.stepCardFinishIcon} />
      )}

      <Text style={commonStyles.stepCardTitle}>{title}</Text>
      <Text style={commonStyles.stepCardBody}>{text}</Text>
    </View>
  );
}
