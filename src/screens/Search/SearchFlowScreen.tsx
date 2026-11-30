import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { getArenas, Arena } from '../../api/apertai';
import {
  CITIES_BY_STATE,
  COLORS,
  CityOption,
  OPTIONS_STATE,
  StateOption,
} from '../../utils/constants';
import { RootStackParamList } from '../../navigation';

type NavProp = StackNavigationProp<RootStackParamList, 'SearchFlow'>;

/**
 * Ephemeral search flow: pick state → city → arena → subcourt, then
 * navigate to the Videos viewer. Does NOT save anything to AsyncStorage.
 */
const SearchFlowScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const [state, setState] = useState<StateOption | null>(null);
  const [city, setCity] = useState<CityOption | null>(null);
  const [arena, setArena] = useState<Arena | null>(null);
  const [subcourt, setSubcourt] = useState<string | null>(null);

  useEffect(() => {
    setCity(null);
    setArena(null);
    setSubcourt(null);
  }, [state?.id]);
  useEffect(() => {
    setArena(null);
    setSubcourt(null);
  }, [city?.id]);
  useEffect(() => {
    setSubcourt(null);
  }, [arena?.name]);

  const cityOptions = state ? CITIES_BY_STATE[state.id] ?? [] : [];

  const {
    data: arenas,
    isFetching: isFetchingArenas,
    error: arenasError,
  } = useQuery({
    queryKey: ['arenas', city?.value],
    queryFn: () => getArenas(city!.value),
    enabled: !!city,
  });

  const canGo = !!(state && city && arena && subcourt);

  const handleGo = () => {
    if (!canGo || !state || !city || !arena || !subcourt) return;
    navigation.replace('Videos', {
      stateId: state.id,
      stateLabel: state.value,
      cityId: city.id,
      cityLabel: city.value,
      arenaId: arena.id,
      arenaName: arena.name,
      subcourt,
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={20} color={COLORS.textMuted} />
          <Text style={styles.backBtnText}>Voltar</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Buscar vídeo</Text>
        <View style={{ width: 72 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>Selecione onde você jogou pra ver os vídeos.</Text>

        <Section label="Estado">
          <OptionRow>
            {OPTIONS_STATE.map((opt) => (
              <Chip key={opt.id} active={state?.id === opt.id} onPress={() => setState(opt)}>
                {opt.value}
              </Chip>
            ))}
          </OptionRow>
        </Section>

        {state && (
          <Section label="Cidade">
            <OptionRow>
              {cityOptions.map((opt) => (
                <Chip key={opt.id} active={city?.id === opt.id} onPress={() => setCity(opt)}>
                  {opt.value}
                </Chip>
              ))}
            </OptionRow>
          </Section>
        )}

        {city && (
          <Section label="Arena">
            {isFetchingArenas ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginTop: 8 }} />
            ) : arenasError ? (
              <Text style={styles.errorText}>Erro ao carregar arenas. Tente novamente.</Text>
            ) : !arenas || arenas.length === 0 ? (
              <Text style={styles.emptyText}>Nenhuma arena encontrada.</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {arenas.map((a) => (
                  <ListItem
                    key={`${a.id}-${a.name}`}
                    active={arena?.name === a.name}
                    onPress={() => setArena(a)}
                    title={a.name}
                    subtitle={`${a.subCourts?.length ?? 0} quadra${
                      (a.subCourts?.length ?? 0) === 1 ? '' : 's'
                    }`}
                  />
                ))}
              </View>
            )}
          </Section>
        )}

        {arena && (
          <Section label="Quadra">
            {(arena.subCourts?.length ?? 0) === 0 ? (
              <Text style={styles.emptyText}>Sem quadras nessa arena.</Text>
            ) : (
              <OptionRow>
                {arena.subCourts.map((sc) => (
                  <Chip key={sc} active={subcourt === sc} onPress={() => setSubcourt(sc)}>
                    {sc}
                  </Chip>
                ))}
              </OptionRow>
            )}
          </Section>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleGo}
          disabled={!canGo}
          style={[styles.goBtn, !canGo && styles.goBtnDisabled]}
        >
          <Text style={styles.goBtnText}>Ver vídeos</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

const Section: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <View style={{ marginBottom: 22 }}>
    <Text style={styles.sectionLabel}>{label}</Text>
    {children}
  </View>
);

const OptionRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={styles.optionRow}>{children}</View>
);

const Chip: React.FC<{ active: boolean; onPress: () => void; children: React.ReactNode }> = ({
  active,
  onPress,
  children,
}) => (
  <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
    <Text style={[styles.chipText, active && styles.chipTextActive]}>{children}</Text>
  </Pressable>
);

const ListItem: React.FC<{
  active: boolean;
  onPress: () => void;
  title: string;
  subtitle: string;
}> = ({ active, onPress, title, subtitle }) => (
  <Pressable onPress={onPress} style={[styles.listItem, active && styles.listItemActive]}>
    <View style={{ flex: 1 }}>
      <Text style={[styles.listItemTitle, active && styles.listItemTitleActive]}>{title}</Text>
      <Text style={styles.listItemSubtitle}>{subtitle}</Text>
    </View>
    {active && <Feather name="check" size={18} color={COLORS.primaryLight} />}
  </Pressable>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { width: 72, flexDirection: 'row', alignItems: 'center' },
  backBtnText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '600' },
  headerTitle: { flex: 1, color: COLORS.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  scroll: { padding: 20, paddingBottom: 140 },
  intro: { color: COLORS.textMuted, fontSize: 13, marginBottom: 22, lineHeight: 19 },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundCard,
  },
  chipActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(229,118,5,0.12)' },
  chipText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: COLORS.primaryLight },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundCard,
  },
  listItemActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(229,118,5,0.12)' },
  listItemTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  listItemTitleActive: { color: COLORS.primaryLight },
  listItemSubtitle: { color: COLORS.textSubtle, fontSize: 11, marginTop: 2 },
  checkmark: { color: COLORS.primaryLight, fontSize: 16, fontWeight: '800' },
  emptyText: { color: COLORS.textSubtle, fontSize: 12 },
  errorText: { color: COLORS.error, fontSize: 12 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  goBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  goBtnDisabled: { backgroundColor: COLORS.border },
  goBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

export default SearchFlowScreen;
