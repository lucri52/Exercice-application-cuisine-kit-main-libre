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

  // Header
  headerBg: '#9A8C98',
  headerIcon: '#3D2B1F',

  // Shared
  mutedBrown: '#5C4033',
  helpButtonBg: '#E9DCCF',
  helpModalBg: '#FFF8F2',
  stepsDotInactiveColor: '#CBBEAF',
  stepModalCloseButtonBg: '#E6DED2',
};

export const commonStyles = StyleSheet.create({
  // GENERIQUES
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
  homeHelpButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.helpButtonBg,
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
  recipeHelpButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.helpButtonBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  settingsScroll: {
    flex: 1,
  },
  settingsScrollContent: {
    paddingBottom: 120,
  },
  settingsSection: {
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FDF7F0',
    borderWidth: 1,
    borderColor: '#E1D2C3',
  },
  settingsSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.recipeTitle,
    marginBottom: 8,
  },
  settingsDebugBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FFF9F3',
    borderWidth: 1,
    borderColor: '#E1D2C3',
  },
  settingsCommandScreenChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D3BDA6',
    marginRight: 8,
    backgroundColor: colors.white,
  },
  settingsCommandScreenChipActive: {
    backgroundColor: '#C87A3A',
    borderColor: '#C87A3A',
  },
  settingsCommandScreenChipText: {
    fontSize: 13,
    color: colors.recipeTitle,
    fontWeight: '500',
  },
  settingsCommandScreenChipTextActive: {
    color: colors.white,
  },
  settingsCommandScreensScroll: {
    marginTop: 12,
  },
  settingsCommandsListContainer: {
    marginTop: 14,
  },
  settingsCommandCard: {
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E1D2C3',
  },
  settingsCommandCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsCommandCardBody: {
    flex: 1,
  },
  settingsCommandTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.recipeTitle,
  },
  settingsCommandSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.settingsMuted,
  },
  settingsCommandAddButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#C87A3A',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  settingsCommandWordsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 6,
  },
  settingsCommandWordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#F3E0CF',
  },
  settingsCommandWordChipText: {
    fontSize: 12,
    color: colors.recipeTitle,
  },
  modelHelperText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.settingsMuted,
    lineHeight: 18,
  },
  modelHelperValue: {
    fontWeight: '600',
    color: colors.recipeTitle,
  },

  // HEADER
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

  // SHARED — voice status (home + recipe)
  voiceInfoRow: {
    marginTop: 10,
    alignItems: 'center',
  },
  voiceInfoSmallRow: {
    marginTop: 6,
    alignItems: 'center',
  },
  voiceInfoLabel: {
    color: colors.mutedBrown,
    fontSize: 13,
  },
  helpButtonWrapper: {
    marginTop: 8,
    alignItems: 'center',
  },
  helpButtonText: {
    color: colors.mutedBrown,
    fontSize: 12,
    fontWeight: '600',
  },
  recognizedWrapper: {
    marginTop: 12,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  recognizedText: {
    color: colors.mutedBrown,
    fontSize: 14,
    textAlign: 'center',
  },
  actionText: {
    color: colors.mutedBrown,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },

  // VOICESTATUS
  voiceStatusText: {
    color: colors.recipeCardBg,
    fontSize: 13,
  },
  voiceStatusRecognizedText: {
    color: colors.recipeCardBg,
    fontSize: 14,
    textAlign: 'center',
  },
  voiceStatusActionText: {
    color: colors.recipeCardBg,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },

  // HELPMODAL
  helpModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  helpModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.helpModalBg,
    borderRadius: 20,
    padding: 20,
  },
  helpModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.mutedBrown,
    marginBottom: 12,
    textAlign: 'center',
  },
  helpModalCommand: {
    color: colors.mutedBrown,
    fontSize: 14,
    marginBottom: 8,
  },
  helpModalLastCommand: {
    color: colors.mutedBrown,
    fontSize: 14,
    marginBottom: 16,
  },
  helpModalCloseButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.helpButtonBg,
  },
  helpModalCloseText: {
    color: colors.mutedBrown,
    fontWeight: '600',
  },

  // STEPMODAL
  stepModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  stepModalBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  stepModalCenter: {
    justifyContent: 'center',
  },
  stepModalCard: {
    backgroundColor: colors.settingsCardBg,
    borderRadius: 18,
    padding: 20,
  },
  stepModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.recipeTitle,
    marginBottom: 16,
  },
  stepModalListScroll: {
    maxHeight: 320,
  },
  stepModalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  stepModalCloseButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: colors.stepModalCloseButtonBg,
  },
  stepModalCloseText: {
    color: colors.recipeTitle,
    fontWeight: '600',
  },
  stepModalPlayButton: {
    backgroundColor: colors.playGreen,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepModalPlayText: {
    color: colors.white,
    fontWeight: '700',
  },

  // RECIPE-STEPS / recipe-steps.tsx
  stepsDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  stepsDot: {
    height: 8,
    borderRadius: 999,
    marginHorizontal: 4,
  },
  stepsDotActive: {
    width: 18,
    backgroundColor: colors.recipeCardBg,
  },
  stepsDotInactive: {
    width: 8,
    backgroundColor: colors.stepsDotInactiveColor,
  },
  stepsActionsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 24,
    flexWrap: 'wrap',
  },
  stepsActionButton: {
    backgroundColor: colors.recipeCardBg,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  stepsActionButtonText: {
    color: colors.recipeTitle,
    fontSize: 16,
    fontWeight: '600',
  },
  stepsCounterText: {
    marginTop: 16,
    color: colors.recipeCardBg,
    fontSize: 14,
    textAlign: 'center',
  },

  // STEPCARD
  stepCardBase: {
    backgroundColor: colors.recipeCardBg,
    borderRadius: 18,
    padding: 24,
    justifyContent: 'center',
    minHeight: 360,
  },
  stepCardHeroImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 20,
  },
  stepCardFinishIcon: {
    alignSelf: 'center',
    marginBottom: 16,
  },
  stepCardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.recipeTitle,
    textAlign: 'center',
    marginBottom: 16,
  },
  stepCardBody: {
    fontSize: 18,
    color: colors.recipeText,
    lineHeight: 28,
    textAlign: 'center',
  },

  // SETTINGS MODALS
  settingsSpeechModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  settingsSpeechModalCard: {
    backgroundColor: colors.helpModalBg,
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },
  settingsSpeechModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.recipeTitle,
  },
  settingsSpeechModalText: {
    color: colors.mutedBrown,
    lineHeight: 22,
  },
  settingsSpeechModalLine: {
    color: colors.mutedBrown,
  },
  settingsSpeechModalLineValue: {
    fontWeight: '700',
  },
  settingsSpeechModalErrorText: {
    color: '#B42318',
  },
  settingsSpeechModalConfirmBlock: {
    gap: 12,
  },
  settingsSpeechModalRecognizedLine: {
    color: colors.mutedBrown,
  },
  settingsSpeechModalConfirmLabel: {
    color: colors.mutedBrown,
    fontWeight: '700',
  },
  settingsSpeechModalConfirmButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  settingsSpeechModalYesButton: {
    flex: 1,
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsSpeechModalNoButton: {
    flex: 1,
    backgroundColor: '#B42318',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsSpeechModalPrimaryButtonText: {
    color: colors.white,
    fontWeight: '700',
  },
  settingsSpeechModalTestButton: {
    backgroundColor: '#8B5E3C',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsSpeechModalTestButtonDisabled: {
    backgroundColor: '#BCAEA1',
  },
  settingsSpeechModalContinueButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsSpeechModalQuitButton: {
    backgroundColor: '#E8D8C8',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  settingsSpeechModalQuitButtonText: {
    color: colors.recipeTitle,
    fontWeight: '700',
  },
  settingsSpeechModalSuccessText: {
    color: '#2E7D32',
    fontWeight: '700',
  },
  settingsSpeechModalMeta: {
    marginTop: 4,
    fontSize: 13,
    color: colors.settingsMuted,
  },
  settingsSpeechModalMetaValue: {
    fontWeight: '600',
    color: colors.recipeTitle,
  },
  settingsSpeechModalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
});
