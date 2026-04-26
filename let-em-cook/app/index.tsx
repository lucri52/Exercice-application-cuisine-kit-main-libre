import { dishes } from '@/assets/data/dishes';
import Header from '@/components/Header';
import { commonStyles } from '@/styles/common';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const CARD_WIDTH = 240;
const SPACING = 16;
const SIDE_PADDING = (width - CARD_WIDTH) / 2;

export default function HomeScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const hasMountedRef = useRef(false);

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (CARD_WIDTH + SPACING));
    setCurrentIndex(index);
  };

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const currentDish = dishes[currentIndex];
    if (!currentDish) return;

    Speech.stop();
    Speech.speak(currentDish.title, {
      language: 'fr-FR',
      pitch: 1,
      rate: 0.95,
    });
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const currentDish = dishes[currentIndex];

  return (
    <View
      style={[commonStyles.screenFull, commonStyles.homeScreenBackground]}
    >
      <SafeAreaView
        edges={['top']}
        style={commonStyles.homeTopSafeArea}
      />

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
            snapToInterval={CARD_WIDTH + SPACING}
            decelerationRate="fast"
            bounces={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            contentContainerStyle={{
              paddingHorizontal: SIDE_PADDING,
            }}
            renderItem={({ item, index }) => {
              const isLast = index === dishes.length - 1;

              return (
                <View
                  style={[
                    commonStyles.carouselCardWrapper,
                    isLast && commonStyles.carouselLastCardWrapper,
                  ]}
                >
                  <Image
                    source={item.image}
                    style={commonStyles.carouselImage}
                    resizeMode="cover"
                  />
                </View>
              );
            }}
          />

          <View style={commonStyles.paginationContainer}>
            {dishes.map((_, index) => (
              <View
                key={index}
                style={[
                  commonStyles.paginationDot,
                  index === currentIndex &&
                    commonStyles.paginationDotActive,
                ]}
              />
            ))}
          </View>

          <Pressable
            style={commonStyles.homeLabelBox}
            onPress={() => {
              if (!currentDish) return;

              Speech.stop();

              router.push({
                pathname: '/recipe',
                params: { id: currentDish.id },
              });
            }}
          >
            <Text style={commonStyles.homeLabelText}>
              {currentDish?.title}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}