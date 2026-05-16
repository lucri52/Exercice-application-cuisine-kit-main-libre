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

  homeInfoTextRow: {
    marginTop: 10,
    alignItems: 'center',
  },

  homeInfoTextSmallRow: {
    marginTop: 6,
    alignItems: 'center',
  },

  homeInfoText: {
    color: '#5C4033',
    fontSize: 13,
  },

  homeHelpButtonWrapper: {
    marginTop: 8,
    alignItems: 'center',
  },

  homeHelpButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E9DCCF',
  },

  homeHelpButtonText: {
    color: '#5C4033',
    fontSize: 12,
    fontWeight: '600',
  },

  homeRecognizedWrapper: {
    marginTop: 12,
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  homeRecognizedText: {
    color: '#5C4033',
    fontSize: 14,
    textAlign: 'center',
  },

  homeActionText: {
    color: '#5C4033',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },

  homeHelpModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  homeHelpModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFF8F2',
    borderRadius: 20,
    padding: 20,
  },

  homeHelpModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5C4033',
    marginBottom: 12,
    textAlign: 'center',
  },

  homeHelpModalCommand: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 8,
  },

  homeHelpModalLastCommand: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 16,
  },

  homeHelpModalCloseButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#E9DCCF',
  },

  homeHelpModalCloseText: {
    color: '#5C4033',
    fontWeight: '600',
  },

  settingsSpeechModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },

  // Carte principale de la modal de test Android speech
  settingsSpeechModalCard: {
    backgroundColor: '#FFF8F2',
    borderRadius: 20,
    padding: 20,
    gap: 14,
  },

  // Titre de la modal
  settingsSpeechModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#3D2B1F',
  },

  // Texte normal dans la modal
  settingsSpeechModalText: {
    color: '#5C4033',
    lineHeight: 22,
  },

  // Ligne d’info dans la modal ("Variante demandée", etc.)
  settingsSpeechModalLine: {
    color: '#5C4033',
  },

  // Valeur mise en évidence dans une ligne
  settingsSpeechModalLineValue: {
    fontWeight: '700',
  },

  // Erreur dans la modal
  settingsSpeechModalErrorText: {
    color: '#B42318',
  },

  // Container pour la question de confirmation
  settingsSpeechModalConfirmBlock: {
    gap: 12,
  },

  // Ligne de texte "Mot reconnu : ..."
  settingsSpeechModalRecognizedLine: {
    color: '#5C4033',
  },

  // "Est-ce correct ?"
  settingsSpeechModalConfirmLabel: {
    color: '#5C4033',
    fontWeight: '700',
  },

  // Ligne de boutons Oui / Non
  settingsSpeechModalConfirmButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },

  // Bouton "Oui"
  settingsSpeechModalYesButton: {
    flex: 1,
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  // Bouton "Non"
  settingsSpeechModalNoButton: {
    flex: 1,
    backgroundColor: '#B42318',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  // Texte des boutons "Oui" / "Non" / "Tester" / "Continuer" / "Quitter"
  settingsSpeechModalPrimaryButtonText: {
    color: '#FFF',
    fontWeight: '700',
  },

  // Bouton "Tester"
  settingsSpeechModalTestButton: {
    backgroundColor: '#8B5E3C',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  // Bouton "Tester" désactivé
  settingsSpeechModalTestButtonDisabled: {
    backgroundColor: '#BCAEA1',
  },

  // Bouton "Continuer"
  settingsSpeechModalContinueButton: {
    backgroundColor: '#2E7D32',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  // Bouton "Continuer" désactivé
  settingsSpeechModalContinueButtonDisabled: {
    backgroundColor: '#BCAEA1',
  },

  // Bouton "Quitter"
  settingsSpeechModalQuitButton: {
    backgroundColor: '#E8D8C8',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  // Texte du bouton "Quitter"
  settingsSpeechModalQuitButtonText: {
    color: '#3D2B1F',
    fontWeight: '700',
  },

  // Message de succès "Test validé..."
  settingsSpeechModalSuccessText: {
    color: '#2E7D32',
    fontWeight: '700',
  },

  // ScrollView style pour settings
  settingsScroll: {
    flex: 1,
  },

  settingsScrollContent: {
    paddingBottom: 120,
  },

  recipeVoiceInfoRow: {
  marginTop: 10,
  alignItems: 'center',
  },

  recipeVoiceInfoSmallRow: {
    marginTop: 6,
    alignItems: 'center',
  },

  recipeVoiceInfoText: {
    color: '#5C4033',
    fontSize: 13,
  },

  recipeHelpButtonWrapper: {
    marginTop: 8,
    alignItems: 'center',
  },

  recipeHelpButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#E9DCCF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  recipeHelpButtonText: {
    color: '#5C4033',
    fontSize: 12,
    fontWeight: '600',
  },

  recipeRecognizedWrapper: {
    marginTop: 12,
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  recipeRecognizedText: {
    color: '#5C4033',
    fontSize: 14,
    textAlign: 'center',
  },

  recipeActionText: {
    color: '#5C4033',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },

  recipeHelpModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  recipeHelpModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFF8F2',
    borderRadius: 20,
    padding: 20,
  },

  recipeHelpModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5C4033',
    marginBottom: 12,
    textAlign: 'center',
  },

  recipeHelpModalCommand: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 8,
  },

  recipeHelpModalLastCommand: {
    color: '#5C4033',
    fontSize: 14,
    marginBottom: 16,
  },

  recipeHelpModalCloseButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#E9DCCF',
  },

  recipeHelpModalCloseText: {
    color: '#5C4033',
    fontWeight: '600',
  },

  settingsSpeechModalMeta: {
    marginTop: 4,
    fontSize: 13,
    color: '#8C7B6B',
  },

  settingsSpeechModalMetaValue: {
    fontWeight: '600',
    color: '#3D2B1F',
  },

  // Section générique dans Settings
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
    color: '#3D2B1F',
    marginBottom: 8,
  },

  // Debug box
  settingsDebugBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#FFF9F3',
    borderWidth: 1,
    borderColor: '#E1D2C3',
  },

  // Chips pour choisir l'écran (Home / Recipe / Recipe Steps)
  settingsCommandScreenChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D3BDA6',
    marginRight: 8,
    backgroundColor: '#FFFFFF',
  },

  settingsCommandScreenChipActive: {
    backgroundColor: '#C87A3A',
    borderColor: '#C87A3A',
  },

  settingsCommandScreenChipText: {
    fontSize: 13,
    color: '#3D2B1F',
    fontWeight: '500',
  },

  settingsCommandScreenChipTextActive: {
    color: '#FFFFFF',
  },

  // Carte pour chaque action de commande vocale
  settingsCommandCard: {
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E1D2C3',
  },

  settingsCommandCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  settingsCommandTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#3D2B1F',
  },

  settingsCommandSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#8C7B6B',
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
    color: '#3D2B1F',
  },

   modelHelperText: {
    marginTop: 10,
    fontSize: 13,
    color: '#8C7B6B',
    lineHeight: 18,
  },

  modelHelperValue: {
    fontWeight: '600',
    color: '#3D2B1F',
  },

    settingsSpeechModalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
});