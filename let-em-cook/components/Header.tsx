import { colors, commonStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, View } from 'react-native';

type HeaderRightIcon = 'settings' | 'back' | 'back-settings';

type HeaderProps = {
  rightIcon: HeaderRightIcon;
};

export default function Header({ rightIcon }: HeaderProps) {
  const handleLogoPress = () => {
    router.push('/');
  };

  const handleBackPress = () => {
    router.back();
  };

  const handleSettingsPress = () => {
    router.push('/settings');
  };

  const renderLeft = () => (
    <Pressable
      onPress={handleLogoPress}
      style={commonStyles.headerLogoButton}
    >
      <Image
        source={require('@/assets/images/logo/letemcook.png')}
        style={commonStyles.headerLogo}
        resizeMode="contain"
      />
    </Pressable>
  );

  const renderCenter = () => {
    if (rightIcon === 'back-settings') {
      return (
        <Pressable
          onPress={handleBackPress}
          style={commonStyles.headerIconButton}
        >
          <Ionicons
            name="arrow-back"
            size={26}
            color={colors.headerIcon}
          />
        </Pressable>
      );
    }

    return <View style={commonStyles.headerPlaceholder} />;
  };

  const renderRight = () => {
    if (rightIcon === 'settings') {
      return (
        <Pressable
          onPress={handleSettingsPress}
          style={commonStyles.headerIconButton}
        >
          <Ionicons
            name="settings-outline"
            size={26}
            color={colors.headerIcon}
          />
        </Pressable>
      );
    }

    if (rightIcon === 'back') {
      return (
        <Pressable
          onPress={handleBackPress}
          style={commonStyles.headerIconButton}
        >
          <Ionicons
            name="arrow-back"
            size={26}
            color={colors.headerIcon}
          />
        </Pressable>
      );
    }

    if (rightIcon === 'back-settings') {
      return (
        <Pressable
          onPress={handleSettingsPress}
          style={commonStyles.headerIconButton}
        >
          <Ionicons
            name="settings-outline"
            size={26}
            color={colors.headerIcon}
          />
        </Pressable>
      );
    }

    return <View style={commonStyles.headerPlaceholder} />;
  };

  return (
    <View style={commonStyles.headerContainer}>
      <View style={commonStyles.headerSide}>{renderLeft()}</View>
      <View style={commonStyles.headerCenter}>{renderCenter()}</View>
      <View style={commonStyles.headerSide}>{renderRight()}</View>
    </View>
  );
}