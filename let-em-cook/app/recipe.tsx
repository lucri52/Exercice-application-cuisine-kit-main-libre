import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import {
  addSpeechRecognitionListener,
  ExpoSpeechRecognitionModule,
} from '@jamsch/expo-speech-recognition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const STEP_KEY_PREFIX = 'recipe_step_';
const LOCALE_KEY = 'speech_locale';
const SCROLL_AMOUNT = 260;
const COMMAND_COOLDOWN_MS = 900;

type SpeechLocale = 'fr-BE' | 'fr-FR' | 'fr-CA' | 'fr-CH';

export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [helpVisible, setHelpVisible] = useState(false);
  const [recognizedCommand, setRecognizedCommand] = useState('');
  const [lastAction, setLastAction] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');

  const scrollViewRef = useRef<ScrollView>(null);
  const currentScrollYRef = useRef(0);

  const screenFocusedRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const restartingRef = useRef(false);
  const permissionGrantedRef = useRef(false);
  const navigatingRef = useRef(false);
  const voiceSessionRef = useRef(0);

  const lastCommandRef = useRef('');
  const lastCommandAtRef = useRef(0);

  const executeVoiceCommandRef = useRef<(text: string) => void>(() => {});
  const restartVoiceNavigationRef = useRef<() => void>(() => {});

  const dish = dishes.find((item) => item.id === id);

  const normalizeText = (text: string) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const isDuplicateCommand = (command: string) => {
    const now = Date.now();
    const sameCommand = lastCommandRef.current === command;
    const tooSoon = now - lastCommandAtRef.current < COMMAND_COOLDOWN_MS;

    if (sameCommand && tooSoon) return true;

    lastCommandRef.current = command;
    lastCommandAtRef.current = now;
    return false;
  };

  const stopRecognitionNow = useCallback(() => {
    recognitionActiveRef.current = false;
    restartingRef.current = false;
    setIsListening(false);

    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {}

    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {}
  }, []);

  const stopEverything = useCallback(() => {
    Speech.stop();
    stopRecognitionNow();
  }, [stopRecognitionNow]);

  const openSettings = useCallback(() => {
    if (navigatingRef.current) return;

    navigatingRef.current = true;
    setLastAction('Ouverture des paramètres');
    stopEverything();

    router.push('/settings');

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  }, [stopEverything]);

  const goHome = useCallback(() => {
    if (navigatingRef.current) return;

    navigatingRef.current = true;
    setLastAction('Retour au menu principal');
    stopEverything();

    router.replace('/');

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  }, [stopEverything]);

  const handleGoToSteps = useCallback(() => {
    if (!dish || navigatingRef.current) return;

    navigatingRef.current = true;
    setLastAction('Ouverture des étapes');
    stopEverything();

    router.push({
      pathname: '/recipe-steps',
      params: {
        id: dish.id,
        startAtIntro: 'true',
      },
    });

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  }, [dish, stopEverything]);

  const scrollDown = useCallback(() => {
    currentScrollYRef.current += SCROLL_AMOUNT;
    scrollViewRef.current?.scrollTo({
      y: currentScrollYRef.current,
      animated: true,
    });
    setLastAction('Défilement vers le bas');
  }, []);

  const scrollUp = useCallback(() => {
    currentScrollYRef.current = Math.max(
      0,
      currentScrollYRef.current - SCROLL_AMOUNT
    );
    scrollViewRef.current?.scrollTo({
      y: currentScrollYRef.current,
      animated: true,
    });
    setLastAction('Défilement vers le haut');
  }, []);

  const executeVoiceCommand = useCallback(
    (rawText: string) => {
      const text = normalizeText(rawText);
      if (!text) return;

      const downCommands = [
        'vers le bas',
        'descendre',
        'descends',
        'defile vers le bas',
        'scroll vers le bas',
      ];

      const upCommands = [
        'vers le haut',
        'monter',
        'monte',
        'defile vers le haut',
        'scroll vers le haut',
      ];

      const startCommands = [
        'commencer les etapes',
        'commence les etapes',
        'demarrer les etapes',
        'demarre les etapes',
        'lancer les etapes',
        'lance les etapes',
        'ouvre les etapes',
        'ouvrir les etapes',
        'start',
      ];

      const settingsCommands = [
        'ouvre les parametres',
        'ouvrir les parametres',
        'ouvre parametres',
        'ouvrir parametres',
        'parametres',
        'reglages',
        'options',
      ];

      const backHomeCommands = [
        'menu principal',
        'retour menu principal',
        'retour accueil',
        'retour a l accueil',
        'aller a l accueil',
        'ouvre l accueil',
        'ouvrir l accueil',
        'back accueil',
      ];

      const exactMatch = (commands: string[]) =>
        commands.some((cmd) => normalizeText(cmd) === text);

      const containsMatch = (commands: string[]) =>
        commands.some((cmd) => text.includes(normalizeText(cmd)));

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

      if (exactMatch(startCommands)) {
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

      setLastAction(`Commande inconnue: ${rawText}`);
    },
    [goHome, handleGoToSteps, openSettings, scrollDown, scrollUp]
  );

  useEffect(() => {
    executeVoiceCommandRef.current = executeVoiceCommand;
  }, [executeVoiceCommand]);

  const ensurePermission = async () => {
    if (permissionGrantedRef.current) return true;

    const permission =
      await ExpoSpeechRecognitionModule.requestPermissionsAsync();

    permissionGrantedRef.current = permission.granted;
    return permission.granted;
  };

  const startVoiceNavigation = useCallback(
    async (sessionId?: number) => {
      try {
        if (!screenFocusedRef.current) return;
        if (recognitionActiveRef.current) return;
        if (navigatingRef.current) return;

        const granted = await ensurePermission();

        if (!granted) {
          Alert.alert(
            'Permission refusée',
            "L'accès au microphone est nécessaire pour utiliser la navigation vocale."
          );
          return;
        }

        if (!screenFocusedRef.current) return;
        if (sessionId != null && sessionId !== voiceSessionRef.current) return;

        const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);
        const localeToUse =
          savedLocale === 'fr-BE' ||
          savedLocale === 'fr-FR' ||
          savedLocale === 'fr-CA' ||
          savedLocale === 'fr-CH'
            ? savedLocale
            : 'fr-BE';

        setSelectedLocale(localeToUse);

        if (!screenFocusedRef.current) return;
        if (sessionId != null && sessionId !== voiceSessionRef.current) return;

        const defaultService =
          ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();

        const servicePackage =
          typeof defaultService === 'string'
            ? defaultService
            : defaultService?.packageName;

        recognitionActiveRef.current = true;

        ExpoSpeechRecognitionModule.start({
          lang: localeToUse,
          interimResults: false,
          maxAlternatives: 1,
          continuous: true,
          requiresOnDeviceRecognition: false,
          addsPunctuation: false,
          androidRecognitionServicePackage: servicePackage,
        });
      } catch {
        recognitionActiveRef.current = false;
      }
    },
    []
  );

  const restartVoiceNavigation = useCallback(() => {
    if (!screenFocusedRef.current) return;
    if (restartingRef.current) return;
    if (navigatingRef.current) return;

    restartingRef.current = true;
    recognitionActiveRef.current = false;

    const sessionId = voiceSessionRef.current;

    setTimeout(async () => {
      try {
        if (
          screenFocusedRef.current &&
          !navigatingRef.current &&
          sessionId === voiceSessionRef.current
        ) {
          await startVoiceNavigation(sessionId);
        }
      } finally {
        restartingRef.current = false;
      }
    }, 300);
  }, [startVoiceNavigation]);

  useEffect(() => {
    restartVoiceNavigationRef.current = restartVoiceNavigation;
  }, [restartVoiceNavigation]);

  useEffect(() => {
    return () => {
      stopEverything();
    };
  }, [stopEverything]);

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

  useFocusEffect(
    useCallback(() => {
      voiceSessionRef.current += 1;
      const sessionId = voiceSessionRef.current;

      screenFocusedRef.current = true;
      navigatingRef.current = false;

      const subStart = addSpeechRecognitionListener('start', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = true;
        setIsListening(true);
      });

      const subEnd = addSpeechRecognitionListener('end', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = false;
        setIsListening(false);

        if (!navigatingRef.current) {
          restartVoiceNavigationRef.current();
        }
      });

      const subError = addSpeechRecognitionListener('error', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = false;
        setIsListening(false);

        if (!navigatingRef.current) {
          restartVoiceNavigationRef.current();
        }
      });

      const subResult = addSpeechRecognitionListener('result', (event) => {
        if (!screenFocusedRef.current) return;
        if (navigatingRef.current) return;

        const transcript =
          event.results?.find((result) => result?.transcript?.trim())?.transcript?.trim() ??
          event.results?.[0]?.transcript?.trim() ??
          '';

        if (!transcript) return;

        setRecognizedCommand(transcript);
        executeVoiceCommandRef.current(transcript);
      });

      startVoiceNavigation(sessionId);

      return () => {
        subStart.remove();
        subEnd.remove();
        subError.remove();
        subResult.remove();

        screenFocusedRef.current = false;
        voiceSessionRef.current += 1;
        recognitionActiveRef.current = false;
        restartingRef.current = false;

        try {
          ExpoSpeechRecognitionModule.abort();
        } catch {}

        try {
          ExpoSpeechRecognitionModule.stop();
        } catch {}

        Speech.stop();
      };
    }, [startVoiceNavigation])
  );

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

          <View style={commonStyles.recipeVoiceInfoRow}>
            <Text style={commonStyles.recipeVoiceInfoText}>
              Variante vocale : {selectedLocale}
            </Text>
          </View>

          <View style={commonStyles.recipeVoiceInfoSmallRow}>
            <Text style={commonStyles.recipeVoiceInfoText}>
              Statut micro : {isListening ? 'écoute active' : 'relance...'}
            </Text>
          </View>

          <View style={commonStyles.recipeVoiceInfoSmallRow}>
            <Text style={commonStyles.recipeVoiceInfoText}>
              Commandes : vers le bas, vers le haut, commencer les étapes, ouvre les paramètres, menu principal
            </Text>
          </View>

          <View style={commonStyles.recipeHelpButtonWrapper}>
            <Pressable
              onPress={() => setHelpVisible(true)}
              style={commonStyles.recipeHelpButton}
              hitSlop={10}
            >
              <Ionicons
                name="help-circle-outline"
                size={14}
                color="#5C4033"
              />
              <Text style={commonStyles.recipeHelpButtonText}>Aide</Text>
            </Pressable>
          </View>

          {recognizedCommand ? (
            <View style={commonStyles.recipeRecognizedWrapper}>
              <Text style={commonStyles.recipeRecognizedText}>
                Entendu : {recognizedCommand}
              </Text>
              <Text style={commonStyles.recipeActionText}>
                Action : {lastAction || 'Aucune'}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </View>

      <Modal
        visible={helpVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setHelpVisible(false)}
      >
        <View style={commonStyles.recipeHelpModalOverlay}>
          <View style={commonStyles.recipeHelpModalCard}>
            <Text style={commonStyles.recipeHelpModalTitle}>
              Commandes disponibles
            </Text>

            <Text style={commonStyles.recipeHelpModalCommand}>
              • vers le bas
            </Text>
            <Text style={commonStyles.recipeHelpModalCommand}>
              • vers le haut
            </Text>
            <Text style={commonStyles.recipeHelpModalCommand}>
              • commencer les étapes
            </Text>
            <Text style={commonStyles.recipeHelpModalCommand}>
              • ouvre les paramètres
            </Text>
            <Text style={commonStyles.recipeHelpModalLastCommand}>
              • menu principal
            </Text>

            <Pressable
              onPress={() => setHelpVisible(false)}
              style={commonStyles.recipeHelpModalCloseButton}
            >
              <Text style={commonStyles.recipeHelpModalCloseText}>
                Fermer
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}