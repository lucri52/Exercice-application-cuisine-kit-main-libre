import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STEP_KEY_PREFIX = 'recipe_step_';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const dish = dishes.find((item) => item.id === id);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    const loadStepFromStorage = async () => {
      if (!id) {
        setCurrentStepIndex(0);
        return;
      }

      try {
        const key = `${STEP_KEY_PREFIX}${id}`;
        const saved = await AsyncStorage.getItem(key);

        if (saved != null) {
          const parsed = Number(saved);
          if (!Number.isNaN(parsed)) {
            setCurrentStepIndex(parsed);
            return;
          }
        }

        setCurrentStepIndex(0);
      } catch (e) {
        console.warn('Erreur chargement étape recette :', e);
        setCurrentStepIndex(0);
      }
    };

    loadStepFromStorage();
  }, [id]);

  if (!dish || !id) {
    return (
      <View
        style={[
          commonStyles.screenFull,
          commonStyles.recipeScreenBackground,
        ]}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView
          edges={['top']}
          style={commonStyles.recipeTopSafeArea}
        />
        <View style={commonStyles.recipeContainer}>
          <Header rightIcon="back-settings" />
          <View style={commonStyles.recipeNotFoundContainer}>
            <Text style={commonStyles.recipeTitle}>
              Recette introuvable
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const totalSteps = dish.steps?.length ?? 0;
  const displayedStepNumber =
    totalSteps === 0 ? 0 : currentStepIndex + 1;

  const handleGoToSteps = () => {
    Speech.stop();
    router.push({
      pathname: '/recipe-steps',
      params: {
        id: dish.id,
        startAtIntro: 'true',
      },
    });
  };

  return (
    <View
      style={[
        commonStyles.screenFull,
        commonStyles.recipeScreenBackground,
      ]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView
        edges={['top']}
        style={commonStyles.recipeTopSafeArea}
      />

      <View style={commonStyles.recipeContainer}>
        <Header rightIcon="back-settings" />

        <ScrollView
          contentContainerStyle={commonStyles.recipeScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Image
            source={dish.image}
            style={commonStyles.recipeHeroImage}
            resizeMode="cover"
          />

          <Text style={commonStyles.recipeTitle}>{dish.title}</Text>

          <View style={commonStyles.recipeSectionCard}>
            <Text style={commonStyles.recipeSectionTitle}>
              Ingrédients
            </Text>
            {dish.ingredients.map((ingredient, index) => (
              <Text
                key={index}
                style={commonStyles.recipeListItem}
              >
                • {ingredient}
              </Text>
            ))}
          </View>

          <View style={commonStyles.recipeSectionCard}>
            <Text style={commonStyles.recipeSectionTitle}>
              Ustensiles
            </Text>
            {dish.utensils.map((utensil, index) => (
              <Text
                key={index}
                style={commonStyles.recipeListItem}
              >
                • {utensil}
              </Text>
            ))}
          </View>

          <View style={commonStyles.recipeSectionCard}>
            <View style={commonStyles.recipeStepsHeader}>
              <Text style={commonStyles.recipeSectionTitle}>
                Étapes
              </Text>

              <Pressable
                style={commonStyles.recipePlayButton}
                onPress={handleGoToSteps}
              >
                <Ionicons name="play" size={18} color="#FFFFFF" />
                <Text style={commonStyles.recipePlayButtonText}>
                  {totalSteps > 0
                    ? `Étape ${displayedStepNumber}`
                    : 'Play'}
                </Text>
              </Pressable>
            </View>

            {dish.steps.map((step, index) => (
              <Text
                key={index}
                style={commonStyles.recipeListItem}
              >
                {index + 1}. {step}
              </Text>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}