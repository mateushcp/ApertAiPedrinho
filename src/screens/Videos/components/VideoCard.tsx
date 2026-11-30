import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { Feather } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { COLORS } from '../../../utils/constants';
import type { VideoItem } from '../../../api/apertai';

interface Props {
  video: VideoItem;
  arenaName?: string;
}

/**
 * Câmeras antigas gravam deitado (thumb landscape → gira 270°, igual ao site).
 * O Fast Tennis é montado girado pro lado inverso (90°). Arquivos novos já vêm
 * em pé (1080x1920): detectamos pelo tamanho da imagem e não giramos.
 */
const ROTATE_90_ARENAS = ['Fast Tennis'];

function fileNameFrom(video: VideoItem) {
  const path = video.videoUrl.split('?')[0];
  const base = decodeURIComponent(path.split('/').pop() || 'replay.mp4');
  return `apertai-${(video.time || '').replace(':', 'h')}-${base}`.replace(/[^\w.-]/g, '_');
}

const VideoCard: React.FC<Props> = ({ video, arenaName }) => {
  const [playing, setPlaying] = useState(false);
  const [thumbUpright, setThumbUpright] = useState<boolean | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (!video.thumbnailUrl) return;
    let alive = true;
    Image.getSize(
      video.thumbnailUrl,
      (w, h) => alive && setThumbUpright(h > w),
      () => alive && setThumbUpright(false),
    );
    return () => {
      alive = false;
    };
  }, [video.thumbnailUrl]);

  if (!video.videoUrl) return null;

  const rotation = arenaName && ROTATE_90_ARENAS.includes(arenaName) ? '90deg' : '270deg';
  const busy = progress !== null;

  const handleShare = async () => {
    if (busy) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Indisponível', 'Compartilhamento não está disponível neste aparelho.');
        return;
      }
      const target = `${FileSystem.cacheDirectory}${fileNameFrom(video)}`;
      const existing = await FileSystem.getInfoAsync(target);
      if (!existing.exists || !existing.size) {
        setProgress(0);
        const task = FileSystem.createDownloadResumable(video.videoUrl, target, {}, (p) => {
          if (p.totalBytesExpectedToWrite > 0) {
            setProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
          }
        });
        const result = await task.downloadAsync();
        if (!result || result.status !== 200) {
          await FileSystem.deleteAsync(target, { idempotent: true });
          throw new Error(`download ${result?.status}`);
        }
      }
      setProgress(null);
      await Sharing.shareAsync(target, {
        mimeType: 'video/mp4',
        UTI: 'public.mpeg-4',
        dialogTitle: 'Compartilhar replay',
      });
    } catch (e) {
      console.warn('share error', e);
      Alert.alert(
        'Não foi possível baixar',
        'O link do vídeo pode ter expirado. Volte, escolha o horário de novo e tente outra vez.',
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.videoWrapper}>
        {playing ? (
          <Video
            source={{ uri: video.videoUrl }}
            style={styles.video}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            onError={(e) => console.warn('Video error', e)}
          />
        ) : (
          <Pressable onPress={() => setPlaying(true)} style={styles.thumbWrap} accessibilityLabel="Assistir replay">
            {video.thumbnailUrl && thumbUpright !== null ? (
              <Image
                source={{ uri: video.thumbnailUrl }}
                style={thumbUpright ? styles.thumbUpright : [styles.thumbRotated, { transform: [{ rotate: rotation }] }]}
                resizeMode="cover"
              />
            ) : (
              <View style={[styles.thumbUpright, styles.thumbPlaceholder]}>
                <Text style={styles.thumbPlaceholderText}>Apertai</Text>
              </View>
            )}
            <View style={styles.playOverlay}>
              <View style={styles.playCircle}>
                <Feather name="play" size={24} color="#fff" style={{ marginLeft: 3 }} />
              </View>
            </View>
          </Pressable>
        )}
      </View>
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          Replay de <Text style={styles.metaTime}>{video.time}</Text>
        </Text>
        <Pressable
          onPress={handleShare}
          disabled={busy}
          style={({ pressed }) => [styles.shareBtn, (pressed || busy) && { opacity: 0.8 }]}
          hitSlop={6}
        >
          {busy ? (
            <>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.shareText}>{Math.round((progress ?? 0) * 100)}%</Text>
            </>
          ) : (
            <>
              <Feather name={Platform.OS === 'ios' ? 'share' : 'share-2'} size={15} color="#fff" />
              <Text style={styles.shareText}>Salvar / enviar</Text>
            </>
          )}
        </Pressable>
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
  videoWrapper: {
    width: '100%',
    aspectRatio: 9 / 16,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  // expo-av respeita o metadado de rotação do MP4 — o vídeo já sai em pé.
  video: { ...StyleSheet.absoluteFillObject },
  thumbWrap: { ...StyleSheet.absoluteFillObject },
  thumbUpright: { ...StyleSheet.absoluteFillObject },
  // Thumb deitada: troca largura↔altura (177.78% × 56.25%) e gira para preencher em pé.
  thumbRotated: {
    position: 'absolute',
    left: '-38.89%',
    top: '21.875%',
    width: '177.78%',
    height: '56.25%',
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundElevated,
  },
  thumbPlaceholderText: { color: COLORS.primary, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  playCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(229,118,5,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metaText: { color: COLORS.textMuted, fontSize: 13 },
  metaTime: { color: COLORS.text, fontWeight: '700' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.primary,
    minWidth: 120,
    justifyContent: 'center',
  },
  shareText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});

export default VideoCard;
