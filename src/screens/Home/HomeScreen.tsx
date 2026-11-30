import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  LayoutAnimation,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../../contexts/AuthContext';
import { FavoriteArena, useFavorites } from '../../contexts/FavoritesContext';
import { COLORS } from '../../utils/constants';
import { RootStackParamList } from '../../navigation';

const TOURNAMENTS_URL = 'https://arenai.com.br/torneios-publicos';

type NavProp = StackNavigationProp<RootStackParamList, 'Home'>;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();
  const firstName = (user?.displayName || user?.email?.split('@')[0] || '').trim().split(' ')[0];
  const {
    favorites,
    defaultFavoriteId,
    setDefaultFavorite,
    removeFavorite,
  } = useFavorites();

  const [expandedId, setExpandedId] = useState<string | null>(defaultFavoriteId);

  // Pulse animation for the "LIVE" tournaments banner badge
  const livePulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [livePulse]);
  const liveDotScale = livePulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  const liveDotOpacity = livePulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] });

  const toggleExpand = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const openVideosFor = (fav: FavoriteArena, subcourt: string) => {
    navigation.navigate('Videos', {
      stateId: fav.stateId,
      stateLabel: fav.stateLabel,
      cityId: fav.cityId,
      cityLabel: fav.cityLabel,
      arenaId: fav.arenaId,
      arenaName: fav.arenaName,
      subcourt,
    });
  };

  const handleLongPressFavorite = (fav: FavoriteArena) => {
    Alert.alert(
      fav.arenaName,
      `${fav.cityLabel} / ${fav.stateLabel}`,
      [
        {
          text: defaultFavoriteId === fav.id ? 'Já é a padrão' : 'Definir como padrão',
          onPress: defaultFavoriteId === fav.id ? undefined : () => setDefaultFavorite(fav.id),
        },
        {
          text: 'Remover dos favoritos',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Remover', `Remover "${fav.arenaName}" dos favoritos?`, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Remover', style: 'destructive', onPress: () => removeFavorite(fav.id) },
            ]),
        },
        { text: 'Cancelar', style: 'cancel' },
      ],
      { cancelable: true },
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.logo}>Apertai</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            Olá{firstName ? `, ${firstName}` : ''}
          </Text>
        </View>
        <Pressable
          onPress={() => navigation.navigate('Account')}
          style={styles.signOutBtn}
          hitSlop={8}
          accessibilityLabel="Minha conta"
        >
          <Feather name="user" size={18} color={COLORS.textMuted} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* BOX 1 — Buscar vídeo (action) */}
        <Pressable
          onPress={() => navigation.navigate('SearchFlow')}
          style={({ pressed }) => [styles.searchBox, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.searchBoxIcon}>
            <Feather name="search" size={22} color={COLORS.primaryLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.searchBoxTitle}>Buscar vídeo</Text>
            <Text style={styles.searchBoxSubtitle}>Procura rápida por estado, arena e data</Text>
          </View>
          <Feather name="chevron-right" size={22} color={COLORS.primaryLight} />
        </Pressable>

        {/* BOX 2 — Favoritos */}
        <View style={styles.favBoxHeader}>
          <Text style={styles.favBoxTitle}>Quadras favoritas</Text>
          <Pressable onPress={() => navigation.navigate('AddFavorite')}>
            <Text style={styles.addLink}>+ Adicionar</Text>
          </Pressable>
        </View>

        {favorites.length === 0 ? (
          <Pressable
            onPress={() => navigation.navigate('AddFavorite')}
            style={({ pressed }) => [styles.emptyFavBox, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.emptyFavIcon}>
              <Feather name="star" size={24} color={COLORS.primaryLight} />
            </View>
            <Text style={styles.emptyFavTitle}>Salve uma arena</Text>
            <Text style={styles.emptyFavSubtitle}>
              Deixe suas quadras favoritas prontinhas — abre o app e já escolhe
            </Text>
          </Pressable>
        ) : (
          <View style={{ gap: 12 }}>
            {favorites.map((fav) => {
              const isExpanded = expandedId === fav.id;
              const isDefault = fav.id === defaultFavoriteId;
              return (
                <View key={fav.id} style={[styles.favCard, isExpanded && styles.favCardExpanded]}>
                  <Pressable
                    onPress={() => toggleExpand(fav.id)}
                    onLongPress={() => handleLongPressFavorite(fav)}
                    style={styles.favCardHeader}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={styles.favCardTitleRow}>
                        {isDefault && <Feather name="star" size={13} color={COLORS.primaryLight} />}
                        <Text style={styles.favCardTitle} numberOfLines={1}>
                          {fav.arenaName}
                        </Text>
                      </View>
                      <Text style={styles.favCardSubtitle} numberOfLines={1}>
                        {fav.cityLabel} / {fav.stateLabel} · {fav.subCourts.length} quadra
                        {fav.subCourts.length === 1 ? '' : 's'}
                      </Text>
                    </View>
                    <Feather
                      name={isExpanded ? 'chevron-down' : 'chevron-right'}
                      size={20}
                      color={isExpanded ? COLORS.primaryLight : COLORS.textMuted}
                      style={{ marginLeft: 12 }}
                    />
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.subCourtsWrap}>
                      {fav.subCourts.length === 0 ? (
                        <Text style={styles.emptySubCourts}>
                          Nenhuma quadra salva nessa arena.
                        </Text>
                      ) : (
                        <View style={styles.subCourtsRow}>
                          {fav.subCourts.map((sc) => (
                            <Pressable
                              key={sc}
                              onPress={() => openVideosFor(fav, sc)}
                              style={({ pressed }) => [
                                styles.subCourtChip,
                                pressed && { opacity: 0.85 },
                              ]}
                            >
                              <Text style={styles.subCourtChipText}>{sc}</Text>
                              <Feather name="arrow-right" size={14} color={COLORS.primaryLight} />
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {favorites.length > 0 && (
          <Text style={styles.helper}>
            Toque numa arena para ver as quadras. Segure para mudar a padrão ou remover.
          </Text>
        )}

        {/* Spacer so the banner is pushed to the bottom of short screens */}
        <View style={{ flex: 1, minHeight: 24 }} />

        {/* Tournaments banner — opens ArenAi public tournaments page */}
        <Pressable
          onPress={() => Linking.openURL(TOURNAMENTS_URL)}
          style={({ pressed }) => [styles.tourBanner, pressed && { opacity: 0.92 }]}
        >
          <View style={styles.tourBannerInner}>
            <View style={styles.liveBadge}>
              <Animated.View
                style={[
                  styles.liveDot,
                  { opacity: liveDotOpacity, transform: [{ scale: liveDotScale }] },
                ]}
              />
              <Text style={styles.liveText}>AO VIVO</Text>
            </View>
            <Text style={styles.tourTitle}>Torneios acontecendo agora</Text>
            <Text style={styles.tourSubtitle}>
              Acompanhe placares, chaves e jogos ao vivo nos torneios do ArenAi
            </Text>
            <View style={styles.tourCtaRow}>
              <Text style={styles.tourCtaText}>Ver torneios públicos</Text>
              <Feather name="arrow-right" size={15} color="#fff" />
            </View>
          </View>
          {/* decorative gradient stripes */}
          <View style={styles.tourStripe1} />
          <View style={styles.tourStripe2} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  logo: { color: COLORS.primary, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  signOutBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scroll: { flexGrow: 1, padding: 20, paddingTop: 4, paddingBottom: 24, gap: 20 },

  // Box 1 — Search
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: 16,
    backgroundColor: 'rgba(229,118,5,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(229,118,5,0.35)',
  },
  searchBoxIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(229,118,5,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBoxTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  searchBoxSubtitle: { color: COLORS.textMuted, fontSize: 12, marginTop: 3 },

  // Box 2 — Favorites
  favBoxHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 4,
  },
  favBoxTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  addLink: { color: COLORS.primaryLight, fontSize: 13, fontWeight: '600' },

  emptyFavBox: {
    padding: 28,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundCard,
    alignItems: 'center',
  },
  emptyFavIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(229,118,5,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyFavTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  emptyFavSubtitle: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  favCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.backgroundCard,
    overflow: 'hidden',
  },
  favCardExpanded: {
    borderColor: 'rgba(229,118,5,0.5)',
  },
  favCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  favCardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  favCardTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700', flex: 1 },
  favCardSubtitle: { color: COLORS.textSubtle, fontSize: 12, marginTop: 3 },

  subCourtsWrap: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  subCourtsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  subCourtChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(229,118,5,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(229,118,5,0.35)',
  },
  subCourtChipText: { color: COLORS.primaryLight, fontSize: 13, fontWeight: '700' },
  emptySubCourts: { color: COLORS.textSubtle, fontSize: 12, marginTop: 12 },

  helper: {
    color: COLORS.textSubtle,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 16,
  },

  // Tournaments banner — bottom of Home
  tourBanner: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#1a0b2e',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.45)',
    marginTop: 8,
  },
  tourBannerInner: {
    padding: 18,
    zIndex: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(239,68,68,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.5)',
    marginBottom: 10,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  liveText: { color: '#fca5a5', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  tourTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  tourSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  tourCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: 'rgba(168,85,247,0.85)',
  },
  tourCtaText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // decorative diagonal stripes (fake gradient)
  tourStripe1: {
    position: 'absolute',
    right: -40,
    top: -30,
    width: 180,
    height: 180,
    borderRadius: 100,
    backgroundColor: 'rgba(168,85,247,0.22)',
  },
  tourStripe2: {
    position: 'absolute',
    right: -60,
    bottom: -50,
    width: 140,
    height: 140,
    borderRadius: 80,
    backgroundColor: 'rgba(236,72,153,0.18)',
  },
});

export default HomeScreen;
