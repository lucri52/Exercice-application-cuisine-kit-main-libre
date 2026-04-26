import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MODEL_KEY = 'speech_model';

const speechModels = [
  {
    label: 'Android speech',
    value: 'android',
    logo: require('@/assets/images/logo/android.png'),
    speakText: 'modèle Android speech recognizer',
  },
  {
    label: 'Vosk',
    value: 'vosk',
    logo: require('@/assets/images/logo/vosk.png'),
    speakText: 'modèle vosque',
  },
  {
    label: 'Whisper',
    value: 'whisper',
    logo: require('@/assets/images/logo/whisper.png'),
    speakText: 'modèle Whisper',
  },
];

export default function SettingsScreen() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedModel, setSelectedModel] =
    useState<'android' | 'vosk' | 'whisper'>('android');

  useEffect(() => {
    const init = async () => {
      try {
        const savedModel = await AsyncStorage.getItem(MODEL_KEY);
        if (
          savedModel === 'android' ||
          savedModel === 'vosk' ||
          savedModel === 'whisper'
        ) {
          setSelectedModel(savedModel);
        }
      } catch (e) {
        console.warn('Erreur init settings :', e);
      }
    };

    init();

    return () => {
      Speech.stop();
    };
  }, []);

  const handleSelectModel = async (
    value: 'android' | 'vosk' | 'whisper'
  ) => {
    const model =
      speechModels.find((m) => m.value === value) ?? speechModels[0];

    setSelectedModel(value);
    setDropdownOpen(false);
    await AsyncStorage.setItem(MODEL_KEY, value);

    Speech.stop();
    Speech.speak(model.speakText, {
      language: 'fr-FR',
      pitch: 1,
      rate: 0.95,
    });
  };

  const selectedSpeechModel =
    speechModels.find((item) => item.value === selectedModel) ??
    speechModels[0];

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
                      onPress={async () => {
                        await handleSelectModel(
                          item.value as 'android' | 'vosk' | 'whisper'
                        );
                      }}
                      style={({ pressed }) => [
                        commonStyles.settingsDropdownItem,
                        (pressed || isSelected) &&
                          commonStyles.settingsDropdownItemPressed,
                      ]}
                    >
                      {({ pressed }) => {
                        const active = pressed || isSelected;

                        return (
                          <View
                            style={
                              commonStyles.settingsDropdownItemLeft
                            }
                          >
                            <Image
                              source={item.logo}
                              style={commonStyles.settingsDropdownLogo}
                              resizeMode="contain"
                            />
                            <Text
                              style={[
                                commonStyles.settingsDropdownItemText,
                                active &&
                                  commonStyles.settingsDropdownItemTextPressed,
                              ]}
                            >
                              {item.label}
                            </Text>
                          </View>
                        );
                      }}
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
        </View>
      </View>
    </View>
  );
}