import { Image, Pressable, Text, View } from 'react-native';
import { styles } from '../theme';
import type en from '../i18n/en.json';
import type { Photo } from '../processing/imagePipeline';

export function PhotoPreview({ photo, resultUri, t }: {
  photo: Photo | null; resultUri: string | null; t: typeof en;
}) {
  return (
    <View style={styles.card}>
      {photo ? (
        <Image resizeMode="contain" source={{ uri: resultUri ?? photo.uri }} style={styles.preview} />
      ) : (
        <View style={styles.emptyPreview}>
          <Text style={styles.imageGlyph}>▧</Text>
          <Text style={styles.emptyTitle}>{t.empty}</Text>
          <Text style={styles.emptyHint}>{t.formats}</Text>
        </View>
      )}
      {photo ? <Text style={styles.fileName} numberOfLines={1}>{resultUri ? t.result : photo.name}</Text> : null}
    </View>
  );
}

export function ProgressBar({ percent, cancel, cancelling, t }: {
  percent: number; cancel: () => void; cancelling: boolean; t: typeof en;
}) {
  const progressWidth = (percent + '%') as `${number}%`;
  return (
    <View>
      <View accessibilityRole="progressbar" accessibilityLabel={t.processing} accessibilityValue={{ min: 0, max: 100, now: percent }} style={styles.progressCard}>
        <View style={styles.progressLabels}>
          <Text style={styles.progressTitle}>{cancelling ? t.cancelling : t.processing}</Text>
          <Text style={styles.progressPercent}>{percent}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
      </View>
      <Pressable accessibilityRole="button" disabled={cancelling} onPress={cancel}
        style={{ alignItems: 'center', justifyContent: 'center', minHeight: 48 }}>
        <Text style={styles.secondaryButtonText}>{cancelling ? t.cancelling : t.cancel}</Text>
      </Pressable>
    </View>
  );
}
