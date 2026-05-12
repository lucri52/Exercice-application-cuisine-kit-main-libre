import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import RecipeNotFound from '@/components/RecipeNotFound';
import StepCard from '@/components/StepCard';
import StepModal from '@/components/StepModal';
import VoiceStatus from '@/components/VoiceStatus';
import { LOCALE_KEY, STEP_KEY_PREFIX } from '@/constants/storage';
import { useCommandDebounce } from '@/hooks/useCommandDebounce';
import { useVoiceNavigation } from '@/hooks/useVoiceNavigation';
import { commonStyles } from '@/styles/common';
import { SpeechLocale } from '@/types/speech';
import { escapeRegExp, normalizeText } from '@/utils/text';
import {
  addSpeechRecognitionListener,
  ExpoSpeechRecognitionModule,
} from '@jamsch/expo-speech-recognition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  AppState,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const CARD_WIDTH = width - 64;
const CARD_SPACING = 16;
const SIDE_PADDING = (width - CARD_WIDTH) / 2;
const ITEM_FULL_SIZE = CARD_WIDTH + CARD_SPACING;
const FINISH_REDIRECT_DELAY = 7000;

type ModalType = 'ingredients' | 'utensils' | 'help' | null;

type RecipeCard = {
  type: 'intro' | 'step' | 'finish';
  text: string;
};


export default function RecipeStepsScreen() {
  const { id, startAtIntro } = useLocalSearchParams<{
    id?: string;
    startAtIntro?: string;
  }>();

  const flatListRef = useRef<FlatList>(null);
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appStateRef = useRef(AppState.currentState);
  const shouldResumeOnFocusRef = useRef(false);

  const {
    isListening,
    setIsListening,
    recognitionActiveRef,
    restartingRef,
    screenFocusedRef,
    navigatingRef,
    stopRecognitionNow,
    ensurePermission,
  } = useVoiceNavigation();

  const shouldIgnoreCommand = useCommandDebounce(400);

  const currentCardIndexRef = useRef(0);
  const executeVoiceCommandRef = useRef<(text: string) => void>(() => {});
  const restartVoiceNavigationRef = useRef<() => void>(() => {});

  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [recognizedCommand, setRecognizedCommand] = useState('');
  const [lastAction, setLastAction] = useState('');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');

  const modalTypeRef = useRef<ModalType>(null);

  useEffect(() => {
    modalTypeRef.current = modalType;
  }, [modalType]);

  const dish = dishes.find((item) => item.id === id);

  const cards: RecipeCard[] = useMemo(() => {
    if (!dish) return [];

    return [
      {
        type: 'intro',
        text:
          'Vous allez suivre la recette. Veuillez dire étape suivante ou étape précédente pour avancer.',
      },
      ...dish.steps.map((step) => ({
        type: 'step' as const,
        text: step,
      })),
      {
        type: 'finish',
        text: 'Vous avez fini la recette. Bon appétit !',
      },
    ];
  }, [dish]);


  const matchesExactCommand = (text: string, commands: string[]) =>
    commands.some((command) => normalizeText(text) === normalizeText(command));

  const matchesPhraseCommand = (text: string, commands: string[]) => {
    const normalized = normalizeText(text);

    return commands.some((command) => {
      const normalizedCommand = normalizeText(command);
      const regex = new RegExp(
        `(^|\\s)${escapeRegExp(normalizedCommand)}($|\\s)`
      );
      return regex.test(normalized);
    });
  };

  const setCurrentCardIndexSafe = useCallback(
    (index: number) => {
      const safeIndex = Math.max(0, Math.min(index, Math.max(cards.length - 1, 0)));
      currentCardIndexRef.current = safeIndex;
      setCurrentCardIndex(safeIndex);
    },
    [cards.length]
  );

  const clearRedirectTimeout = useCallback(() => {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }
  }, []);

  const stopEverything = useCallback(() => {
    clearRedirectTimeout();
    Speech.stop();
    stopRecognitionNow();
  }, [clearRedirectTimeout, stopRecognitionNow]);

  const speakText = useCallback(
    (text: string, onDone?: () => void) => {
      Speech.stop();
      Speech.speak(text, {
        language: selectedLocale,
        pitch: 1,
        rate: 0.95,
        onDone,
        onStopped: onDone,
      });
    },
    [selectedLocale]
  );

  const scrollToCard = useCallback(
    (index: number) => {
      const safeIndex = Math.max(0, Math.min(index, cards.length - 1));
      setCurrentCardIndexSafe(safeIndex);

      requestAnimationFrame(() => {
        flatListRef.current?.scrollToIndex({
          index: safeIndex,
          animated: true,
          viewPosition: 0.5,
        });
      });
    },
    [cards.length, setCurrentCardIndexSafe]
  );

  const goToNextCard = useCallback(() => {
    const nextIndex = currentCardIndexRef.current + 1;

    if (nextIndex >= cards.length) {
      setLastAction('Déjà sur la dernière étape');
      return;
    }

    setLastAction('Étape suivante');
    scrollToCard(nextIndex);
  }, [cards.length, scrollToCard]);

  const goToPreviousCard = useCallback(() => {
    const previousIndex = currentCardIndexRef.current - 1;

    if (previousIndex < 0) {
      setLastAction('Déjà sur la première carte');
      return;
    }

    setLastAction('Étape précédente');
    scrollToCard(previousIndex);
  }, [scrollToCard]);

  const goToFinish = useCallback(() => {
    if (!cards.length) return;
    setLastAction('Fin de recette');
    scrollToCard(cards.length - 1);
  }, [cards.length, scrollToCard]);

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

  const goBackToRecipe = useCallback(() => {
    if (!dish || navigatingRef.current) return;

    navigatingRef.current = true;
    setLastAction('Retour à la recette');
    stopEverything();

    router.replace({
      pathname: '/recipe',
      params: { id: dish.id },
    });

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  }, [dish, stopEverything]);

  const resumeCurrentCardSpeech = useCallback(() => {
    if (modalTypeRef.current !== null) return;
    if (!cards.length) return;

    const currentCard = cards[currentCardIndexRef.current];
    if (!currentCard) return;

    clearRedirectTimeout();
    speakText(currentCard.text);

    if (currentCard.type === 'finish') {
      redirectTimeoutRef.current = setTimeout(() => {
        Speech.stop();
        router.replace('/');
      }, FINISH_REDIRECT_DELAY);
    }
  }, [cards, clearRedirectTimeout, speakText]);

  const startVoiceNavigation = useCallback(async () => {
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

      const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);
      const localeToUse: SpeechLocale =
        savedLocale === 'fr-BE' ||
        savedLocale === 'fr-FR' ||
        savedLocale === 'fr-CA' ||
        savedLocale === 'fr-CH'
          ? savedLocale
          : 'fr-BE';

      setSelectedLocale(localeToUse);

      if (!screenFocusedRef.current) return;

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
      setIsListening(false);
    }
  }, [ensurePermission]);

  const restartVoiceNavigation = useCallback(() => {
    if (!screenFocusedRef.current) return;
    if (restartingRef.current) return;
    if (navigatingRef.current) return;

    restartingRef.current = true;
    recognitionActiveRef.current = false;

    setTimeout(async () => {
      try {
        if (screenFocusedRef.current && !navigatingRef.current) {
          await startVoiceNavigation();
        }
      } finally {
        restartingRef.current = false;
      }
    }, 300);
  }, [startVoiceNavigation]);

  const closeModalAndResumeStep = useCallback(() => {
    setModalType(null);
    setLastAction('Fermeture de la fenêtre');

    setTimeout(() => {
      resumeCurrentCardSpeech();
    }, 180);
  }, [resumeCurrentCardSpeech]);

  const speakModalContent = useCallback(() => {
    if (!dish) return;

    if (modalType === 'help') {
      speakText(
        "Commandes disponibles. Étape suivante. Étape précédente. Terminer. Ingrédients. Ustensiles. Retour à la recette. Ouvre les paramètres. Menu principal. Répéter. Fermer les ingrédients. Fermer les ustensiles. Fermer l'aide. Fermer la fenêtre."
      );
      return;
    }

    const list =
      modalType === 'ingredients'
        ? dish.ingredients
        : modalType === 'utensils'
        ? dish.utensils
        : [];

    if (!list.length) return;

    const prefix =
      modalType === 'ingredients'
        ? 'Voici les ingrédients.'
        : 'Voici les ustensiles.';

    speakText(`${prefix} ${list.join('. ')}.`);
  }, [dish, modalType, speakText]);

  const openIngredientsModal = useCallback(() => {
    clearRedirectTimeout();
    Speech.stop();
    setModalType('ingredients');
    setLastAction('Ouverture des ingrédients');

    setTimeout(() => {
      if (modalTypeRef.current === 'ingredients' && dish) {
        speakText(`Voici les ingrédients. ${dish.ingredients.join('. ')}.`);
      }
    }, 250);
  }, [clearRedirectTimeout, dish, speakText]);

  const openUtensilsModal = useCallback(() => {
    clearRedirectTimeout();
    Speech.stop();
    setModalType('utensils');
    setLastAction('Ouverture des ustensiles');

    setTimeout(() => {
      if (modalTypeRef.current === 'utensils' && dish) {
        speakText(`Voici les ustensiles. ${dish.utensils.join('. ')}.`);
      }
    }, 250);
  }, [clearRedirectTimeout, dish, speakText]);

  const openHelpModal = useCallback(() => {
    clearRedirectTimeout();
    Speech.stop();
    setModalType('help');
    setLastAction("Ouverture de l'aide");

    setTimeout(() => {
      if (modalTypeRef.current === 'help') {
        speakText(
          "Commandes disponibles. Étape suivante. Étape précédente. Terminer. Ingrédients. Ustensiles. Répéter. Retour à la recette. Ouvre les paramètres. Menu principal. Pour fermer cette fenêtre, dites fermer l'aide ou fermer la fenêtre."
        );
      }
    }, 250);
  }, [clearRedirectTimeout, speakText]);

  const executeVoiceCommand = useCallback(
    (rawText: string) => {
      const text = normalizeText(rawText);
      if (!text) return;

      const ingredientCommands = [
        'ingredient',
        'ingredients',
        'ouvre les ingredient',
        'ouvre les ingredients',
        'ouvrir les ingredient',
        'ouvrir les ingredients',
        'montre les ingredient',
        'montre les ingredients',
        'affiche les ingredient',
        'affiche les ingredients',
        'liste des ingredient',
        'liste des ingredients',
      ];

      const utensilCommands = [
        'ustensile',
        'ustensiles',
        'ouvre les ustensile',
        'ouvre les ustensiles',
        'ouvrir les ustensile',
        'ouvrir les ustensiles',
        'montre les ustensile',
        'montre les ustensiles',
        'affiche les ustensile',
        'affiche les ustensiles',
      ];

      const helpCommands = [
        'aide',
        'ouvre aide',
        'ouvrir aide',
        'commandes',
        'aide vocale',
      ];

      const repeatCommands = [
        'repeter',
        'répéter',
        'repete',
        'répète',
        'repete etape',
        'répète etape',
        'repeter etape',
        'répéter étape',
        'repeter l etape',
        'répéter l étape',
        'relis',
        'relire',
        'relecture',
      ];

      const repeatIngredientsCommands = [
        'repete les ingredients',
        'répète les ingrédients',
        'relis les ingredients',
        'relis les ingrédients',
        'redis les ingredients',
        'redis les ingrédients',
      ];

      const repeatUtensilsCommands = [
        'repete les ustensiles',
        'répète les ustensiles',
        'relis les ustensiles',
        'redis les ustensiles',
      ];

      const closeIngredientsCommands = [
        'fermer les ingredients',
        'ferme les ingredients',
        'fermer ingredients',
        'ferme ingredients',
        'fermer la liste des ingredients',
        'fermer la fenetre des ingredients',
      ];

      const closeUtensilsCommands = [
        'fermer les ustensiles',
        'ferme les ustensiles',
        'fermer ustensiles',
        'ferme ustensiles',
        'fermer la liste des ustensiles',
        'fermer la fenetre des ustensiles',
      ];

      const closeHelpCommands = [
        'fermer aide',
        'ferme aide',
        'fermer l aide',
        'ferme l aide',
        'fermer les commandes',
        'fermer la fenetre d aide',
      ];

      const closeModalGenericCommands = [
        'fermer la fenetre',
        'ferme la fenetre',
        'fermer',
        'ferme',
      ];

      const previousCommands = [
        'etape precedente',
        'recette precedente',
        'slide precedente',
        'precedente',
        'precedent',
      ];

      const nextCommands = [
        'etape suivante',
        'recette suivante',
        'slide suivante',
        'suivante',
        'suivant',
      ];

      const finishCommands = [
        'terminer',
        'termine',
        'fin de recette',
        'aller a la fin',
        'va a la fin',
        'recette terminee',
        'finir la recette',
        'finir',
      ];

      const settingsCommands = [
        'ouvre les parametres',
        'ouvrir les parametres',
        'ouvre parametres',
        'ouvrir parametres',
        'parametres',
        'reglages',
        'options',
        'settings',
      ];

      const backCommands = [
        'retour a la recette',
        'retour recette',
        'revenir a la recette',
        'quitter les etapes',
        'sortir des etapes',
      ];

      const homeCommands = [
        'menu principal',
        'retour a l accueil',
        'retour accueil',
        'aller a l accueil',
        'ouvre l accueil',
        'ouvrir l accueil',
      ];

      const currentIndex = currentCardIndexRef.current;

      const containsOneOf = (commands: string[]) =>
        commands.some((command) => text.includes(normalizeText(command)));

      if (
        matchesExactCommand(text, repeatIngredientsCommands) ||
        matchesPhraseCommand(text, repeatIngredientsCommands)
      ) {
        if (modalTypeRef.current === 'ingredients') {
          if (shouldIgnoreCommand(`repeat-ingredients-${currentIndex}`)) return;
          setLastAction('Répétition des ingrédients');
          speakModalContent();
        }
        return;
      }

      if (
        matchesExactCommand(text, repeatUtensilsCommands) ||
        matchesPhraseCommand(text, repeatUtensilsCommands)
      ) {
        if (modalTypeRef.current === 'utensils') {
          if (shouldIgnoreCommand(`repeat-utensils-${currentIndex}`)) return;
          setLastAction('Répétition des ustensiles');
          speakModalContent();
        }
        return;
      }

      if (containsOneOf(closeIngredientsCommands)) {
        if (modalTypeRef.current === 'ingredients') {
          if (shouldIgnoreCommand(`close-ingredients-${currentIndex}`)) return;
          setLastAction('Fermeture des ingrédients');
          closeModalAndResumeStep();
        }
        return;
      }

      if (containsOneOf(closeUtensilsCommands)) {
        if (modalTypeRef.current === 'utensils') {
          if (shouldIgnoreCommand(`close-utensils-${currentIndex}`)) return;
          setLastAction('Fermeture des ustensiles');
          closeModalAndResumeStep();
        }
        return;
      }

      if (containsOneOf(closeHelpCommands)) {
        if (modalTypeRef.current === 'help') {
          if (shouldIgnoreCommand(`close-help-${currentIndex}`)) return;
          setLastAction("Fermeture de l'aide");
          closeModalAndResumeStep();
        }
        return;
      }

      if (containsOneOf(closeModalGenericCommands)) {
        if (modalTypeRef.current !== null) {
          if (shouldIgnoreCommand(`close-modal-${currentIndex}`)) return;
          closeModalAndResumeStep();
        }
        return;
      }

      if (modalTypeRef.current !== null) {
        setLastAction(`Commande ignorée pendant la fenêtre : ${rawText}`);
        return;
      }

      if (
        matchesExactCommand(text, repeatCommands) ||
        matchesPhraseCommand(text, repeatCommands)
      ) {
        if (shouldIgnoreCommand(`repeat-${currentIndex}`)) return;
        setLastAction('Répéter l’étape actuelle');
        resumeCurrentCardSpeech();
        return;
      }

      if (containsOneOf(ingredientCommands)) {
        if (shouldIgnoreCommand(`ingredients-${currentIndex}`)) return;
        openIngredientsModal();
        return;
      }

      if (containsOneOf(utensilCommands)) {
        if (shouldIgnoreCommand(`utensils-${currentIndex}`)) return;
        openUtensilsModal();
        return;
      }

      if (containsOneOf(helpCommands)) {
        if (shouldIgnoreCommand(`help-${currentIndex}`)) return;
        openHelpModal();
        return;
      }

      if (
        matchesExactCommand(text, previousCommands) ||
        matchesPhraseCommand(text, previousCommands)
      ) {
        if (shouldIgnoreCommand(`previous-${currentIndex}`)) return;
        goToPreviousCard();
        return;
      }

      if (
        matchesExactCommand(text, nextCommands) ||
        matchesPhraseCommand(text, nextCommands)
      ) {
        if (shouldIgnoreCommand(`next-${currentIndex}`)) return;
        goToNextCard();
        return;
      }

      if (
        matchesExactCommand(text, finishCommands) ||
        matchesPhraseCommand(text, finishCommands)
      ) {
        if (shouldIgnoreCommand(`finish-${currentIndex}`)) return;
        goToFinish();
        return;
      }

      if (matchesExactCommand(text, settingsCommands)) {
        if (shouldIgnoreCommand(`settings-${currentIndex}`)) return;
        openSettings();
        return;
      }

      if (matchesExactCommand(text, backCommands)) {
        if (shouldIgnoreCommand(`back-${currentIndex}`)) return;
        goBackToRecipe();
        return;
      }

      if (matchesExactCommand(text, homeCommands)) {
        if (shouldIgnoreCommand(`home-${currentIndex}`)) return;
        goHome();
        return;
      }

      setLastAction(`Commande inconnue : ${rawText}`);
    },
    [
      goBackToRecipe,
      goHome,
      openSettings,
      openIngredientsModal,
      openUtensilsModal,
      openHelpModal,
      goToPreviousCard,
      goToNextCard,
      goToFinish,
      shouldIgnoreCommand,
      resumeCurrentCardSpeech,
      closeModalAndResumeStep,
      speakModalContent,
    ]
  );

  useEffect(() => {
    executeVoiceCommandRef.current = executeVoiceCommand;
  }, [executeVoiceCommand]);

  useEffect(() => {
    restartVoiceNavigationRef.current = restartVoiceNavigation;
  }, [restartVoiceNavigation]);

  useEffect(() => {
    return () => {
      stopEverything();
    };
  }, [stopEverything]);

  useFocusEffect(
    useCallback(() => {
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

      const subResult = addSpeechRecognitionListener('result', (event: any) => {
        if (!screenFocusedRef.current) return;
        if (navigatingRef.current) return;

        const transcript =
          event.results?.find((r: any) => r?.transcript?.trim())?.transcript?.trim() ??
          event.results?.[0]?.transcript?.trim() ??
          '';

        if (!transcript) return;

        setRecognizedCommand(transcript);
        executeVoiceCommandRef.current(transcript);
      });

      startVoiceNavigation();

      if (shouldResumeOnFocusRef.current) {
        shouldResumeOnFocusRef.current = false;

        setTimeout(() => {
          resumeCurrentCardSpeech();
        }, 200);
      }

      return () => {
        subStart.remove();
        subEnd.remove();
        subError.remove();
        subResult.remove();

        screenFocusedRef.current = false;
        recognitionActiveRef.current = false;
        restartingRef.current = false;

        try {
          ExpoSpeechRecognitionModule.abort();
        } catch {}

        try {
          ExpoSpeechRecognitionModule.stop();
        } catch {}

        setIsListening(false);
        Speech.stop();
        clearRedirectTimeout();
      };
    }, [resumeCurrentCardSpeech, startVoiceNavigation, clearRedirectTimeout])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const previousState = appStateRef.current;

      if (nextState === 'background' || nextState === 'inactive') {
        shouldResumeOnFocusRef.current = true;
        stopEverything();
      }

      if (
        (previousState === 'background' || previousState === 'inactive') &&
        nextState === 'active'
      ) {
        shouldResumeOnFocusRef.current = true;
      }

      appStateRef.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, [stopEverything]);

  useEffect(() => {
    const initScreen = async () => {
      if (!id || !dish) {
        setCurrentCardIndexSafe(0);
        return;
      }

      if (startAtIntro === 'true') {
        try {
          await AsyncStorage.removeItem(`${STEP_KEY_PREFIX}${id}`);
        } catch (e) {
          console.warn('Erreur reset progression recette :', e);
        }

        setCurrentCardIndexSafe(0);

        requestAnimationFrame(() => {
          flatListRef.current?.scrollToIndex({
            index: 0,
            animated: false,
            viewPosition: 0.5,
          });
        });

        shouldResumeOnFocusRef.current = false;
        return;
      }

      try {
        const saved = await AsyncStorage.getItem(`${STEP_KEY_PREFIX}${id}`);

        if (saved != null) {
          const parsed = Number(saved);

          if (!Number.isNaN(parsed)) {
            const restoredIndex = Math.max(
              0,
              Math.min(parsed + 1, cards.length - 1)
            );

            setCurrentCardIndexSafe(restoredIndex);

            requestAnimationFrame(() => {
              flatListRef.current?.scrollToIndex({
                index: restoredIndex,
                animated: false,
                viewPosition: 0.5,
              });
            });

            shouldResumeOnFocusRef.current = false;
            return;
          }
        }

        setCurrentCardIndexSafe(0);
        shouldResumeOnFocusRef.current = false;
      } catch (e) {
        console.warn('Erreur chargement progression recette :', e);
        setCurrentCardIndexSafe(0);
        shouldResumeOnFocusRef.current = false;
      }
    };

    initScreen();
  }, [id, dish, startAtIntro, cards.length, setCurrentCardIndexSafe]);

  useEffect(() => {
    currentCardIndexRef.current = currentCardIndex;
  }, [currentCardIndex]);

  useEffect(() => {
    if (!dish || cards.length === 0) return;
    if (modalType !== null) return;

    clearRedirectTimeout();

    const currentCard = cards[currentCardIndex];
    if (!currentCard) return;

    speakText(currentCard.text);

    if (id) {
      if (currentCard.type === 'step') {
        AsyncStorage.setItem(
          `${STEP_KEY_PREFIX}${id}`,
          String(currentCardIndex - 1)
        ).catch((e) =>
          console.warn('Erreur sauvegarde progression recette :', e)
        );
      } else {
        AsyncStorage.removeItem(`${STEP_KEY_PREFIX}${id}`).catch((e) =>
          console.warn('Erreur suppression progression recette :', e)
        );
      }
    }

    if (currentCard.type === 'finish') {
      redirectTimeoutRef.current = setTimeout(() => {
        Speech.stop();
        router.replace('/');
      }, FINISH_REDIRECT_DELAY);
    }
  }, [
    currentCardIndex,
    cards,
    dish,
    id,
    modalType,
    clearRedirectTimeout,
    speakText,
  ]);

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / ITEM_FULL_SIZE);
    setCurrentCardIndexSafe(index);
  };

  const totalCards = cards.length;

  if (!dish) {
    return <RecipeNotFound />;
  }

  const modalTitle =
    modalType === 'ingredients'
      ? 'Ingrédients'
      : modalType === 'utensils'
      ? 'Ustensiles'
      : modalType === 'help'
      ? 'Commandes disponibles'
      : '';

  const modalList =
    modalType === 'ingredients'
      ? dish.ingredients
      : modalType === 'utensils'
      ? dish.utensils
      : [];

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

        <View style={commonStyles.homeTitleSection}>
          <Text style={commonStyles.recipeTitle}>{dish.title}</Text>
        </View>

        <View style={commonStyles.homeMainSection}>
          <FlatList
            ref={flatListRef}
            data={cards}
            keyExtractor={(_, index) => `${dish.id}-${index}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToAlignment="center"
            snapToInterval={ITEM_FULL_SIZE}
            decelerationRate="fast"
            bounces={false}
            disableIntervalMomentum
            contentContainerStyle={{ paddingHorizontal: SIDE_PADDING }}
            getItemLayout={(_, index) => ({
              length: ITEM_FULL_SIZE,
              offset: ITEM_FULL_SIZE * index,
              index,
            })}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                flatListRef.current?.scrollToIndex({
                  index: info.index,
                  animated: true,
                  viewPosition: 0.5,
                });
              }, 100);
            }}
            renderItem={({ item, index }) => (
              <StepCard
                type={item.type}
                text={item.text}
                stepNumber={index}
                dishImage={dish.image}
                cardWidth={CARD_WIDTH}
                cardSpacing={CARD_SPACING}
              />
            )}
          />

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              marginTop: 18,
            }}
          >
            {cards.map((_, index) => {
              const isActive = index === currentCardIndex;

              return (
                <View
                  key={index}
                  style={{
                    width: isActive ? 18 : 8,
                    height: 8,
                    borderRadius: 999,
                    marginHorizontal: 4,
                    backgroundColor: isActive ? '#F6EEE3' : '#CBBEAF',
                  }}
                />
              );
            })}
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 12,
              marginTop: 24,
              flexWrap: 'wrap',
            }}
          >
            <Pressable
              onPress={openUtensilsModal}
              style={{
                backgroundColor: '#F6EEE3',
                paddingVertical: 12,
                paddingHorizontal: 18,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: '#3D2B1F',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Ustensiles
              </Text>
            </Pressable>

            <Pressable
              onPress={openIngredientsModal}
              style={{
                backgroundColor: '#F6EEE3',
                paddingVertical: 12,
                paddingHorizontal: 18,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: '#3D2B1F',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Ingrédients
              </Text>
            </Pressable>

            <Pressable
              onPress={openHelpModal}
              style={{
                backgroundColor: '#F6EEE3',
                paddingVertical: 12,
                paddingHorizontal: 18,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: '#3D2B1F',
                  fontSize: 16,
                  fontWeight: '600',
                }}
              >
                Aide
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              marginTop: 16,
              color: '#F6EEE3',
              fontSize: 14,
              textAlign: 'center',
            }}
          >
            {currentCardIndex + 1} / {totalCards}
          </Text>

          <VoiceStatus
            locale={selectedLocale}
            isListening={isListening}
            recognized={recognizedCommand}
            action={lastAction}
          />
        </View>

        <StepModal
          visible={modalType !== null}
          title={modalTitle}
          list={modalList}
          isHelp={modalType === 'help'}
          onClose={closeModalAndResumeStep}
          onPlay={speakModalContent}
        />
      </View>
    </View>
  );
}