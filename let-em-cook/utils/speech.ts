import * as Speech from 'expo-speech';

export const say = (text: string) => {
  Speech.stop();
  Speech.speak(text, { language: 'fr-FR', pitch: 1, rate: 0.95 });
};
