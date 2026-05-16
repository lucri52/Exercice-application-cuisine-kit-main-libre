import voiceCommands from '@/assets/data/commands.json';
import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import HelpModal from '@/components/HelpModal';
import { commonStyles } from '@/styles/common';
import { LOCALE_KEY, MODEL_KEY, VOICE_COMMANDS_KEY } from '@/constants/storage';
import { useCommandDebounce } from '@/hooks/useCommandDebounce';
import { useVoiceSession } from '@/hooks/useVoiceSession';
import { getCachedPreferredModel, useVoskModel } from '@/hooks/useVoskModel';
import { SpeechLocale, SpeechModel } from '@/types/speech';
import { normalizeText } from '@/utils/text';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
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

type StoredVoiceCommands = Record<string, string[]>;

function getMicStatus(isListening: boolean, model: SpeechModel, voskStatus: string) {
  if (isListening) return 'écoute active';
  if (model === 'vosk') {
    if (voskStatus === 'loading') return 'chargement modèle...';
    if (voskStatus === 'idle' || voskStatus === 'error') return 'modèle non chargé';
  }
  return 'relance...';
}

export default function HomeScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [recognizedCommand, setRecognizedCommand] = useState('');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [selectedModel, setSelectedModel] = useState<SpeechModel>(getCachedPreferredModel);
  const [lastAction, setLastAction] = useState('');
  const [helpVisible, setHelpVisible] = useState(false);

  const isDuplicateCommand = useCommandDebounce();
  const vosk = useVoskModel();

  const flatListRef = useRef<FlatList>(null);
  const hasMountedRef = useRef(false);
  const currentIndexRef = useRef(0);
  const selectedLocaleRef = useRef<SpeechLocale>('fr-BE');
  const selectedModelRef = useRef<SpeechModel>(getCachedPreferredModel());
  const commandStoreRef = useRef<StoredVoiceCommands>({});
  const onResultRef = useRef<(text: string) => void>(() => {});

  const { isListening, navigatingRef, stop } = useVoiceSession({
    localeRef: selectedLocaleRef,
    modelRef: selectedModelRef,
    model: selectedModel,
    onResult: useCallback((text: string) => onResultRef.current(text), []),
    interimResults: true,
  });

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

  const includesAny = (text: string, values: string[]) =>
    values.some((value) => text.includes(value));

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
    stop();
    router.push({ pathname: '/recipe', params: { id: dish.id } });
    setTimeout(() => { navigatingRef.current = false; }, 1000);
  };

  const openSettings = () => {
    if (navigatingRef.current) return;
    setLastAction('Ouverture des paramètres');
    navigatingRef.current = true;
    stop();
    router.push('/settings');
    setTimeout(() => { navigatingRef.current = false; }, 1000);
  };

  const executeVoiceCommand = useCallback(
    (rawText: string) => {
      const text = normalizeText(rawText);
      if (!text) return;

      const store = commandStoreRef.current;
      const homeCmds = voiceCommands.home;

      const nextCommands = [...homeCmds.next, ...(store['home_next'] ?? [])].map(normalizeText);
      const previousCommands = [...homeCmds.previous, ...(store['home_previous'] ?? [])].map(normalizeText);
      const selectCommands = [...homeCmds.open, ...(store['home_select'] ?? [])].map(normalizeText);
      const settingsCommands = [...homeCmds.settings, ...(store['home_settings'] ?? [])].map(normalizeText);
      const helpCommands = [...homeCmds.help, ...(store['home_help'] ?? [])].map(normalizeText);
      const closeHelpCommands = [...homeCmds.close_help, ...(store['home_close_help'] ?? [])].map(normalizeText);

      if (includesAny(text, closeHelpCommands)) {
        setHelpVisible(false);
        return;
      }
      if (includesAny(text, helpCommands)) {
        if (isDuplicateCommand('help')) return;
        setHelpVisible(true);
        return;
      }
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
    [],
  );

  useEffect(() => {
    onResultRef.current = (transcript: string) => {
      setRecognizedCommand(transcript);
      executeVoiceCommand(transcript);
    };
  }, [executeVoiceCommand]);

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / ITEM_FULL_SIZE);
    setCurrentIndexSafely(index);
  };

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
        setSelectedLocaleSafely(savedLocale as SpeechLocale);
      }
      if (savedCommands) {
        commandStoreRef.current = JSON.parse(savedCommands);
      }
    }).catch(() => {});
  }, []));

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
    return () => { stop(); };
  }, [stop]);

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
            contentContainerStyle={{ paddingHorizontal: SIDE_PADDING }}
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
              stop();
              router.push({ pathname: '/recipe', params: { id: dish.id } });
            }}
          >
            <Text style={commonStyles.homeLabelText}>
              {displayedDish?.title}
            </Text>
          </Pressable>

          {selectedModel === 'android' && (
            <View style={commonStyles.homeInfoTextRow}>
              <Text style={commonStyles.homeInfoText}>
                Variante vocale : {selectedLocale}
              </Text>
            </View>
          )}

          <View style={commonStyles.homeInfoTextSmallRow}>
            <Text style={commonStyles.homeInfoText}>
              Statut micro : {getMicStatus(isListening, selectedModel, vosk.status)} | {selectedModel}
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

      <HelpModal
        visible={helpVisible}
        onClose={() => setHelpVisible(false)}
        commands={['recette suivante', 'recette précédente', 'ouvre cette recette', 'paramètres']}
      />
    </View>
  );
}
