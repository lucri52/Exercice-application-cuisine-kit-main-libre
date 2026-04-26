// @/styles/common.ts
import { StyleSheet } from 'react-native';

export const colors = {
  // Home
  homeBgLight: '#F4EBDD',
  homeBgDark: '#66752E',
  titleLight: '#F8F3EA',
  dotInactive: 'rgba(244, 235, 221, 0.45)',
  dotActive: '#F4EBDD',
  labelBg: '#F4EBDD',
  labelText: '#3D2B1F',

  // Recipe
  recipeBg: '#E0D5C5',
  recipeCardBg: '#F6EEE3',
  recipeTitle: '#3D2B1F',
  recipeText: '#4A382C',
  playGreen: '#9BE27A',
  white: '#FFFFFF',

  // Settings
  settingsBg: '#F2EDE4',
  settingsCardBg: '#FFF8F0',
  settingsDropdownBg: '#F7F1E8',
  settingsText: '#3D2B1F',
  settingsMuted: '#8C7B6B',
  settingsPressed: '#3B82F6',

  headerBg: "#9A8C98",
  headerIcon: '#3D2B1F',
};

export const commonStyles = StyleSheet.create({
  // GÉNÉRIQUES
  screenFull: {
    flex: 1,
  },

  // HOME / index.tsx
  homeTopSafeArea: {
    backgroundColor: colors.homeBgLight,
  },
  homeScreenBackground: {
    backgroundColor: colors.homeBgLight,
  },
  homeContainerBackground: {
    flex: 1,
    backgroundColor: colors.homeBgDark,
  },
  homeTitleSection: {
    alignItems: 'center',
    paddingTop: 14,
  },
  homeTitle: {
    fontSize: 34,
    color: colors.titleLight,
    fontWeight: '500',
  },
  homeMainSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 100,
  },
  carouselCardWrapper: {
    width: 240,
    marginRight: 16,
  },
  carouselLastCardWrapper: {
    marginRight: 0,
  },
  carouselImage: {
    width: 240,
    height: 400,
    borderRadius: 6,
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    marginBottom: 16,
  },
  paginationDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: colors.dotInactive,
    marginHorizontal: 5,
  },
  paginationDotActive: {
    width: 22,
    backgroundColor: colors.dotActive,
  },
  homeLabelBox: {
    backgroundColor: colors.labelBg,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minWidth: 240,
    maxWidth: 290,
    alignItems: 'center',
    borderRadius: 8,
  },
  homeLabelText: {
    color: colors.labelText,
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '500',
  },

  // RECIPE / recipe.tsx
  recipeScreenBackground: {
    backgroundColor: colors.recipeBg,
  },
  recipeTopSafeArea: {
    backgroundColor: colors.recipeBg,
  },
  recipeContainer: {
    flex: 1,
    backgroundColor: colors.recipeBg,
  },
  recipeNotFoundContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  recipeScrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  recipeHeroImage: {
    width: '100%',
    height: 240,
    borderRadius: 14,
    marginTop: 8,
    marginBottom: 20,
  },
  recipeTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.recipeTitle,
    marginBottom: 20,
  },
  recipeSectionCard: {
    marginBottom: 24,
    backgroundColor: colors.recipeCardBg,
    borderRadius: 14,
    padding: 16,
  },
  recipeSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.recipeTitle,
    marginBottom: 12,
  },
  recipeListItem: {
    fontSize: 16,
    color: colors.recipeText,
    marginBottom: 8,
    lineHeight: 24,
  },
  recipeStepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  recipePlayButton: {
    backgroundColor: colors.playGreen,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recipePlayButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
  },

   // SETTINGS / settings.tsx
  settingsScreenBackground: {
    backgroundColor: colors.settingsBg,
  },
  settingsTopSafeArea: {
    backgroundColor: colors.settingsBg,
  },
  settingsContainer: {
    flex: 1,
    backgroundColor: colors.settingsBg,
  },
  settingsContent: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  settingsTitle: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.settingsText,
    marginBottom: 32,
  },
  settingsCard: {
    backgroundColor: colors.settingsCardBg,
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },
  settingsLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.settingsText,
    marginBottom: 10,
  },
  settingsDropdownButton: {
    backgroundColor: colors.settingsDropdownBg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingsDropdownSelectedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settingsDropdownButtonText: {
    fontSize: 18,
    color: colors.settingsText,
    fontWeight: '500',
  },
  settingsDropdownList: {
    marginTop: 10,
    gap: 8,
  },
  settingsDropdownItem: {
    backgroundColor: colors.settingsDropdownBg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  settingsDropdownItemPressed: {
    backgroundColor: colors.settingsPressed,
  },
  settingsDropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settingsDropdownLogo: {
    width: 45,
    height: 45,
  },
  settingsDropdownItemText: {
    fontSize: 16,
    color: colors.settingsText,
    fontWeight: '500',
  },
  settingsDropdownItemTextPressed: {
    color: colors.white,
  },
  settingsHelperText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.settingsMuted,
  },
  settingsHelperValue: {
    fontWeight: '600',
    color: colors.settingsText,
  },

  headerContainer: {
    height: 64,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.headerBg,
  },
  headerSide: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPlaceholder: {
    width: 52,
    height: 52,
  },

  headerLogoButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    width: 45,
    height: 50,
  },
});