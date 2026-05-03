import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import {
  ExpoSpeechRecognitionModule,
  addSpeechRecognitionListener,
} from '@jamsch/expo-speech-recognition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const CARD_WIDTH = 240;
const SPACING = 16;
const SIDE_PADDING = (width - CARD_WIDTH) / 2;
const ITEM_FULL_SIZE = CARD_WIDTH + SPACING;
const LOCALE_KEY = 'speech_locale';

type SpeechLocale = 'fr-BE' | 'fr-FR' | 'fr-CA' | 'fr-CH';

export default function HomeScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [recognizedCommand, setRecognizedCommand] = useState('');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [lastAction, setLastAction] = useState('');
  const [helpVisible, setHelpVisible] = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const hasMountedRef = useRef(false);

  const currentIndexRef = useRef(0);
  const selectedLocaleRef = useRef<SpeechLocale>('fr-BE');
  const screenFocusedRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const restartingRef = useRef(false);
  const permissionGrantedRef = useRef(false);
  const navigatingRef = useRef(false);

  const lastCommandRef = useRef('');
  const lastCommandAtRef = useRef(0);

  const executeVoiceCommandRef = useRef<(text: string) => void>(() => {});
  const restartVoiceNavigationRef = useRef<() => void>(() => {});

  const setCurrentIndexSafely = (index: number) => {
    const safeIndex = Math.max(0, Math.min(index, dishes.length - 1));
    currentIndexRef.current = safeIndex;
    setCurrentIndex(safeIndex);
  };

  const setSelectedLocaleSafely = (locale: SpeechLocale) => {
    selectedLocaleRef.current = locale;
    setSelectedLocale(locale);
  };

  const getCurrentDish = () => dishes[currentIndexRef.current];
  const displayedDish = getCurrentDish();

  const normalizeText = (text: string) =>
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const includesAny = (text: string, values: string[]) =>
    values.some((value) => text.includes(value));

  const isDuplicateCommand = (command: string) => {
    const now = Date.now();
    const sameCommand = lastCommandRef.current === command;
    const tooSoon = now - lastCommandAtRef.current < 900;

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

  const scrollToRecipe = (index: number) => {
    const safeIndex = Math.max(0, Math.min(index, dishes.length - 1));

    setCurrentIndexSafely(safeIndex);

    requestAnimationFrame(() => {
      flatListRef.current?.scrollToIndex({
        index: safeIndex,
        animated: true,
        viewPosition: 0.5,
      });
    });
  };

  const goToNextRecipe = () => {
    const nextIndex = currentIndexRef.current + 1;

    if (nextIndex >= dishes.length) {
      setLastAction('Déjà sur la dernière recette');
      return;
    }

    setLastAction('Recette suivante');
    scrollToRecipe(nextIndex);
  };

  const goToPreviousRecipe = () => {
    const previousIndex = currentIndexRef.current - 1;

    if (previousIndex < 0) {
      setLastAction('Déjà sur la première recette');
      return;
    }

    setLastAction('Recette précédente');
    scrollToRecipe(previousIndex);
  };

  const openCurrentRecipe = () => {
    const dish = getCurrentDish();
    if (!dish || navigatingRef.current) return;

    setLastAction(`Ouverture : ${dish.title}`);
    navigatingRef.current = true;

    Speech.stop();
    stopRecognitionNow();

    router.push({
      pathname: '/recipe',
      params: { id: dish.id },
    });

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  };

  const openSettings = () => {
    if (navigatingRef.current) return;

    setLastAction('Ouverture des paramètres');
    navigatingRef.current = true;

    Speech.stop();
    stopRecognitionNow();

    router.push('/settings');

    setTimeout(() => {
      navigatingRef.current = false;
    }, 1000);
  };

  const executeVoiceCommand = useCallback(
    (rawText: string) => {
      const text = normalizeText(rawText);
      if (!text) return;

      const nextCommands = [
        'recette suivante',
        'plat suivant',
        'suivante',
        'suivant',
        'apres',
        'next',
      ];

      const previousCommands = [
        'recette precedente',
        'plat precedent',
        'precedente',
        'precedent',
        'recette d avant',
        'avant',
        'retour',
        'previous',
      ];

      const selectCommands = [
        'ouvre cette recette',
        'ouvrir cette recette',
        'choisis cette recette',
        'choisi cette recette',
        'ouvre la recette',
        'ouvrir la recette',
        'ouvre',
        'ouvrir',
        'choisis',
        'choisi',
        'selectionne',
        'selectionner',
        'cette recette',
        "celle-la",
      ];

      const settingsCommands = [
        'ouvre les parametres',
        'ouvrir les parametres',
        'ouvre parametres',
        'ouvrir parametres',
        'parametre',
        'parametres',
        'reglage',
        'reglages',
        'settings',
        'option',
      ];

      if (includesAny(text, nextCommands)) {
        if (isDuplicateCommand('next')) return;
        goToNextRecipe();
        return;
      }

      if (includesAny(text, previousCommands)) {
        if (isDuplicateCommand('previous')) return;
        goToPreviousRecipe();
        return;
      }

      if (includesAny(text, selectCommands)) {
        if (isDuplicateCommand('select')) return;
        openCurrentRecipe();
        return;
      }

      if (includesAny(text, settingsCommands)) {
        if (isDuplicateCommand('settings')) return;
        openSettings();
        return;
      }

      setLastAction('Commande inconnue');
    },
    []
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

      const defaultService =
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();

      const servicePackage =
        typeof defaultService === 'string'
          ? defaultService
          : defaultService?.packageName;

      setRecognizedCommand('');
      recognitionActiveRef.current = true;

      ExpoSpeechRecognitionModule.start({
        lang: selectedLocaleRef.current,
        interimResults: true,
        maxAlternatives: 1,
        continuous: true,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        androidRecognitionServicePackage: servicePackage,
      });
    } catch {
      recognitionActiveRef.current = false;
    }
  }, []);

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
    }, 250);
  }, [startVoiceNavigation]);

  useEffect(() => {
    restartVoiceNavigationRef.current = restartVoiceNavigation;
  }, [restartVoiceNavigation]);

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / ITEM_FULL_SIZE);
    setCurrentIndexSafely(index);
  };

  useEffect(() => {
    const loadSelectedLocale = async () => {
      try {
        const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);

        if (
          savedLocale === 'fr-BE' ||
          savedLocale === 'fr-FR' ||
          savedLocale === 'fr-CA' ||
          savedLocale === 'fr-CH'
        ) {
          setSelectedLocaleSafely(savedLocale);
        } else {
          setSelectedLocaleSafely('fr-BE');
        }
      } catch (e) {
        console.warn('Erreur chargement locale :', e);
        setSelectedLocaleSafely('fr-BE');
      }
    };

    loadSelectedLocale();
  }, []);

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

        if (screenFocusedRef.current && !navigatingRef.current) {
          restartVoiceNavigationRef.current();
        }
      });

      const subError = addSpeechRecognitionListener('error', () => {
        if (!screenFocusedRef.current) return;
        recognitionActiveRef.current = false;
        setIsListening(false);

        if (!screenFocusedRef.current || navigatingRef.current) return;
        restartVoiceNavigationRef.current();
      });

      const subResult = addSpeechRecognitionListener('result', (event) => {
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

        Speech.stop();
        stopRecognitionNow();
      };
    }, [startVoiceNavigation, stopRecognitionNow])
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const dish = getCurrentDish();
    if (!dish) return;

    Speech.stop();
    Speech.speak(dish.title, {
      language: selectedLocaleRef.current,
      pitch: 1,
      rate: 0.95,
    });
  }, [currentIndex, selectedLocale]);

  useEffect(() => {
    return () => {
      Speech.stop();
      stopRecognitionNow();
    };
  }, [stopRecognitionNow]);

  return (
    <View style={[commonStyles.screenFull, commonStyles.homeScreenBackground]}>
      <SafeAreaView edges={['top']} style={commonStyles.homeTopSafeArea} />

      <View style={commonStyles.homeContainerBackground}>
        <Header rightIcon="settings" />

        <View style={commonStyles.homeTitleSection}>
          <Text style={commonStyles.homeTitle}>Let Em Cook</Text>
        </View>

        <View style={commonStyles.homeMainSection}>
          <FlatList
            ref={flatListRef}
            data={dishes}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToAlignment="center"
            snapToInterval={ITEM_FULL_SIZE}
            decelerationRate="fast"
            bounces={false}
            disableIntervalMomentum
            contentContainerStyle={{
              paddingHorizontal: SIDE_PADDING,
            }}
            ItemSeparatorComponent={() => <View style={{ width: SPACING }} />}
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
            renderItem={({ item }) => (
              <View style={commonStyles.carouselCardWrapper}>
                <Image
                  source={item.image}
                  style={commonStyles.carouselImage}
                  resizeMode="cover"
                />
              </View>
            )}
          />

          <View style={commonStyles.paginationContainer}>
            {dishes.map((_, index) => (
              <View
                key={index}
                style={[
                  commonStyles.paginationDot,
                  index === currentIndex && commonStyles.paginationDotActive,
                ]}
              />
            ))}
          </View>

          <Pressable
            style={commonStyles.homeLabelBox}
            onPress={() => {
              const dish = getCurrentDish();
              if (!dish) return;

              Speech.stop();
              stopRecognitionNow();

              router.push({
                pathname: '/recipe',
                params: { id: dish.id },
              });
            }}
          >
            <Text style={commonStyles.homeLabelText}>
              {displayedDish?.title}
            </Text>
          </Pressable>

          <View style={commonStyles.homeInfoTextRow}>
            <Text style={commonStyles.homeInfoText}>
              Variante vocale : {selectedLocale}
            </Text>
          </View>

          <View style={commonStyles.homeInfoTextSmallRow}>
            <Text style={commonStyles.homeInfoText}>
              Statut micro : {isListening ? 'écoute active' : 'relance...'}
            </Text>
          </View>

          <View style={commonStyles.homeHelpButtonWrapper}>
            <Pressable
              onPress={() => setHelpVisible(true)}
              style={commonStyles.homeHelpButton}
            >
              <Text style={commonStyles.homeHelpButtonText}>Aide</Text>
            </Pressable>
          </View>

          {recognizedCommand ? (
            <View style={commonStyles.homeRecognizedWrapper}>
              <Text style={commonStyles.homeRecognizedText}>
                Entendu : {recognizedCommand}
              </Text>
              <Text style={commonStyles.homeActionText}>
                Action : {lastAction || 'Aucune'}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <Modal
        visible={helpVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setHelpVisible(false)}
      >
        <View style={commonStyles.homeHelpModalOverlay}>
          <View style={commonStyles.homeHelpModalCard}>
            <Text style={commonStyles.homeHelpModalTitle}>
              Commandes disponibles
            </Text>

            <Text style={commonStyles.homeHelpModalCommand}>
              • recette suivante
            </Text>
            <Text style={commonStyles.homeHelpModalCommand}>
              • recette précédente
            </Text>
            <Text style={commonStyles.homeHelpModalCommand}>
              • ouvre cette recette
            </Text>
            <Text style={commonStyles.homeHelpModalLastCommand}>
              • paramètres
            </Text>

            <Pressable
              onPress={() => setHelpVisible(false)}
              style={commonStyles.homeHelpModalCloseButton}
            >
              <Text style={commonStyles.homeHelpModalCloseText}>
                Fermer
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}