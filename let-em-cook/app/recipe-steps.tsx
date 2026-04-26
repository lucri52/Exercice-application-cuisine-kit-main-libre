import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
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
    AppState,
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

const STEP_KEY_PREFIX = 'recipe_step_';
const { width } = Dimensions.get('window');

const CARD_WIDTH = width - 64;
const CARD_SPACING = 16;
const SIDE_PADDING = (width - CARD_WIDTH) / 2;
const FINISH_REDIRECT_DELAY = 7000;

type ModalType = 'ingredients' | 'utensils' | null;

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

  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [modalType, setModalType] = useState<ModalType>(null);

  const dish = dishes.find((item) => item.id === id);

  const cards: RecipeCard[] = useMemo(() => {
    if (!dish) return [];

    return [
      {
        type: 'intro',
        text: 'Vous allez suivre la recette. Êtes-vous prêt ? Si oui, slidez vers la gauche pour commencer !',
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

  const clearRedirectTimeout = useCallback(() => {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }
  }, []);

  const stopEverything = useCallback(() => {
    clearRedirectTimeout();
    Speech.stop();
  }, [clearRedirectTimeout]);

  const speakText = useCallback((text: string) => {
    Speech.stop();
    Speech.speak(text, {
      language: 'fr-FR',
      pitch: 1,
      rate: 0.95,
    });
  }, []);

  const resumeCurrentCardSpeech = useCallback(() => {
    if (modalType !== null) return;
    if (!cards.length) return;

    const currentCard = cards[currentCardIndex];
    if (!currentCard) return;

    clearRedirectTimeout();
    speakText(currentCard.text);

    if (currentCard.type === 'finish') {
      redirectTimeoutRef.current = setTimeout(() => {
        Speech.stop();
        router.replace('/');
      }, FINISH_REDIRECT_DELAY);
    }
  }, [modalType, cards, currentCardIndex, clearRedirectTimeout, speakText]);

  const closeModalAndResumeStep = useCallback(() => {
    setModalType(null);

    setTimeout(() => {
      resumeCurrentCardSpeech();
    }, 150);
  }, [resumeCurrentCardSpeech]);

  useEffect(() => {
    return () => {
      stopEverything();
    };
  }, [stopEverything]);

  useFocusEffect(
    useCallback(() => {
      if (shouldResumeOnFocusRef.current) {
        shouldResumeOnFocusRef.current = false;

        setTimeout(() => {
          resumeCurrentCardSpeech();
        }, 200);
      }

      return () => {
        stopEverything();
      };
    }, [resumeCurrentCardSpeech, stopEverything])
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
        setCurrentCardIndex(0);
        return;
      }

      if (startAtIntro === 'true') {
        try {
          await AsyncStorage.removeItem(`${STEP_KEY_PREFIX}${id}`);
        } catch (e) {
          console.warn('Erreur reset progression recette :', e);
        }

        setCurrentCardIndex(0);

        requestAnimationFrame(() => {
          flatListRef.current?.scrollToIndex({
            index: 0,
            animated: false,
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
            const restoredIndex = parsed + 1;
            setCurrentCardIndex(restoredIndex);

            requestAnimationFrame(() => {
              flatListRef.current?.scrollToIndex({
                index: restoredIndex,
                animated: false,
              });
            });

            shouldResumeOnFocusRef.current = false;
            return;
          }
        }

        setCurrentCardIndex(0);
        shouldResumeOnFocusRef.current = false;
      } catch (e) {
        console.warn('Erreur chargement progression recette :', e);
        setCurrentCardIndex(0);
        shouldResumeOnFocusRef.current = false;
      }
    };

    initScreen();
  }, [id, dish, startAtIntro]);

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
    const index = Math.round(offsetX / (CARD_WIDTH + CARD_SPACING));
    setCurrentCardIndex(index);
  };

  const speakModalContent = () => {
    if (!dish) return;

    const list =
      modalType === 'ingredients'
        ? dish.ingredients
        : modalType === 'utensils'
        ? dish.utensils
        : [];

    if (!list.length) return;

    speakText(list.join('. '));
  };

  const totalCards = cards.length;

  if (!dish) {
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

  const modalTitle =
    modalType === 'ingredients'
      ? 'Ingrédients'
      : modalType === 'utensils'
      ? 'Ustensiles'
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
            snapToInterval={CARD_WIDTH + CARD_SPACING}
            decelerationRate="fast"
            bounces={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            contentContainerStyle={{ paddingHorizontal: SIDE_PADDING }}
            getItemLayout={(_, index) => ({
              length: CARD_WIDTH + CARD_SPACING,
              offset: (CARD_WIDTH + CARD_SPACING) * index,
              index,
            })}
            renderItem={({ item, index }) => {
              const isIntro = item.type === 'intro';
              const isFinish = item.type === 'finish';

              return (
                <View
                  style={{
                    width: CARD_WIDTH,
                    marginRight: CARD_SPACING,
                    backgroundColor: '#F6EEE3',
                    borderRadius: 18,
                    padding: 24,
                    justifyContent: 'center',
                    minHeight: 360,
                  }}
                >
                  {isIntro && (
                    <Image
                      source={dish.image}
                      style={{
                        width: '100%',
                        height: 180,
                        borderRadius: 12,
                        marginBottom: 20,
                      }}
                      resizeMode="cover"
                    />
                  )}

                  <Text
                    style={{
                      fontSize: 24,
                      fontWeight: '700',
                      color: '#3D2B1F',
                      textAlign: 'center',
                      marginBottom: 16,
                    }}
                  >
                    {isIntro
                      ? 'Vous allez suivre la recette'
                      : isFinish
                      ? 'Recette terminée'
                      : `Étape ${index}`}
                  </Text>

                  <Text
                    style={{
                      fontSize: 18,
                      color: '#4A382C',
                      lineHeight: 28,
                      textAlign: 'center',
                    }}
                  >
                    {item.text}
                  </Text>
                </View>
              );
            }}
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
            }}
          >
            <Pressable
              onPress={() => {
                stopEverything();
                setModalType('utensils');
              }}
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
              onPress={() => {
                stopEverything();
                setModalType('ingredients');
              }}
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
        </View>

        <Modal
          visible={modalType !== null}
          transparent
          animationType="fade"
          onRequestClose={closeModalAndResumeStep}
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              paddingHorizontal: 24,
            }}
          >
            <Pressable
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                backgroundColor: 'rgba(0,0,0,0.35)',
              }}
              onPress={closeModalAndResumeStep}
            />

            <View style={{ justifyContent: 'center' }}>
              <Pressable
                style={{
                  backgroundColor: '#FFF8F0',
                  borderRadius: 18,
                  padding: 20,
                }}
                onPress={() => {}}
              >
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: '700',
                    color: '#3D2B1F',
                    marginBottom: 16,
                  }}
                >
                  {modalTitle}
                </Text>

                {modalList.map((item, index) => (
                  <Text
                    key={index}
                    style={{
                      fontSize: 16,
                      color: '#4A382C',
                      marginBottom: 8,
                      lineHeight: 24,
                    }}
                  >
                    • {item}
                  </Text>
                ))}

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginTop: 20,
                  }}
                >
                  <Pressable
                    onPress={closeModalAndResumeStep}
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      backgroundColor: '#E6DED2',
                    }}
                  >
                    <Text
                      style={{
                        color: '#3D2B1F',
                        fontWeight: '600',
                      }}
                    >
                      Fermer
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={speakModalContent}
                    style={{
                      backgroundColor: '#9BE27A',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Ionicons
                      name="play"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontWeight: '700',
                      }}
                    >
                      Play
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}