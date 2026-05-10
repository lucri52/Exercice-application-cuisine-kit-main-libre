import Header from '@/components/Header';
import { useVoskModel } from '@/hooks/useVoskModel';
import { commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from '@jamsch/expo-speech-recognition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useMemo, useRef, useState } from 'react';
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

const MODEL_KEY = 'speech_model';
const LOCALE_KEY = 'speech_locale';
const VOICE_COMMANDS_KEY = 'voice_commands';

type SpeechModel = 'android' | 'vosk';
type SpeechLocale = 'fr-BE' | 'fr-FR' | 'fr-CA' | 'fr-CH';
type CommandScreen = 'home' | 'recipe' | 'recipe-steps';

type RecognitionServiceLike =
  | string
  | { packageName?: string; name?: string };

type VoiceCommandConfig = {
  id: string;
  label: string;
  screen: CommandScreen;
};

type StoredVoiceCommands = Record<string, string[]>;

const speechModels = [
  {
    label: 'Android speech',
    value: 'android' as SpeechModel,
    logo: require('@/assets/images/logo/android.png'),
  },
  {
    label: 'Vosk',
    value: 'vosk' as SpeechModel,
    logo: require('@/assets/images/logo/vosk.png'),
  },
];

const frenchVariants = [
  { label: 'Belgique', value: 'fr-BE' as SpeechLocale },
  { label: 'France', value: 'fr-FR' as SpeechLocale },
  { label: 'Canada', value: 'fr-CA' as SpeechLocale },
  { label: 'Suisse', value: 'fr-CH' as SpeechLocale },
];

const commandScreens: { label: string; value: CommandScreen }[] = [
  { label: 'Home', value: 'home' },
  { label: 'Recipe', value: 'recipe' },
  { label: 'Recipe Steps', value: 'recipe-steps' },
];

const commandConfigs: VoiceCommandConfig[] = [
  { id: 'home_next', label: 'Recette suivante', screen: 'home' },
  { id: 'home_previous', label: 'Recette précédente', screen: 'home' },
  { id: 'home_select', label: 'Sélectionner recette', screen: 'home' },

  { id: 'recipe_next', label: 'Recette suivante', screen: 'recipe' },
  { id: 'recipe_previous', label: 'Recette précédente', screen: 'recipe' },
  { id: 'recipe_select', label: 'Ouvrir recette', screen: 'recipe' },

  { id: 'steps_next', label: 'Étape suivante', screen: 'recipe-steps' },
  { id: 'steps_previous', label: 'Étape précédente', screen: 'recipe-steps' },
  { id: 'steps_repeat', label: 'Répéter', screen: 'recipe-steps' },
  { id: 'steps_ingredients', label: 'Ouvrir ingrédients', screen: 'recipe-steps' },
  { id: 'steps_utensils', label: 'Ouvrir ustensiles', screen: 'recipe-steps' },
  { id: 'steps_help', label: 'Ouvrir aide', screen: 'recipe-steps' },
];

const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={commonStyles.settingsDropdownItem}>
    <Text style={commonStyles.settingsHelperText}>
      {label} : <Text style={commonStyles.settingsHelperValue}>{value}</Text>
    </Text>
  </View>
);

const say = (text: string) => {
  Speech.stop();
  Speech.speak(text, { language: 'fr-FR', pitch: 1, rate: 0.95 });
};

export default function SettingsScreen() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [variantDropdownOpen, setVariantDropdownOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [modelInfoOpen, setModelInfoOpen] = useState(false);

  const [selectedModel, setSelectedModel] = useState<SpeechModel>('android');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [effectiveLocale, setEffectiveLocale] = useState<SpeechLocale>('fr-FR');

  const [speechModalVisible, setSpeechModalVisible] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [speechError, setSpeechError] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const recognizedTextRef = useRef('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const awaitingConfirmationRef = useRef(false);
  const [validatedWords, setValidatedWords] = useState<string[]>([]);

  const [debugLoading, setDebugLoading] = useState(false);
  const [debugError, setDebugError] = useState('');
  const [defaultRecognitionService, setDefaultRecognitionService] = useState('');
  const [recognitionServices, setRecognitionServices] = useState<string[]>([]);
  const [supportedFrenchLocales, setSupportedFrenchLocales] = useState<string[]>([]);
  const [installedFrenchLocales, setInstalledFrenchLocales] = useState<string[]>([]);

  const [voskTestModalVisible, setVoskTestModalVisible] = useState(false);
  const [voskPartial, setVoskPartial] = useState('');
  const [voskResult, setVoskResult] = useState('');
  const [voskTestError, setVoskTestError] = useState('');

  const [selectedCommandScreen, setSelectedCommandScreen] =
    useState<CommandScreen>('recipe-steps');
  const [commandStore, setCommandStore] = useState<StoredVoiceCommands>({});
  const [learningModalVisible, setLearningModalVisible] = useState(false);
  const [selectedCommandConfig, setSelectedCommandConfig] =
    useState<VoiceCommandConfig | null>(null);
  const [learningValidatedWords, setLearningValidatedWords] = useState<string[]>([]);
  const [learningCandidate, setLearningCandidate] = useState('');
  const [learningListening, setLearningListening] = useState(false);
  const [learningError, setLearningError] = useState('');

  const vosk = useVoskModel();

  const updateRecognizedText = (v: string) => {
    recognizedTextRef.current = v;
    setRecognizedText(v);
  };

  const updateAwaitingConfirmation = (v: boolean) => {
    awaitingConfirmationRef.current = v;
    setAwaitingConfirmation(v);
  };

  const normalizeRecognitionService = (
    service: RecognitionServiceLike | undefined | null,
  ) => {
    if (!service) return '';
    if (typeof service === 'string') return service;
    return service.packageName || service.name || '';
  };

  const getLocaleOptions = (pkg?: string) => ({
    androidRecognitionServicePackage: pkg || undefined,
  });

  const getStatusLabel = (s: string, err: string | null) => {
    if (s === 'idle') return 'Non chargé';
    if (s === 'loading') return 'Chargement…';
    if (s === 'ready') return 'Prêt ✓';
    if (s === 'error') return `Erreur : ${err ?? 'inconnue'}`;
    return '';
  };

  useEffect(() => {
    (async () => {
      try {
        const savedModel = await AsyncStorage.getItem(MODEL_KEY);
        const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);
        const savedCommands = await AsyncStorage.getItem(VOICE_COMMANDS_KEY);

        if (savedModel === 'android' || savedModel === 'vosk') {
          setSelectedModel(savedModel);
        }

        if (
          savedLocale === 'fr-BE' ||
          savedLocale === 'fr-FR' ||
          savedLocale === 'fr-CA' ||
          savedLocale === 'fr-CH'
        ) {
          setSelectedLocale(savedLocale);
        }

        if (savedCommands) {
          setCommandStore(JSON.parse(savedCommands));
        }
      } catch (e) {
        console.warn('Erreur init settings :', e);
      }
    })();

    return () => {
      Speech.stop();
      ExpoSpeechRecognitionModule.stop();
      ExpoSpeechRecognitionModule.abort();
    };
  }, []);

  const askForConfirmation = (transcript: string) => {
    const clean = transcript.trim();
    if (!clean || awaitingConfirmationRef.current) return;

    setPendingTranscript(clean);
    updateAwaitingConfirmation(true);
    ExpoSpeechRecognitionModule.stop();
    say('Est-ce correct ?');
  };

  useSpeechRecognitionEvent('start', () => {
    if (learningModalVisible) {
      setLearningListening(true);
      setLearningError('');
    } else {
      setIsListening(true);
      setSpeechError('');
    }
  });

  useSpeechRecognitionEvent('end', () => {
    if (learningModalVisible) {
      setLearningListening(false);
    } else {
      setIsListening(false);
    }

    const t = recognizedTextRef.current.trim();
    if (t && !awaitingConfirmationRef.current && !pendingTranscript) {
      askForConfirmation(t);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (learningModalVisible) {
      setLearningListening(false);
      setLearningError(event.message || 'Erreur');
    } else {
      setIsListening(false);
      setSpeechError(event.message || 'Erreur');
    }
  });

  useSpeechRecognitionEvent('result', (event) => {
    const t = event.results?.[0]?.transcript?.trim() ?? '';
    if (!t) return;

    updateRecognizedText(t);

    if (awaitingConfirmationRef.current) return;
    if (event.isFinal) askForConfirmation(t);
  });

  const selectedSpeechModel =
    speechModels.find((i) => i.value === selectedModel) ?? speechModels[0];

  const selectedVariant =
    frenchVariants.find((i) => i.value === selectedLocale) ?? frenchVariants[0];

  const progressText = useMemo(
    () => `${validatedWords.length}/3`,
    [validatedWords.length],
  );

  const learningProgressText = useMemo(
    () => `${learningValidatedWords.length}/3`,
    [learningValidatedWords.length],
  );

  const visibleCommands = commandConfigs.filter(
    (item) => item.screen === selectedCommandScreen,
  );

  const resetSpeechTestState = () => {
    setIsListening(false);
    setSpeechError('');
    updateRecognizedText('');
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    setValidatedWords([]);
  };

  const resetLearningState = () => {
    setLearningValidatedWords([]);
    setLearningCandidate('');
    setLearningError('');
    setLearningListening(false);
    updateRecognizedText('');
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
  };

  const closeSpeechModal = () => {
    ExpoSpeechRecognitionModule.stop();
    ExpoSpeechRecognitionModule.abort();
    Speech.stop();
    resetSpeechTestState();
    setSpeechModalVisible(false);
  };

  const closeLearningModal = () => {
    ExpoSpeechRecognitionModule.stop();
    ExpoSpeechRecognitionModule.abort();
    Speech.stop();
    resetLearningState();
    setLearningModalVisible(false);
    setSelectedCommandConfig(null);
  };

  const saveCommandStore = async (nextStore: StoredVoiceCommands) => {
    setCommandStore(nextStore);
    await AsyncStorage.setItem(VOICE_COMMANDS_KEY, JSON.stringify(nextStore));
  };

  const resolveSupportedLocale = async (
    locale: SpeechLocale,
  ): Promise<SpeechLocale> => {
    try {
      const pkg = normalizeRecognitionService(
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.(),
      );
      const result = await ExpoSpeechRecognitionModule.getSupportedLocales(
        getLocaleOptions(pkg),
      );
      const locales = Array.isArray(result?.locales) ? result.locales : [];

      if (locales.includes(locale)) return locale;
      if (locales.includes('fr-FR')) return 'fr-FR';
      return locale;
    } catch {
      return 'fr-FR';
    }
  };

  const requestAndroidSpeechTest = async () => {
    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();

      setPermissionGranted(permission.granted);

      if (!permission.granted) {
        say('Permission microphone refusée.');
        Alert.alert(
          'Permission refusée',
          "L'accès au microphone est nécessaire.",
        );
        return;
      }

      const localeToUse = await resolveSupportedLocale(selectedLocale);
      setEffectiveLocale(localeToUse);

      if (localeToUse !== selectedLocale) {
        say(`Variante ${selectedLocale} indisponible. Utilisation de ${localeToUse}.`);
        Alert.alert('Variante indisponible', `Utilisation de ${localeToUse}.`);
      }

      resetSpeechTestState();
      setSpeechModalVisible(true);
      say('Test Android speech recognizer. Appuyez sur Tester pour commencer.');
    } catch {
      say('Impossible de démarrer le test.');
      Alert.alert('Erreur', "Impossible de demander l'autorisation.");
    }
  };

  const startSpeechTest = async () => {
    try {
      updateRecognizedText('');
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      setSpeechError('');

      const pkg = normalizeRecognitionService(
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.(),
      );

      ExpoSpeechRecognitionModule.start({
        lang: effectiveLocale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        androidRecognitionServicePackage: pkg || undefined,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
        },
      });
    } catch {
      setSpeechError('Impossible de démarrer la reconnaissance');
    }
  };

  const handleConfirmWord = () => {
    if (!pendingTranscript) return;

    setValidatedWords((prev) => [...prev, pendingTranscript].slice(0, 3));
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();
  };

  const handleRejectWord = async () => {
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();

    if (learningModalVisible) {
      setLearningError('');
      await startLearningRecognition();
    } else {
      setSpeechError('');
      await startSpeechTest();
    }
  };

  const handleContinueAfterTest = () => {
    ExpoSpeechRecognitionModule.stop();
    ExpoSpeechRecognitionModule.abort();
    Speech.stop();
    setSpeechModalVisible(false);
  };

  const openVoskTest = () => {
    setVoskPartial('');
    setVoskResult('');
    setVoskTestError('');
    setVoskTestModalVisible(true);
    say('Test Vosk. Appuyez sur Écouter pour commencer.');
  };

  const closeVoskTest = () => {
    vosk.stop();
    Speech.stop();
    setVoskTestModalVisible(false);
  };

  const startVoskTest = () => {
    setVoskPartial('');
    setVoskResult('');
    setVoskTestError('');

    vosk.start(
      (partial) => setVoskPartial(partial),
      (result) => {
        setVoskResult(result);
        setVoskPartial('');
        say(`Résultat : ${result}`);
      },
      (err) => {
        setVoskTestError(err);
        say('Erreur lors de la reconnaissance.');
      },
    );
  };

  const stopVoskTest = () => {
    vosk.stop();
    say('Écoute arrêtée.');
  };

  const openLearningModal = async (config: VoiceCommandConfig) => {
    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();

      setPermissionGranted(permission.granted);

      if (!permission.granted) {
        Alert.alert(
          'Permission refusée',
          "L'accès au microphone est nécessaire.",
        );
        return;
      }

      const localeToUse = await resolveSupportedLocale(selectedLocale);
      setEffectiveLocale(localeToUse);
      setSelectedCommandConfig(config);
      resetLearningState();
      setLearningModalVisible(true);

      say(`Ajout d'une commande pour ${config.label}. Dites-la trois fois.`);
    } catch {
      Alert.alert('Erreur', "Impossible d'ouvrir l'apprentissage.");
    }
  };

  const startLearningRecognition = async () => {
    try {
      updateRecognizedText('');
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      setLearningError('');

      const pkg = normalizeRecognitionService(
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.(),
      );

      ExpoSpeechRecognitionModule.start({
        lang: effectiveLocale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        androidRecognitionServicePackage: pkg || undefined,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
        },
      });
    } catch {
      setLearningError('Impossible de démarrer la reconnaissance');
    }
  };

  const handleConfirmLearningWord = async () => {
    if (!pendingTranscript || !selectedCommandConfig) return;

    const normalized = normalizeText(pendingTranscript);
    if (!normalized) return;

    if (learningValidatedWords.length === 0) {
      setLearningCandidate(normalized);
      setLearningValidatedWords([normalized]);
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      updateRecognizedText('');
      Speech.stop();
      return;
    }

    if (normalized !== learningCandidate) {
      setLearningError(
        `Commande différente détectée : "${normalized}" au lieu de "${learningCandidate}".`,
      );
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      updateRecognizedText('');
      Speech.stop();
      return;
    }

    const nextValidated = [...learningValidatedWords, normalized].slice(0, 3);
    setLearningValidatedWords(nextValidated);
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();

    if (nextValidated.length >= 3) {
      const existing = commandStore[selectedCommandConfig.id] ?? [];
      if (!existing.includes(learningCandidate)) {
        const nextStore = {
          ...commandStore,
          [selectedCommandConfig.id]: [...existing, learningCandidate],
        };
        await saveCommandStore(nextStore);
      }

      Alert.alert(
        'Commande enregistrée',
        `"${learningCandidate}" a été ajoutée pour "${selectedCommandConfig.label}".`,
      );

      closeLearningModal();
    }
  };

  const handleSelectModel = async (value: SpeechModel) => {
    setDropdownOpen(false);
    setSelectedModel(value);
    await AsyncStorage.setItem(MODEL_KEY, value);
    setModelInfoOpen(false);

    if (value === 'android') {
      say('Modèle Android Speech Recognizer sélectionné.');
    } else if (value === 'vosk') {
      say('Modèle Vosk sélectionné.');
      vosk.load();
    }
  };

  const handleSelectVariant = async (locale: SpeechLocale) => {
    setSelectedLocale(locale);
    setVariantDropdownOpen(false);
    await AsyncStorage.setItem(LOCALE_KEY, locale);
  };

  const loadSpeechDebugInfo = async () => {
    try {
      setDebugLoading(true);
      setDebugError('');

      const pkg = normalizeRecognitionService(
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.(),
      );
      setDefaultRecognitionService(pkg || 'inconnu');

      const servicesRaw =
        ExpoSpeechRecognitionModule.getSpeechRecognitionServices?.() ?? [];

      setRecognitionServices(
        Array.isArray(servicesRaw)
          ? servicesRaw
              .map((s) => normalizeRecognitionService(s as RecognitionServiceLike))
              .filter(Boolean)
          : [],
      );

      const localesResult = await ExpoSpeechRecognitionModule.getSupportedLocales(
        getLocaleOptions(pkg),
      );

      const locales = Array.isArray(localesResult?.locales)
        ? localesResult.locales
        : [];
      const installed = Array.isArray(localesResult?.installedLocales)
        ? localesResult.installedLocales
        : [];

      setSupportedFrenchLocales(
        locales.filter((l: string) => l.toLowerCase().startsWith('fr')),
      );
      setInstalledFrenchLocales(
        installed.filter((l: string) => l.toLowerCase().startsWith('fr')),
      );
    } catch (e: any) {
      setDebugError(e?.message ?? 'Erreur');
    } finally {
      setDebugLoading(false);
    }
  };

  return (
    <View style={[commonStyles.screenFull, commonStyles.settingsScreenBackground]}>
      <Stack.Screen options={{ headerShown: false }} />

      <SafeAreaView edges={['top']} style={commonStyles.settingsTopSafeArea} />

      <View style={commonStyles.settingsContainer}>
        <Header rightIcon="back" />

        <ScrollView
          style={commonStyles.settingsScroll}
          contentContainerStyle={commonStyles.settingsScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={commonStyles.settingsContent}>
            <Text style={commonStyles.settingsTitle}>Paramètres</Text>

            <View style={commonStyles.settingsCard}>
              <Text style={commonStyles.settingsLabel}>
                Modèle de reconnaissance vocale
              </Text>

              <Pressable
                onPress={() => setDropdownOpen(!dropdownOpen)}
                style={commonStyles.settingsDropdownButton}
              >
                <View style={commonStyles.settingsDropdownSelectedLeft}>
                  <Image
                    source={selectedSpeechModel.logo}
                    style={commonStyles.settingsDropdownLogo}
                    resizeMode="contain"
                  />
                  <Text style={commonStyles.settingsDropdownButtonText}>
                    {selectedSpeechModel.label}
                  </Text>
                </View>

                <Ionicons
                  name={dropdownOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#3D2B1F"
                />
              </Pressable>

              {dropdownOpen && (
                <View style={commonStyles.settingsDropdownList}>
                  {speechModels.map((item) => {
                    const isSelected = selectedModel === item.value;

                    return (
                      <Pressable
                        key={item.value}
                        onPress={() => handleSelectModel(item.value)}
                        style={({ pressed }) => [
                          commonStyles.settingsDropdownItem,
                          (pressed || isSelected) &&
                            commonStyles.settingsDropdownItemPressed,
                        ]}
                      >
                        <View style={commonStyles.settingsDropdownItemLeft}>
                          <Image
                            source={item.logo}
                            style={commonStyles.settingsDropdownLogo}
                            resizeMode="contain"
                          />
                          <Text
                            style={[
                              commonStyles.settingsDropdownItemText,
                              isSelected &&
                                commonStyles.settingsDropdownItemTextPressed,
                            ]}
                          >
                            {item.label}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Text style={commonStyles.settingsHelperText}>
                Modèle sélectionné :{' '}
                <Text style={commonStyles.settingsHelperValue}>
                  {selectedSpeechModel.label}
                </Text>
              </Text>

              <Text style={commonStyles.settingsHelperText}>
                Le volume de la voix suit le volume média du téléphone.
              </Text>
            </View>

            {selectedModel === 'android' && (
              <View style={commonStyles.settingsCard}>
                <Text style={commonStyles.settingsLabel}>Variante du français</Text>

                <Pressable
                  onPress={() => setVariantDropdownOpen(!variantDropdownOpen)}
                  style={commonStyles.settingsDropdownButton}
                >
                  <View style={commonStyles.settingsDropdownSelectedLeft}>
                    <Text style={commonStyles.settingsDropdownButtonText}>
                      {selectedVariant.label}
                    </Text>
                  </View>

                  <Ionicons
                    name={variantDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#3D2B1F"
                  />
                </Pressable>

                {variantDropdownOpen && (
                  <View style={commonStyles.settingsDropdownList}>
                    {frenchVariants.map((item) => {
                      const isSelected = selectedLocale === item.value;

                      return (
                        <Pressable
                          key={item.value}
                          onPress={() => handleSelectVariant(item.value)}
                          style={({ pressed }) => [
                            commonStyles.settingsDropdownItem,
                            (pressed || isSelected) &&
                              commonStyles.settingsDropdownItemPressed,
                          ]}
                        >
                          <View style={commonStyles.settingsDropdownItemLeft}>
                            <Text
                              style={[
                                commonStyles.settingsDropdownItemText,
                                isSelected &&
                                  commonStyles.settingsDropdownItemTextPressed,
                              ]}
                            >
                              {item.label}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                <Text style={commonStyles.settingsHelperText}>
                  Variante sélectionnée :{' '}
                  <Text style={commonStyles.settingsHelperValue}>
                    {selectedLocale}
                  </Text>
                </Text>
              </View>
            )}

            <View style={commonStyles.settingsCard}>
              <Pressable
                onPress={() => setModelInfoOpen(!modelInfoOpen)}
                style={commonStyles.settingsDropdownButton}
              >
                <View style={commonStyles.settingsDropdownSelectedLeft}>
                  <Text style={commonStyles.settingsDropdownButtonText}>
                    Paramètres du modèle
                  </Text>
                </View>

                <Ionicons
                  name={modelInfoOpen ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#3D2B1F"
                />
              </Pressable>

              {modelInfoOpen && selectedModel === 'android' && (
                <View style={commonStyles.settingsDropdownList}>
                  <InfoRow label="Moteur" value="Android Speech Recognizer" />
                  <InfoRow label="Variante demandée" value={selectedLocale} />
                  <InfoRow label="Variante effective" value={effectiveLocale} />
                  <InfoRow
                    label="Permission micro"
                    value={
                      permissionGranted === null
                        ? 'Non vérifiée'
                        : permissionGranted
                          ? 'Accordée'
                          : 'Refusée'
                    }
                  />
                </View>
              )}

              {modelInfoOpen && selectedModel === 'vosk' && (
                <View style={commonStyles.settingsDropdownList}>
                  <InfoRow label="Nom" value={vosk.info.name} />
                  <InfoRow label="Version" value={vosk.info.version} />
                  <InfoRow label="Taille" value={vosk.info.size} />
                  <InfoRow
                    label="Statut"
                    value={getStatusLabel(vosk.status, vosk.error)}
                  />
                  {vosk.modelPath ? (
                    <InfoRow label="Chemin" value={vosk.modelPath} />
                  ) : null}

                  {(vosk.status === 'idle' || vosk.status === 'error') && (
                    <Pressable
                      onPress={() => vosk.load()}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        {vosk.status === 'error'
                          ? 'Réessayer'
                          : 'Charger le modèle'}
                      </Text>
                    </Pressable>
                  )}

                  {vosk.status === 'ready' && (
                    <Pressable
                      onPress={() => vosk.reset()}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Supprimer le modèle local
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}

              <Text style={commonStyles.settingsHelperText}>
                Statut :{' '}
                <Text style={commonStyles.settingsHelperValue}>
                  {selectedModel === 'android'
                    ? permissionGranted === null
                      ? 'Non vérifié'
                      : permissionGranted
                        ? 'Prêt ✓'
                        : 'Permission refusée'
                    : getStatusLabel(vosk.status, vosk.error)}
                </Text>
              </Text>
            </View>

            <View style={commonStyles.settingsCard}>
              <Text style={commonStyles.settingsLabel}>
                Test de reconnaissance vocale
              </Text>

              {selectedModel === 'android' && (
                <>
                  <Text style={commonStyles.settingsHelperText}>
                    Variante sélectionnée :{' '}
                    <Text style={commonStyles.settingsHelperValue}>
                      {selectedLocale}
                    </Text>
                  </Text>

                  <Pressable
                    onPress={requestAndroidSpeechTest}
                    style={commonStyles.settingsSpeechModalTestButton}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      Lancer le test
                    </Text>
                  </Pressable>
                </>
              )}

              {selectedModel === 'vosk' && (
                <>
                  <Text style={commonStyles.settingsHelperText}>
                    Écoute temps réel. Appuyez sur Écouter, parlez, puis Arrêter.
                  </Text>

                  <Pressable
                    onPress={() => {
                      if (vosk.status !== 'ready') {
                        say('Modèle Vosk non chargé.');
                        Alert.alert(
                          'Modèle non chargé',
                          "Veuillez d'abord charger le modèle Vosk.",
                        );
                        return;
                      }
                      openVoskTest();
                    }}
                    style={[
                      commonStyles.settingsSpeechModalTestButton,
                      vosk.status !== 'ready' &&
                        commonStyles.settingsSpeechModalTestButtonDisabled,
                    ]}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      {vosk.status === 'loading' ? 'Chargement…' : 'Tester Vosk'}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            {selectedModel === 'android' && (
              <View style={commonStyles.settingsCard}>
                <Pressable
                  onPress={async () => {
                    const next = !debugOpen;
                    setDebugOpen(next);
                    if (next) await loadSpeechDebugInfo();
                  }}
                  style={commonStyles.settingsDropdownButton}
                >
                  <View style={commonStyles.settingsDropdownSelectedLeft}>
                    <Text style={commonStyles.settingsDropdownButtonText}>
                      Informations techniques
                    </Text>
                  </View>

                  <Ionicons
                    name={debugOpen ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#3D2B1F"
                  />
                </Pressable>

                {debugOpen && (
                  <View style={commonStyles.settingsDropdownList}>
                    <InfoRow
                      label="Service utilisé"
                      value={defaultRecognitionService || 'inconnu'}
                    />
                    <InfoRow
                      label="Services détectés"
                      value={
                        recognitionServices.length > 0
                          ? recognitionServices.join(', ')
                          : 'aucun'
                      }
                    />
                    <InfoRow
                      label="Langues FR supportées"
                      value={
                        supportedFrenchLocales.length > 0
                          ? supportedFrenchLocales.join(', ')
                          : 'aucune'
                      }
                    />
                    <InfoRow
                      label="Langues FR installées"
                      value={
                        installedFrenchLocales.length > 0
                          ? installedFrenchLocales.join(', ')
                          : 'aucune'
                      }
                    />

                    {debugLoading && (
                      <View style={commonStyles.settingsDropdownItem}>
                        <Text style={commonStyles.settingsDropdownItemText}>
                          Chargement...
                        </Text>
                      </View>
                    )}

                    {debugError ? (
                      <View style={commonStyles.settingsDropdownItem}>
                        <Text
                          style={[
                            commonStyles.settingsDropdownItemText,
                            commonStyles.settingsSpeechModalErrorText,
                          ]}
                        >
                          {debugError}
                        </Text>
                      </View>
                    ) : null}

                    <Pressable
                      onPress={loadSpeechDebugInfo}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Rafraîchir
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}

            <View style={commonStyles.settingsCard}>
              <Text style={commonStyles.settingsLabel}>Commandes vocales</Text>

              <Text style={commonStyles.settingsHelperText}>
                Sélectionnez un écran puis ajoutez des variantes personnalisées.
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginTop: 12 }}
              >
                {commandScreens.map((item) => {
                  const isSelected = selectedCommandScreen === item.value;

                  return (
                    <Pressable
                      key={item.value}
                      onPress={() => setSelectedCommandScreen(item.value)}
                      style={[
                        commonStyles.settingsCommandScreenChip,
                        isSelected &&
                          commonStyles.settingsCommandScreenChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          commonStyles.settingsCommandScreenChipText,
                          isSelected &&
                            commonStyles.settingsCommandScreenChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={{ marginTop: 14 }}>
                {visibleCommands.map((config) => {
                  const customCommands = commandStore[config.id] ?? [];

                  return (
                    <View
                      key={config.id}
                      style={commonStyles.settingsCommandCard}
                    >
                      <View style={commonStyles.settingsCommandCardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={commonStyles.settingsCommandTitle}>
                            {config.label}
                          </Text>
                          <Text style={commonStyles.settingsCommandSubtitle}>
                            {customCommands.length} mot(s) ajouté(s)
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => openLearningModal(config)}
                          style={commonStyles.settingsCommandAddButton}
                        >
                          <Ionicons name="add" size={18} color="#FFFFFF" />
                        </Pressable>
                      </View>

                      {customCommands.length > 0 && (
                        <View style={commonStyles.settingsCommandWordsWrap}>
                          {customCommands.map((word) => (
                            <View
                              key={`${config.id}-${word}`}
                              style={commonStyles.settingsCommandWordChip}
                            >
                              <Text
                                style={commonStyles.settingsCommandWordChipText}
                              >
                                {word}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        </ScrollView>
      </View>

      <Modal
        visible={speechModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeSpeechModal}
      >
        <View style={commonStyles.settingsSpeechModalOverlay}>
          <View style={commonStyles.settingsSpeechModalCard}>
            <Text style={commonStyles.settingsSpeechModalTitle}>
              Test Android speech recognizer
            </Text>

            <Text style={commonStyles.settingsSpeechModalText}>
              Parlez librement pour tester la reconnaissance vocale.
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Variante demandée :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {selectedLocale}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Variante utilisée :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {effectiveLocale}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Permission micro :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {permissionGranted ? 'accordée' : 'non accordée'}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Progression :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {progressText}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Dernier texte :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {recognizedText || 'Aucun'}
              </Text>
            </Text>

            {speechError ? (
              <Text style={commonStyles.settingsSpeechModalErrorText}>
                {speechError}
              </Text>
            ) : null}

            {awaitingConfirmation ? (
              <View style={commonStyles.settingsSpeechModalConfirmBlock}>
                <Text style={commonStyles.settingsSpeechModalRecognizedLine}>
                  Reconnu :{' '}
                  <Text style={commonStyles.settingsSpeechModalLineValue}>
                    {pendingTranscript}
                  </Text>
                </Text>

                <Text style={commonStyles.settingsSpeechModalConfirmLabel}>
                  Est-ce correct ?
                </Text>

                <View style={commonStyles.settingsSpeechModalConfirmButtonsRow}>
                  <Pressable
                    onPress={handleConfirmWord}
                    style={commonStyles.settingsSpeechModalYesButton}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      Oui
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleRejectWord}
                    style={commonStyles.settingsSpeechModalNoButton}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      Non
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={startSpeechTest}
                disabled={isListening}
                style={[
                  commonStyles.settingsSpeechModalTestButton,
                  isListening &&
                    commonStyles.settingsSpeechModalTestButtonDisabled,
                ]}
              >
                <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                  {isListening ? 'Écoute en cours...' : 'Tester'}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleContinueAfterTest}
              style={commonStyles.settingsSpeechModalContinueButton}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                Fermer
              </Text>
            </Pressable>

            {validatedWords.length >= 3 && (
              <Text style={commonStyles.settingsSpeechModalSuccessText}>
                3 mots validés avec succès ✓
              </Text>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={voskTestModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeVoskTest}
      >
        <View style={commonStyles.settingsSpeechModalOverlay}>
          <View style={commonStyles.settingsSpeechModalCard}>
            <Text style={commonStyles.settingsSpeechModalTitle}>Test Vosk</Text>

            <Text style={commonStyles.settingsSpeechModalText}>
              Appuyez sur Écouter, parlez en français, puis Arrêter.
            </Text>

            {voskPartial !== '' && (
              <Text style={commonStyles.settingsSpeechModalLine}>
                En cours :{' '}
                <Text style={commonStyles.settingsSpeechModalLineValue}>
                  {voskPartial}
                </Text>
              </Text>
            )}

            {voskResult !== '' && (
              <Text style={commonStyles.settingsSpeechModalLine}>
                Résultat :{' '}
                <Text style={commonStyles.settingsSpeechModalLineValue}>
                  {voskResult}
                </Text>
              </Text>
            )}

            {voskTestError !== '' && (
              <Text style={commonStyles.settingsSpeechModalErrorText}>
                {voskTestError}
              </Text>
            )}

            {!vosk.isListening ? (
              <Pressable
                onPress={startVoskTest}
                style={commonStyles.settingsSpeechModalTestButton}
              >
                <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                  {voskResult ? 'Réessayer' : 'Écouter'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={stopVoskTest}
                style={commonStyles.settingsSpeechModalTestButton}
              >
                <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                  Arrêter
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={closeVoskTest}
              style={commonStyles.settingsSpeechModalContinueButton}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                Fermer
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={learningModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeLearningModal}
      >
        <View style={commonStyles.settingsSpeechModalOverlay}>
          <View style={commonStyles.settingsSpeechModalCard}>
            <Text style={commonStyles.settingsSpeechModalTitle}>
              Ajouter une commande
            </Text>

            <Text style={commonStyles.settingsSpeechModalText}>
              Dites la nouvelle commande 3 fois.
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Action :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {selectedCommandConfig?.label ?? 'Aucune'}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Progression :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {learningProgressText}
              </Text>
            </Text>

            <Text style={commonStyles.settingsSpeechModalLine}>
              Dernier texte :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {recognizedText || 'Aucun'}
              </Text>
            </Text>

            {learningCandidate ? (
              <Text style={commonStyles.settingsSpeechModalLine}>
                Mot cible :{' '}
                <Text style={commonStyles.settingsSpeechModalLineValue}>
                  {learningCandidate}
                </Text>
              </Text>
            ) : null}

            {learningError ? (
              <Text style={commonStyles.settingsSpeechModalErrorText}>
                {learningError}
              </Text>
            ) : null}

            {awaitingConfirmation ? (
              <View style={commonStyles.settingsSpeechModalConfirmBlock}>
                <Text style={commonStyles.settingsSpeechModalRecognizedLine}>
                  Reconnu :{' '}
                  <Text style={commonStyles.settingsSpeechModalLineValue}>
                    {pendingTranscript}
                  </Text>
                </Text>

                <Text style={commonStyles.settingsSpeechModalConfirmLabel}>
                  Est-ce correct ?
                </Text>

                <View style={commonStyles.settingsSpeechModalConfirmButtonsRow}>
                  <Pressable
                    onPress={handleConfirmLearningWord}
                    style={commonStyles.settingsSpeechModalYesButton}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      Oui
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleRejectWord}
                    style={commonStyles.settingsSpeechModalNoButton}
                  >
                    <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                      Non
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={startLearningRecognition}
                disabled={learningListening || learningValidatedWords.length >= 3}
                style={[
                  commonStyles.settingsSpeechModalTestButton,
                  (learningListening || learningValidatedWords.length >= 3) &&
                    commonStyles.settingsSpeechModalTestButtonDisabled,
                ]}
              >
                <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                  {learningListening ? 'Écoute en cours...' : 'Dire la commande'}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={closeLearningModal}
              style={commonStyles.settingsSpeechModalContinueButton}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                Fermer
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}