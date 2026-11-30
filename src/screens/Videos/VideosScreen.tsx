import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useQuery } from '@tanstack/react-query';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { getVideoHours, getVideosByHour, VideoItem } from '../../api/apertai';
import { COLORS } from '../../utils/constants';
import { RootStackParamList } from '../../navigation';
import VideoCard from './components/VideoCard';

type NavProp = StackNavigationProp<RootStackParamList, 'Videos'>;
type RouteProps = RouteProp<RootStackParamList, 'Videos'>;

function toIsoDate(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateBR(date: Date) {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

function normalizeHours(raw: any): number[] {
  if (!raw) return [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((h: any) => (typeof h === 'number' ? h : typeof h?.hour === 'number' ? h.hour : null))
    .filter((h: number | null): h is number => h !== null)
    .sort((a, b) => a - b);
}

const VideosScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();
  const params = route.params;

  const [date, setDate] = useState<Date>(new Date());
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Defensive: if navigation state was restored without params (e.g. after a
  // hot reload / refactor), bounce back to Home instead of crashing.
  useEffect(() => {
    if (!params) {
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }
  }, [params, navigation]);

  const isoDate = toIsoDate(date);
  const base = params
    ? {
        state: params.stateId,
        city: params.cityLabel,
        arenaName: params.arenaName,
        date: isoDate,
        subcourt: params.subcourt,
      }
    : null;

  const {
    data: hoursData,
    isFetching: isFetchingHours,
    isError: hoursError,
    refetch: refetchHours,
  } = useQuery({
    queryKey: ['videoHours', base],
    queryFn: () => getVideoHours(base!),
    enabled: !!base,
  });

  const hours = useMemo(() => normalizeHours(hoursData), [hoursData]);

  const {
    data: videosData,
    isFetching: isFetchingVideos,
    isError: videosError,
    refetch: refetchVideos,
  } = useQuery({
    queryKey: ['videosByHour', base, selectedHour],
    queryFn: () => getVideosByHour({ ...base!, hour: selectedHour! }),
    enabled: !!base && selectedHour !== null,
    // As URLs dos vídeos são assinadas e expiram em ~45 min.
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  useEffect(() => {
    setSelectedHour(null);
  }, [isoDate, params?.subcourt, params?.arenaName]);

  // Abre direto no horário mais recente do dia.
  useEffect(() => {
    if (selectedHour === null && hours.length > 0) setSelectedHour(hours[hours.length - 1]);
  }, [hours, selectedHour]);

  const handleDateChange = (_e: DateTimePickerEvent, selected?: Date) => {
    // Android fecha sozinho; no iOS (calendário inline) fecha ao escolher o dia.
    setShowDatePicker(false);
    if (selected) setDate(selected);
  };

  const videos: VideoItem[] = Array.isArray(videosData) ? videosData : [];

  if (!params) return null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header with back button */}
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={20} color={COLORS.textMuted} />
          <Text style={styles.backBtnText}>Voltar</Text>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{params.arenaName}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {params.subcourt} · {params.cityLabel}/{params.stateLabel}
          </Text>
        </View>
        <View style={{ width: 72 }} />
      </View>

      {/* Date card */}
      <View style={styles.sectionsWrapper}>
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Data</Text>
          <Pressable onPress={() => setShowDatePicker(true)} style={styles.dateBtn}>
            <Text style={styles.dateBtnText}>{formatDateBR(date)}</Text>
            <Text style={styles.dateBtnHint}>tocar para mudar</Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              maximumDate={new Date()}
              onChange={handleDateChange}
              themeVariant="dark"
            />
          )}
        </View>

        {/* Hours card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Horários disponíveis</Text>
          {isFetchingHours ? (
            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : hoursError ? (
            <Pressable onPress={() => refetchHours()}>
              <Text style={styles.errorText}>Erro ao carregar horários. Toque para tentar de novo.</Text>
            </Pressable>
          ) : hours.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum vídeo para essa data.</Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hoursRow}
            >
              {hours.map((h) => {
                const active = h === selectedHour;
                return (
                  <Pressable
                    key={h}
                    onPress={() => setSelectedHour(h)}
                    style={[styles.hourChip, active && styles.hourChipActive]}
                  >
                    <Text style={[styles.hourChipText, active && styles.hourChipTextActive]}>
                      {String(h).padStart(2, '0')}h
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Videos list */}
      <FlatList
        data={videos}
        keyExtractor={(item, idx) => `${item.videoUrl ?? 'v'}-${idx}`}
        contentContainerStyle={styles.videosList}
        renderItem={({ item }) => <VideoCard video={item} arenaName={params.arenaName} />}
        ListEmptyComponent={
          selectedHour === null ? (
            <Text style={styles.helperText}>Selecione um horário para ver os vídeos.</Text>
          ) : isFetchingVideos ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <ActivityIndicator color={COLORS.primary} />
            </View>
          ) : videosError ? (
            <Pressable onPress={() => refetchVideos()}>
              <Text style={[styles.helperText, { color: COLORS.error }]}>
                Erro ao carregar vídeos. Toque para tentar de novo.
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.helperText}>Nenhum vídeo neste horário.</Text>
          )
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { width: 72, flexDirection: 'row', alignItems: 'center' },
  backBtnText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '600' },
  headerTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  headerSubtitle: { color: COLORS.textSubtle, fontSize: 11, marginTop: 2 },
  sectionsWrapper: {
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.backgroundCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  dateBtnText: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  dateBtnHint: { color: COLORS.textSubtle, fontSize: 11 },
  hoursRow: { paddingVertical: 2, gap: 8 },
  hourChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundCard,
    marginRight: 8,
  },
  hourChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  hourChipText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  hourChipTextActive: { color: '#fff' },
  errorText: { color: COLORS.error, fontSize: 12, marginTop: 8 },
  emptyText: { color: COLORS.textSubtle, fontSize: 12, paddingHorizontal: 20, marginTop: 8 },
  helperText: { color: COLORS.textSubtle, fontSize: 12, textAlign: 'center', marginTop: 24 },
  videosList: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 16 },
});

export default VideosScreen;
