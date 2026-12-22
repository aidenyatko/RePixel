import { StyleSheet } from 'react-native';

export const colors = {
  "background": "#F3F5F8",
  "surface": "#FFFFFF",
  "primary": "#2459C5",
  "ink": "#14243B",
  "muted": "#68778B",
  "border": "#E2E7EF",
  "success": "#267052",
  "accent": "#3974E8"
} as const;

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    padding: 22,
    paddingBottom: 36,
    gap: 14,
  },
  heading: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  brandIcon: { width: 52, height: 52, borderRadius: 14 },
  brandText: { flex: 1 },
  eyebrow: {
    color: '#5070A5',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  title: {
    color: colors.ink,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 5,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: 250,
    backgroundColor: '#E8EDF4',
    resizeMode: 'contain',
  },
  emptyPreview: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  imageGlyph: {
    color: '#5E7EAF',
    fontSize: 46,
    marginBottom: 12,
  },
  emptyTitle: {
    textAlign: 'center',
    color: '#263A56',
    fontSize: 17,
    fontWeight: '700',
  },
  emptyHint: {
    color: '#7C899A',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  fileName: {
    color: '#627187',
    fontSize: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  primaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 15,
    flexDirection: 'row',
    gap: 10,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderColor: '#D7DFEA',
    borderRadius: 15,
    borderWidth: 1,
  },
  secondaryButtonText: {
    textAlign: 'center',
    color: '#294466',
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.55,
  },
  progressCard: {
    padding: 16,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressTitle: {
    color: '#263A56',
    fontSize: 14,
    fontWeight: '700',
  },
  progressPercent: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#E8EDF5',
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 8,
  },
  resultSection: {
    gap: 10,
  },
  successLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 3,
  },
  successDot: {
    color: '#16845B',
    fontSize: 13,
  },
  successText: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '700',
  },
  author: { marginTop: 'auto', textAlign: 'center', color: '#526580', fontSize: 13, paddingVertical: 8 },
});
