import AndroidSpeechTestModal from '@/components/AndroidSpeechTestModal';
import Header from '@/components/Header';
import LearningModal from '@/components/LearningModal';
import VoskTestModal from '@/components/VoskTestModal';
import { LOCALE_KEY, MODEL_KEY, VOICE_COMMANDS_KEY } from '@/constants/storage';
import { getCachedPreferredModel, setCachedPreferredModel, useVoskModel } from '@/hooks/useVoskModel';
import { colors, commonStyles } from '@/styles/common';
import { SpeechLocale, SpeechModel, StoredVoiceCommands } from '@/types/speech';
import { say } from '@/utils/speech';
import { Ionicons } from '@expo/vector-icons';
import {
  ExpoSpeechRecognitionModule,
} from '@jamsch/expo-speech-recognition';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type CommandScreen = 'home' | 'recipe' | 'recipe-steps';

type RecognitionServiceLike =
  | string
  | { packageName?: string; name?: string };

type VoiceCommandConfig = {
  id: string;
  label: string;
  screen: CommandScreen;
};

// ce sont les options proposées dans le dropdown de sélection du modèle de reconnaissance vocale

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
  { id: 'home_settings', label: 'Paramètre', screen: 'home' },
  { id: 'home_help', label: 'Ouvrir aide', screen: 'home' },
  { id: 'home_close_help', label: 'Fermer l\'aide', screen: 'home' },

  { id: 'recipe_down', label: 'Scroller vers le bas', screen: 'recipe' },
  { id: 'recipe_up', label: 'Scroller vers le haut', screen: 'recipe' },
  { id: 'recipe_steps', label: 'Lancer les étapes', screen: 'recipe' },
  { id: 'recipe_settings', label: 'Paramètre', screen: 'recipe' },
  { id: 'recipe_home', label: 'Accueil', screen: 'recipe' },
  { id: 'recipe_help', label: 'Ouvrir aide', screen: 'recipe' },
  { id: 'recipe_close_help', label: 'Fermer l\'aide', screen: 'recipe' },

  { id: 'steps_next', label: 'Étape suivante', screen: 'recipe-steps' },
  { id: 'steps_previous', label: 'Étape précédente', screen: 'recipe-steps' },
  { id: 'steps_repeat', label: 'Répéter', screen: 'recipe-steps' },
  { id: 'steps_ingredients', label: 'Ouvrir ingrédients', screen: 'recipe-steps' },
  { id: 'steps_utensils', label: 'Ouvrir ustensiles', screen: 'recipe-steps' },
  { id: 'steps_help', label: 'Ouvrir aide', screen: 'recipe-steps' },
  { id: 'steps_close_ingredients', label: 'Fermer ingrédients', screen: 'recipe-steps' },
  { id: 'steps_close_utensils', label: 'Fermer ustensiles', screen: 'recipe-steps' },
  { id: 'steps_close_help', label: 'Fermer aide', screen: 'recipe-steps' },
  { id: 'steps_home', label: 'Accueil', screen: 'recipe-steps' },
  { id: 'steps_settings', label: 'Paramètre', screen: 'recipe-steps' },
];

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={commonStyles.settingsDropdownItem}>
    <Text style={commonStyles.settingsHelperText}>
      {label} : <Text style={commonStyles.settingsHelperValue}>{value}</Text>
    </Text>
  </View>
);

// écran de paramètres de l'app : choix du modèle de reconnaissance vocale, test des fonctionnalités, gestion des commandes vocales personnalisées

export default function SettingsScreen() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [variantDropdownOpen, setVariantDropdownOpen] = useState(false);
  const [debugOpen, setDebugOpen] = useState(false);
  const [modelInfoOpen, setModelInfoOpen] = useState(false);

  const [selectedModel, setSelectedModel] = useState<SpeechModel>(getCachedPreferredModel);
  const [selectedLocale, setSelectedLocale] = useState<SpeechLocale>('fr-BE');
  const [effectiveLocale, setEffectiveLocale] = useState<SpeechLocale>('fr-FR');

  const [speechModalVisible, setSpeechModalVisible] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  const [debugLoading, setDebugLoading] = useState(false);
  const [debugError, setDebugError] = useState('');
  const [defaultRecognitionService, setDefaultRecognitionService] = useState('');
  const [recognitionServices, setRecognitionServices] = useState<string[]>([]);
  const [supportedFrenchLocales, setSupportedFrenchLocales] = useState<string[]>([]);
  const [installedFrenchLocales, setInstalledFrenchLocales] = useState<string[]>([]);

  const [voskTestModalVisible, setVoskTestModalVisible] = useState(false);

  const [selectedCommandScreen, setSelectedCommandScreen] =
    useState<CommandScreen>('recipe-steps');
  const [commandStore, setCommandStore] = useState<StoredVoiceCommands>({});
  const [learningModalVisible, setLearningModalVisible] = useState(false);
  const [selectedCommandConfig, setSelectedCommandConfig] =
    useState<VoiceCommandConfig | null>(null);

  const vosk = useVoskModel();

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
    console.log('[Settings] mount — vosk.status=', vosk.status, 'vosk.isListening=', vosk.isListening);
    (async () => {
      try {
        const savedModel = await AsyncStorage.getItem(MODEL_KEY);
        const savedLocale = await AsyncStorage.getItem(LOCALE_KEY);
        const savedCommands = await AsyncStorage.getItem(VOICE_COMMANDS_KEY);
        console.log('[Settings] AsyncStorage — model=', savedModel, 'locale=', savedLocale);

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
        console.warn('[Settings] Erreur init settings :', e);
      }
    })();

    return () => {
      console.log('[Settings] unmount');
      Speech.stop();
    };
  }, []);

  useEffect(() => {
    console.log('[Settings] vosk.status changed →', vosk.status, '| error=', vosk.error, '| modelPath=', vosk.modelPath);
  }, [vosk.status]);

  useEffect(() => {
    console.log('[Settings] vosk.isListening changed →', vosk.isListening);
  }, [vosk.isListening]);

  useEffect(() => {
    setEffectiveLocale(selectedLocale);
  }, [selectedLocale]);

  const selectedSpeechModel =
    speechModels.find((i) => i.value === selectedModel) ?? speechModels[0];

  const selectedVariant =
    frenchVariants.find((i) => i.value === selectedLocale) ?? frenchVariants[0];

  const visibleCommands = commandConfigs.filter(
    (item) => item.screen === selectedCommandScreen,
  );

  const saveCommandStore = async (nextStore: StoredVoiceCommands) => {
    setCommandStore(nextStore);
    await AsyncStorage.setItem(VOICE_COMMANDS_KEY, JSON.stringify(nextStore));
  };

  const deleteCustomWord = async (commandId: string, word: string) => {
    const current = commandStore[commandId] ?? [];
    const updated = current.filter((w) => w !== word);
    const nextStore = { ...commandStore, [commandId]: updated };
    await saveCommandStore(nextStore);
  };

  // pourrait vérifier les locales installées et basculer sur fr-FR si la locale choisie est absente
  const resolveSupportedLocale = async (locale: SpeechLocale): Promise<SpeechLocale> => locale;

  const requestAndroidSpeechTest = async () => {
    console.log('[Settings] requestAndroidSpeechTest — selectedLocale=', selectedLocale);
    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      console.log('[Settings] permission granted=', permission.granted);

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
      console.log('[Settings] effectiveLocale set to:', localeToUse);

      if (localeToUse !== selectedLocale) {
        say(`Variante ${selectedLocale} indisponible. Utilisation de ${localeToUse}.`);
        Alert.alert('Variante indisponible', `Utilisation de ${localeToUse}.`);
      }

      setSpeechModalVisible(true);
      say('Test Android speech recognizer. Appuyez sur Tester pour commencer.');
    } catch (e) {
      console.error('[Settings] requestAndroidSpeechTest error:', e);
      say('Impossible de démarrer le test.');
      Alert.alert('Erreur', "Impossible de demander l'autorisation.");
    }
  };

  const checkMicPermission = async () => {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      setPermissionGranted(permission.granted);
    } catch (e) {
      console.error('[Settings] checkMicPermission error:', e);
    }
  };

  const releaseMic = () => {
    try { ExpoSpeechRecognitionModule.abort(); } catch {}
    try { ExpoSpeechRecognitionModule.stop(); } catch {}
    setPermissionGranted(null);
  };

  const openVoskTest = () => {
    console.log('[Settings] openVoskTest — vosk.status=', vosk.status, 'isListening=', vosk.isListening);
    setVoskTestModalVisible(true);
    say('Test Vosk. Appuyez sur Écouter pour commencer.');
  };

  const openLearningModal = async (config: VoiceCommandConfig) => {
    console.log('[Settings] openLearningModal — config=', config.id, 'selectedLocale=', selectedLocale);
    try {
      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      console.log('[Settings] openLearningModal permission granted=', permission.granted);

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
      console.log('[Settings] openLearningModal effectiveLocale=', localeToUse);
      setSelectedCommandConfig(config);
      setLearningModalVisible(true);
    } catch (e) {
      console.error('[Settings] openLearningModal error:', e);
      Alert.alert('Erreur', "Impossible d'ouvrir l'apprentissage.");
    }
  };

  const handleSelectModel = async (value: SpeechModel) => {
    console.log('[Settings] handleSelectModel →', value, '| current vosk.status=', vosk.status);
    // mise à jour synchrone du cache : les écrans qui montent avant AsyncStorage lisent la bonne valeur
    setCachedPreferredModel(value);
    setDropdownOpen(false);
    setSelectedModel(value);
    await AsyncStorage.setItem(MODEL_KEY, value);
    setModelInfoOpen(false);

    if (value === 'android') {
      say('Modèle Android Speech Recognizer sélectionné.');
    } else if (value === 'vosk') {
      say('Modèle Vosk sélectionné.');
      console.log('[Settings] calling vosk.load() after model selection');
      vosk.load();
    }
  };

  const handleSelectVariant = async (locale: SpeechLocale) => {
    setSelectedLocale(locale);
    setVariantDropdownOpen(false);
    await AsyncStorage.setItem(LOCALE_KEY, locale);
  };

  // récupère les informations sur les services Android de reconnaissance disponibles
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
                  color={colors.settingsText}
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
                    color={colors.settingsText}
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
                  color={colors.settingsText}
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

                  {permissionGranted === null ? (
                    <Pressable
                      onPress={checkMicPermission}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Vérifier micro
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={releaseMic}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Décharger micro
                      </Text>
                    </Pressable>
                  )}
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
                        {vosk.status === 'error' ? 'Réessayer' : 'Charger le modèle'}
                      </Text>
                    </Pressable>
                  )}

                  {vosk.status === 'loading' && (
                    <Pressable
                      disabled
                      style={[commonStyles.settingsDropdownButton, commonStyles.settingsSpeechModalTestButtonDisabled]}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Chargement…
                      </Text>
                    </Pressable>
                  )}

                  {vosk.status === 'ready' && (
                    <Pressable
                      onPress={() => vosk.unload()}
                      style={commonStyles.settingsDropdownButton}
                    >
                      <Text style={commonStyles.settingsDropdownButtonText}>
                        Décharger le modèle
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
                    disabled={permissionGranted !== true}
                    style={[
                      commonStyles.settingsSpeechModalTestButton,
                      permissionGranted !== true &&
                        commonStyles.settingsSpeechModalTestButtonDisabled,
                    ]}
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
                    color={colors.settingsText}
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
                style={commonStyles.settingsCommandScreensScroll}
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

              <View style={commonStyles.settingsCommandsListContainer}>
                {visibleCommands.map((config) => {
                  const customCommands = commandStore[config.id] ?? [];

                  return (
                    <View
                      key={config.id}
                      style={commonStyles.settingsCommandCard}
                    >
                      <View style={commonStyles.settingsCommandCardHeader}>
                        <View style={commonStyles.settingsCommandCardBody}>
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
                          <Ionicons name="add" size={18} color={colors.white} />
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
                              <Pressable
                                onPress={() => deleteCustomWord(config.id, word)}
                                hitSlop={8}
                              >
                                <Ionicons name="close" size={14} color={colors.settingsMuted} />
                              </Pressable>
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

      <AndroidSpeechTestModal
        visible={speechModalVisible}
        onClose={() => setSpeechModalVisible(false)}
        selectedLocale={selectedLocale}
        effectiveLocale={effectiveLocale}
        permissionGranted={permissionGranted}
      />

      <VoskTestModal
        visible={voskTestModalVisible}
        onClose={() => setVoskTestModalVisible(false)}
      />

      <LearningModal
        visible={learningModalVisible}
        onClose={() => {
          setLearningModalVisible(false);
          setSelectedCommandConfig(null);
        }}
        commandConfig={selectedCommandConfig}
        effectiveLocale={effectiveLocale}
        commandStore={commandStore}
        onSaved={saveCommandStore}
      />
    </View>
  );
}
