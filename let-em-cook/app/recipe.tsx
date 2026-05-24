import voiceCommands from '@/assets/data/commands.json';
import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import HelpModal from '@/components/HelpModal';
import RecipeNotFound from '@/components/RecipeNotFound';
import { LOCALE_KEY, MODEL_KEY, STEP_KEY_PREFIX, VOICE_COMMANDS_KEY } from '@/constants/storage';
import { useCommandDebounce } from '@/hooks/useCommandDebounce';
import { useVoiceSession } from '@/hooks/useVoiceSession';
import { getCachedPreferredModel, useVoskModel } from '@/hooks/useVoskModel';
import { colors, commonStyles } from '@/styles/common';
import { SpeechLocale, SpeechModel, StoredVoiceCommands } from '@/types/speech';
import { getMicStatus, normalizeText } from '@/utils/text';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// pixels parcourus à chaque commande vocale de défilement
const SCROLL_AMOUNT = 260;

// écran affichant les détails d'une recette, avec support vocal pour la navigation et le défilement

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [helpVisible, setHelpVisible] = useState(false);
  const [recognizedCommand, setRecognizedCommand] = useState('');
  const [lastAction, setLastAction] = useState('');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [selectedModel, setSelectedModel] = useState<SpeechModel>(getCachedPreferredModel);

  const isDuplicateCommand = useCommandDebounce();
  const vosk = useVoskModel();

  const scrollViewRef = useRef<ScrollView>(null);
  const currentScrollYRef = useRef(0);
  const selectedLocaleRef = useRef<SpeechLocale>('fr-BE');
  const selectedModelRef = useRef<SpeechModel>(getCachedPreferredModel());
  const commandStoreRef = useRef<StoredVoiceCommands>({});
  // ref stable pour que useVoiceSession ne recrée pas ses callbacks à chaque rendu
  const onResultRef = useRef<(text: string) => void>(() => {});

  const { isListening, navigatingRef, stop } = useVoiceSession({
    localeRef: selectedLocaleRef,
    modelRef: selectedModelRef,
    model: selectedModel,
    onResult: useCallback((text: string) => onResultRef.current(text), []),
  });

  const dish = dishes.find((item) => item.id === id);

  const openSettings = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setLastAction('Ouverture des paramètres');
    stop();
    router.push('/settings');
    setTimeout(() => { navigatingRef.current = false; }, 1000);
  }, [stop]);

  const goHome = useCallback(() => {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setLastAction('Retour au menu principal');
    stop();
    router.replace('/');
    setTimeout(() => { navigatingRef.current = false; }, 1000);
  }, [stop]);

  const handleGoToSteps = useCallback(() => {
    if (!dish || navigatingRef.current) return;
    navigatingRef.current = true;
    setLastAction('Ouverture des étapes');
    stop();
    router.push({ pathname: '/recipe-steps', params: { id: dish.id, startAtIntro: 'true' } });
    setTimeout(() => { navigatingRef.current = false; }, 1000);
  }, [dish, stop]);

  const scrollDown = useCallback(() => {
    currentScrollYRef.current += SCROLL_AMOUNT;
    scrollViewRef.current?.scrollTo({ y: currentScrollYRef.current, animated: true });
    setLastAction('Défilement vers le bas');
  }, []);

  const scrollUp = useCallback(() => {
    currentScrollYRef.current = Math.max(0, currentScrollYRef.current - SCROLL_AMOUNT);
    scrollViewRef.current?.scrollTo({ y: currentScrollYRef.current, animated: true });
    setLastAction('Défilement vers le haut');
  }, []);

  // analyse la transcription et applique la commande correspondante (défilement, navigation, aide)
  const executeVoiceCommand = useCallback(
    (rawText: string) => {
      const text = normalizeText(rawText);
      if (!text) return;

      const store = commandStoreRef.current;
      const recipeCmds = voiceCommands.recipe;

      const downCommands = [...recipeCmds.down, ...(store['recipe_down'] ?? [])].map(normalizeText);
      const upCommands = [...recipeCmds.up, ...(store['recipe_up'] ?? [])].map(normalizeText);
      const stepsCommands = [...recipeCmds.steps, ...(store['recipe_steps'] ?? [])].map(normalizeText);
      const settingsCommands = [...recipeCmds.settings, ...(store['recipe_settings'] ?? [])].map(normalizeText);
      const backHomeCommands = [...recipeCmds.home, ...(store['recipe_home'] ?? [])].map(normalizeText);
      const helpCommands = [...recipeCmds.help, ...(store['recipe_help'] ?? [])].map(normalizeText);
      const closeHelpCommands = [...recipeCmds.close_help, ...(store['recipe_close_help'] ?? [])].map(normalizeText);

      const containsMatch = (commands: string[]) =>
        commands.some((cmd) => text.includes(cmd));
      const exactMatch = (commands: string[]) =>
        commands.some((cmd) => normalizeText(cmd) === text);

      if (containsMatch(downCommands)) {
        if (isDuplicateCommand('down')) return;
        scrollDown();
        return;
      }
      if (containsMatch(upCommands)) {
        if (isDuplicateCommand('up')) return;
        scrollUp();
        return;
      }
      if (exactMatch(stepsCommands)) {
        if (isDuplicateCommand('start')) return;
        handleGoToSteps();
        return;
      }
      if (exactMatch(settingsCommands)) {
        if (isDuplicateCommand('settings')) return;
        openSettings();
        return;
      }
      if (exactMatch(backHomeCommands)) {
        if (isDuplicateCommand('home')) return;
        goHome();
        return;
      }
      if (exactMatch(closeHelpCommands)) {
        setHelpVisible(false);
        return;
      }
      if (exactMatch(helpCommands)) {
        if (isDuplicateCommand('help')) return;
        setHelpVisible(true);
        return;
      }
      setLastAction(`Commande inconnue: ${rawText}`);
    },
    [goHome, handleGoToSteps, openSettings, scrollDown, scrollUp],
  );

  useEffect(() => {
    onResultRef.current = (transcript: string) => {
      setRecognizedCommand(transcript);
      executeVoiceCommand(transcript);
    };
  }, [executeVoiceCommand]);

  useEffect(() => {
    return () => { stop(); };
  }, [stop]);

  useFocusEffect(useCallback(() => {
    AsyncStorage.multiGet([MODEL_KEY, LOCALE_KEY, VOICE_COMMANDS_KEY]).then((results) => {
      const savedModel = results[0][1];
      const savedLocale = results[1][1];
      const savedCommands = results[2][1];

      if (savedModel === 'android' || savedModel === 'vosk') {
        selectedModelRef.current = savedModel as SpeechModel;
        setSelectedModel(savedModel as SpeechModel);
      }
      if (savedLocale === 'fr-BE' || savedLocale === 'fr-FR' ||
          savedLocale === 'fr-CA' || savedLocale === 'fr-CH') {
        selectedLocaleRef.current = savedLocale as SpeechLocale;
        setSelectedLocale(savedLocale as SpeechLocale);
      }
      if (savedCommands) {
        commandStoreRef.current = JSON.parse(savedCommands);
      }
    }).catch(() => {});
  }, []));

  useEffect(() => {
    const loadStepFromStorage = async () => {
      if (!id) { setCurrentStepIndex(0); return; }
      try {
        const key = `${STEP_KEY_PREFIX}${id}`;
        const saved = await AsyncStorage.getItem(key);
        if (saved != null) {
          const parsed = Number(saved);
          if (!Number.isNaN(parsed)) { setCurrentStepIndex(parsed); return; }
        }
        setCurrentStepIndex(0);
      } catch {
        setCurrentStepIndex(0);
      }
    };
    loadStepFromStorage();
  }, [id]);

  if (!dish || !id) {
    return <RecipeNotFound />;
  }

  const totalSteps = dish.steps?.length ?? 0;
  const displayedStepNumber = totalSteps === 0 ? 0 : currentStepIndex + 1;

  return (
    <View
      style={[commonStyles.screenFull, commonStyles.recipeScreenBackground]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top']} style={commonStyles.recipeTopSafeArea} />

      <View style={commonStyles.recipeContainer}>
        <Header rightIcon="back-settings" />

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={commonStyles.recipeScrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={(event) => {
            currentScrollYRef.current = event.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          <Image
            source={dish.image}
            style={commonStyles.recipeHeroImage}
            resizeMode="cover"
          />

          <Text style={commonStyles.recipeTitle}>{dish.title}</Text>

          <View style={commonStyles.recipeSectionCard}>
            <Text style={commonStyles.recipeSectionTitle}>Ingrédients</Text>
            {dish.ingredients.map((ingredient, index) => (
              <Text key={index} style={commonStyles.recipeListItem}>
                • {ingredient}
              </Text>
            ))}
          </View>

          <View style={commonStyles.recipeSectionCard}>
            <Text style={commonStyles.recipeSectionTitle}>Ustensiles</Text>
            {dish.utensils.map((utensil, index) => (
              <Text key={index} style={commonStyles.recipeListItem}>
                • {utensil}
              </Text>
            ))}
          </View>

          <View style={commonStyles.recipeSectionCard}>
            <View style={commonStyles.recipeStepsHeader}>
              <Text style={commonStyles.recipeSectionTitle}>Étapes</Text>

              <Pressable
                style={commonStyles.recipePlayButton}
                onPress={handleGoToSteps}
              >
                <Ionicons name="play" size={18} color={colors.white} />
                <Text style={commonStyles.recipePlayButtonText}>
                  {totalSteps > 0 ? `Étape ${displayedStepNumber}` : 'Play'}
                </Text>
              </Pressable>
            </View>

            {dish.steps.map((step, index) => (
              <Text key={index} style={commonStyles.recipeListItem}>
                {index + 1}. {step}
              </Text>
            ))}
          </View>

          {selectedModel === 'android' && (
            <View style={commonStyles.voiceInfoRow}>
              <Text style={commonStyles.voiceInfoLabel}>
                Variante vocale : {selectedLocale}
              </Text>
            </View>
          )}

          <View style={commonStyles.voiceInfoSmallRow}>
            <Text style={commonStyles.voiceInfoLabel}>
              Statut micro : {getMicStatus(isListening, selectedModel, vosk.status)} | {selectedModel}
            </Text>
          </View>

          <View style={commonStyles.voiceInfoSmallRow}>
            <Text style={commonStyles.voiceInfoLabel}>
              Commandes : vers le bas, vers le haut, commencer les étapes, ouvre les paramètres, menu principal
            </Text>
          </View>

          <View style={commonStyles.helpButtonWrapper}>
            <Pressable
              onPress={() => setHelpVisible(true)}
              style={commonStyles.recipeHelpButton}
              hitSlop={10}
            >
              <Ionicons name="help-circle-outline" size={14} color={colors.mutedBrown} />
              <Text style={commonStyles.helpButtonText}>Aide</Text>
            </Pressable>
          </View>

          {recognizedCommand ? (
            <View style={commonStyles.recognizedWrapper}>
              <Text style={commonStyles.recognizedText}>
                Entendu : {recognizedCommand}
              </Text>
              <Text style={commonStyles.actionText}>
                Action : {lastAction || 'Aucune'}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </View>

      <HelpModal
        visible={helpVisible}
        onClose={() => setHelpVisible(false)}
        commands={['vers le bas', 'vers le haut', 'commencer les étapes', 'ouvre les paramètres', 'menu principal']}
      />
    </View>
  );
}
