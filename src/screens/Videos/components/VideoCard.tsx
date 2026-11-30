import React, { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { COLORS } from '../../../utils/constants';
import type { VideoItem } from '../../../api/apertai';

interface Props {
  video: VideoItem;
}

/**
 * A video card that shows the thumbnail first, then loads the video on tap.
 * This keeps memory use low on long lists.
 */
const VideoCard: React.FC<Props> = ({ video }) => {
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<Video>(null);

  if (!video.videoUrl) return null;

  return (
    <View style={styles.card}>
      {/* Portrait-oriented wrapper — the source videos were shot rotated,
          so we display them upright by rotating 270° (same as the site). */}
      <View style={styles.videoWrapper}>
        {playing ? (
          <Video
            ref={videoRef}
            source={{ uri: video.videoUrl }}
            style={styles.video}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            onError={(e) => console.warn('Video error', e)}
          />
        ) : (
          <Pressable onPress={() => setPlaying(true)} style={styles.thumbWrap}>
            {video.thumbnailUrl ? (
              <Image
                source={{ uri: video.thumbnailUrl }}
                style={styles.thumb}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Text style={styles.thumbPlaceholderText}>Apertai</Text>
              </View>
            )}
            <View style={styles.playOverlay}>
              <View style={styles.playCircle}>
                <Text style={styles.playIcon}>{'▶'}</Text>
              </View>
            </View>
          </Pressable>
        )}
      </View>
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          Replay de: <Text style={styles.metaTime}>{video.time}</Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  // Portrait container — matches the rotated (upright) video orientation.
  videoWrapper: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  // expo-av's Video honors the MP4 rotation metadata natively, so the
  // playing video comes out upright without a transform. No rotation here.
  video: { ...StyleSheet.absoluteFillObject },
  thumbWrap: { ...StyleSheet.absoluteFillObject },
  // Thumbnails don't carry rotation metadata when rendered as an <Image>,
  // so we swap width↔height (177.78% × 56.25%) and rotate 270° so the
  // rotated landscape frame fills the portrait container upright.
  thumb: {
    position: 'absolute',
    left: '-38.89%', // centers: (177.78 − 100) / 2
    top: '21.875%', // centers: (100 − 56.25) / 2
    width: '177.78%',
    height: '56.25%',
    transform: [{ rotate: '270deg' }],
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundElevated,
  },
  thumbPlaceholderText: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(229,118,5,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIcon: { color: '#fff', fontSize: 22, marginLeft: 3 },
  meta: { paddingHorizontal: 12, paddingVertical: 10 },
  metaText: { color: COLORS.textMuted, fontSize: 12 },
  metaTime: { color: COLORS.text, fontWeight: '700' },
});

export default VideoCard;
