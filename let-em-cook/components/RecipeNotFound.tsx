import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { Stack } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RecipeNotFound() {
  return (
    <View style={[commonStyles.screenFull, commonStyles.recipeScreenBackground]}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={commonStyles.recipeTopSafeArea} />
      <View style={commonStyles.recipeContainer}>
        <Header rightIcon="back-settings" />
        <View style={commonStyles.recipeNotFoundContainer}>
          <Text style={commonStyles.recipeTitle}>Recette introuvable</Text>
        </View>
      </View>
    </View>
  );
}
