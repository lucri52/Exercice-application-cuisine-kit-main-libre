import Header from '@/components/Header';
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

type SpeechModel = 'android' | 'vosk' | 'whisper';
type SpeechLocale = 'fr-BE' | 'fr-FR' | 'fr-CA' | 'fr-CH';

type RecognitionServiceLike =
  | string
  | {
      packageName?: string;
      name?: string;
    };

const speechModels = [
  {
    label: 'Android speech',
    value: 'android' as SpeechModel,
    logo: require('@/assets/images/logo/android.png'),
    speakText: 'modèle Android speech recognizer',
  },
  {
    label: 'Vosk',
    value: 'vosk' as SpeechModel,
    logo: require('@/assets/images/logo/vosk.png'),
    speakText: 'Le modèle Vosk est encore indisponible',
  },
  {
    label: 'Whisper',
    value: 'whisper' as SpeechModel,
    logo: require('@/assets/images/logo/whisper.png'),
    speakText: 'Le modèle Whisper est encore indisponible',
  },
];

const frenchVariants = [
  { label: 'Belgique', value: 'fr-BE' as SpeechLocale },
  { label: 'France', value: 'fr-FR' as SpeechLocale },
  { label: 'Canada', value: 'fr-CA' as SpeechLocale },
  { label: 'Suisse', value: 'fr-CH' as SpeechLocale },
];

export default function SettingsScreen() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [variantDropdownOpen, setVariantDropdownOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);

  const [selectedModel, setSelectedModel] = useState<SpeechModel>('android');
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [effectiveLocale, setEffectiveLocale] = useState<SpeechLocale>('fr-FR');

  const [speechModalVisible, setSpeechModalVisible] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(
    null
  );
  const [speechError, setSpeechError] = useState('');

  const [recognizedText, setRecognizedText] = useState('');
  const recognizedTextRef = useRef('');
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const awaitingConfirmationRef = useRef(false);
  const [validatedWords, setValidatedWords] = useState<string[]>([]);

  const [debugLoading, setDebugLoading] = useState(false);
  const [debugError, setDebugError] = useState('');
  const [defaultRecognitionService, setDefaultRecognitionService] =
    useState('');
  const [recognitionServices, setRecognitionServices] = useState<string[]>([]);
  const [supportedFrenchLocales, setSupportedFrenchLocales] = useState<
    string[]
  >([]);
  const [installedFrenchLocales, setInstalledFrenchLocales] = useState<
    string[]
  >([]);

  const updateRecognizedText = (value: string) => {
    recognizedTextRef.current = value;
    setRecognizedText(value);
  };

  const updateAwaitingConfirmation = (value: boolean) => {
    awaitingConfirmationRef.current = value;
    setAwaitingConfirmation(value);
  };

  const normalizeRecognitionService = (
    service: RecognitionServiceLike | undefined | null
  ) => {
    if (!service) return '';
    if (typeof service === 'string') return service;
    return service.packageName || service.name || '';
  };

  const getLocaleOptions = (servicePackage?: string) => ({
    androidRecognitionServicePackage: servicePackage || undefined,
  });

  useEffect(() => {
    const init = async () => {
      try {
        const savedModel = await AsyncStorage.getItem(MODEL_KEY);
        const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);

        if (
          savedModel === 'android' ||
          savedModel === 'vosk' ||
          savedModel === 'whisper'
        ) {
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
      } catch (e) {
        console.warn('Erreur init settings :', e);
      }
    };

    init();

    return () => {
      Speech.stop();
      ExpoSpeechRecognitionModule.stop();
      ExpoSpeechRecognitionModule.abort();
    };
  }, []);

  const askForConfirmation = (transcript: string) => {
    const cleanTranscript = transcript.trim();
    if (!cleanTranscript) return;
    if (awaitingConfirmationRef.current) return;

    setPendingTranscript(cleanTranscript);
    updateAwaitingConfirmation(true);

    ExpoSpeechRecognitionModule.stop();
    Speech.stop();
    Speech.speak('Est-ce correct ?', {
      language: 'fr-FR',
      pitch: 1,
      rate: 0.95,
    });
  };

  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
    setSpeechError('');
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);

    const finalTranscript = recognizedTextRef.current.trim();

    if (
      finalTranscript &&
      !awaitingConfirmationRef.current &&
      !pendingTranscript
    ) {
      askForConfirmation(finalTranscript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    setIsListening(false);
    setSpeechError(event.message || 'Erreur de reconnaissance vocale');
  });

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results?.[0]?.transcript?.trim() ?? '';
    if (!transcript) return;

    updateRecognizedText(transcript);

    if (awaitingConfirmationRef.current) return;

    if (event.isFinal) {
      askForConfirmation(transcript);
    }
  });

  const selectedSpeechModel =
    speechModels.find((item) => item.value === selectedModel) ?? speechModels[0];

  const selectedVariant =
    frenchVariants.find((item) => item.value === selectedLocale) ??
    frenchVariants[0];

  const progressText = useMemo(
    () => `${validatedWords.length}/3`,
    [validatedWords.length]
  );

  const resetSpeechTestState = () => {
    setIsListening(false);
    setSpeechError('');
    updateRecognizedText('');
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    setValidatedWords([]);
  };

  const closeSpeechModal = () => {
    ExpoSpeechRecognitionModule.stop();
    ExpoSpeechRecognitionModule.abort();
    Speech.stop();
    resetSpeechTestState();
    setSpeechModalVisible(false);
  };

  const loadSpeechDebugInfo = async () => {
    try {
      setDebugLoading(true);
      setDebugError('');

      const defaultServiceRaw =
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
      const defaultServicePackage = normalizeRecognitionService(defaultServiceRaw);
      setDefaultRecognitionService(defaultServicePackage || 'inconnu');

      const servicesRaw =
        ExpoSpeechRecognitionModule.getSpeechRecognitionServices?.() ?? [];
      const normalizedServices = Array.isArray(servicesRaw)
        ? servicesRaw
            .map((service) =>
              normalizeRecognitionService(service as RecognitionServiceLike)
            )
            .filter(Boolean)
        : [];
      setRecognitionServices(normalizedServices);

      const localesResult = await ExpoSpeechRecognitionModule.getSupportedLocales(
        getLocaleOptions(defaultServicePackage)
      );

      const locales = Array.isArray(localesResult?.locales)
        ? localesResult.locales
        : [];
      const installed = Array.isArray(localesResult?.installedLocales)
        ? localesResult.installedLocales
        : [];

      setSupportedFrenchLocales(
        locales.filter((locale: string) =>
          locale.toLowerCase().startsWith('fr')
        )
      );
      setInstalledFrenchLocales(
        installed.filter((locale: string) =>
          locale.toLowerCase().startsWith('fr')
        )
      );
    } catch (e: any) {
      setDebugError(
        e?.message ?? 'Impossible de récupérer les informations techniques'
      );
    } finally {
      setDebugLoading(false);
    }
  };

  const resolveSupportedLocale = async (
    locale: SpeechLocale
  ): Promise<SpeechLocale> => {
    try {
      const defaultServiceRaw =
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
      const defaultServicePackage = normalizeRecognitionService(defaultServiceRaw);

      const result = await ExpoSpeechRecognitionModule.getSupportedLocales(
        getLocaleOptions(defaultServicePackage)
      );

      const locales = Array.isArray(result?.locales) ? result.locales : [];

      if (locales.includes(locale)) {
        return locale;
      }

      if (locales.includes('fr-FR')) {
        return 'fr-FR';
      }

      return locale;
    } catch (e) {
      return 'fr-FR';
    }
  };

  const requestAndroidSpeechTest = async () => {
    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();

      setPermissionGranted(permission.granted);

      if (!permission.granted) {
        Alert.alert(
          'Permission refusée',
          "L'accès au microphone est nécessaire pour tester Android speech recognizer."
        );
        return;
      }

      const localeToUse = await resolveSupportedLocale(selectedLocale);
      setEffectiveLocale(localeToUse);

      if (localeToUse !== selectedLocale) {
        Alert.alert(
          'Variante indisponible',
          `La variante ${selectedLocale} n'est pas disponible sur cet appareil. Utilisation de ${localeToUse}.`
        );
      }

      resetSpeechTestState();
      setSpeechModalVisible(true);

      Speech.stop();
      Speech.speak(
        'Vous utilisez actuellement Android speech recognizer. Veuillez tester avant de continuer.',
        {
          language: 'fr-FR',
          pitch: 1,
          rate: 0.95,
        }
      );
    } catch (e) {
      Alert.alert(
        'Erreur',
        "Impossible de demander l'autorisation microphone."
      );
    }
  };

  const startSpeechTest = async () => {
    try {
      updateRecognizedText('');
      setPendingTranscript('');
      updateAwaitingConfirmation(false);
      setSpeechError('');

      const defaultServiceRaw =
        ExpoSpeechRecognitionModule.getDefaultRecognitionService?.();
      const defaultServicePackage = normalizeRecognitionService(defaultServiceRaw);

      ExpoSpeechRecognitionModule.start({
        lang: effectiveLocale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: false,
        androidRecognitionServicePackage: defaultServicePackage || undefined,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 3000,
        },
      });
    } catch (e) {
      setSpeechError('Impossible de démarrer la reconnaissance');
    }
  };

  const handleConfirmWord = () => {
    if (!pendingTranscript) return;

    setValidatedWords((prev) => {
      if (prev.length >= 3) return prev;
      return [...prev, pendingTranscript].slice(0, 3);
    });

    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    Speech.stop();
  };

  const handleRejectWord = async () => {
    setPendingTranscript('');
    updateAwaitingConfirmation(false);
    updateRecognizedText('');
    setSpeechError('');
    Speech.stop();
    await startSpeechTest();
  };

  const handleContinueAfterTest = () => {
    if (validatedWords.length < 3) return;

    ExpoSpeechRecognitionModule.stop();
    ExpoSpeechRecognitionModule.abort();
    Speech.stop();
    setSpeechModalVisible(false);

    Alert.alert(
      'Test validé',
      'Le test Android speech recognizer est terminé. Vous pouvez continuer.'
    );
  };

  const handleSelectVariant = async (locale: SpeechLocale) => {
    setSelectedLocale(locale);
    setVariantDropdownOpen(false);
    await AsyncStorage.setItem(LOCALE_KEY, locale);
  };

  const handleSelectModel = async (value: SpeechModel) => {
    const model =
      speechModels.find((m) => m.value === value) ?? speechModels[0];

    setDropdownOpen(false);

    if (value === 'vosk' || value === 'whisper') {
      Speech.stop();
      Speech.speak(model.speakText, {
        language: 'fr-FR',
        pitch: 1,
        rate: 0.95,
      });
      Alert.alert(
        'Modèle indisponible',
        `Le modèle ${model.label} est encore indisponible.`
      );
      return;
    }

    setSelectedModel(value);
    await AsyncStorage.setItem(MODEL_KEY, value);
    await requestAndroidSpeechTest();
  };

  return (
    <View
      style={[
        commonStyles.screenFull,
        commonStyles.settingsScreenBackground,
      ]}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView
        edges={['top']}
        style={commonStyles.settingsTopSafeArea}
      />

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
                <Text style={commonStyles.settingsLabel}>
                  Variante du français
                </Text>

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
                onPress={async () => {
                  const next = !debugOpen;
                  setDebugOpen(next);
                  if (next) {
                    await loadSpeechDebugInfo();
                  }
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
                  <View style={commonStyles.settingsDropdownItem}>
                    <Text style={commonStyles.settingsHelperText}>
                      Service utilisé :{' '}
                      <Text style={commonStyles.settingsHelperValue}>
                        {defaultRecognitionService || 'inconnu'}
                      </Text>
                    </Text>
                  </View>

                  <View style={commonStyles.settingsDropdownItem}>
                    <Text style={commonStyles.settingsHelperText}>
                      Services détectés :{' '}
                      <Text style={commonStyles.settingsHelperValue}>
                        {recognitionServices.length > 0
                          ? recognitionServices.join(', ')
                          : 'aucun'}
                      </Text>
                    </Text>
                  </View>

                  <View style={commonStyles.settingsDropdownItem}>
                    <Text style={commonStyles.settingsHelperText}>
                      Langues FR supportées :{' '}
                      <Text style={commonStyles.settingsHelperValue}>
                        {supportedFrenchLocales.length > 0
                          ? supportedFrenchLocales.join(', ')
                          : 'aucune'}
                      </Text>
                    </Text>
                  </View>

                  <View style={commonStyles.settingsDropdownItem}>
                    <Text style={commonStyles.settingsHelperText}>
                      Langues FR installées :{' '}
                      <Text style={commonStyles.settingsHelperValue}>
                        {installedFrenchLocales.length > 0
                          ? installedFrenchLocales.join(', ')
                          : 'aucune'}
                      </Text>
                    </Text>
                  </View>

                  {debugLoading ? (
                    <View style={commonStyles.settingsDropdownItem}>
                      <Text style={commonStyles.settingsDropdownItemText}>
                        Chargement...
                      </Text>
                    </View>
                  ) : null}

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
              Vous utilisez actuellement Android speech recognizer. Veuillez
              tester avant de continuer.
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
              Dernier mot reconnu :{' '}
              <Text style={commonStyles.settingsSpeechModalLineValue}>
                {recognizedText || 'Aucun pour le moment'}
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
                  Mot reconnu :{' '}
                  <Text style={commonStyles.settingsSpeechModalLineValue}>
                    {pendingTranscript || 'Aucun'}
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
                    <Text
                      style={commonStyles.settingsSpeechModalPrimaryButtonText}
                    >
                      Oui
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleRejectWord}
                    style={commonStyles.settingsSpeechModalNoButton}
                  >
                    <Text
                      style={commonStyles.settingsSpeechModalPrimaryButtonText}
                    >
                      Non
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={startSpeechTest}
                disabled={isListening || validatedWords.length >= 3}
                style={[
                  commonStyles.settingsSpeechModalTestButton,
                  (isListening || validatedWords.length >= 3) &&
                    commonStyles.settingsSpeechModalTestButtonDisabled,
                ]}
              >
                <Text
                  style={commonStyles.settingsSpeechModalPrimaryButtonText}
                >
                  {isListening ? 'Écoute en cours...' : 'Tester'}
                </Text>
              </Pressable>
            )}

            <Pressable
              disabled={validatedWords.length < 3}
              onPress={handleContinueAfterTest}
              style={[
                commonStyles.settingsSpeechModalContinueButton,
                validatedWords.length < 3 &&
                  commonStyles.settingsSpeechModalContinueButtonDisabled,
              ]}
            >
              <Text style={commonStyles.settingsSpeechModalPrimaryButtonText}>
                Continuer
              </Text>
            </Pressable>

            <Pressable
              onPress={closeSpeechModal}
              style={commonStyles.settingsSpeechModalQuitButton}
            >
              <Text style={commonStyles.settingsSpeechModalQuitButtonText}>
                Quitter
              </Text>
            </Pressable>

            {validatedWords.length >= 3 && (
              <Text style={commonStyles.settingsSpeechModalSuccessText}>
                Test validé. Vous pouvez continuer.
              </Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}