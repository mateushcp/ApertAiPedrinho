import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { authErrorMessage, useAuth } from '../../contexts/AuthContext';
import { COLORS, LINKS } from '../../utils/constants';

const AccountScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user, signOut, deleteAccount } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const needsPassword = !!user?.providerData.some((p) => p.providerId === 'password');
  const appVersion = Constants.expoConfig?.version ?? '';
  // Mostra o ID só quando está rodando um update OTA (ajuda no suporte).
  const updateLabel =
    Updates.updateId && !Updates.isEmbeddedLaunch ? ` · ${Updates.updateId.slice(0, 8)}` : '';

  const confirmSignOut = () => {
    Alert.alert('Sair', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const handleDelete = async () => {
    setDeleteError(null);
    if (needsPassword && !password) {
      setDeleteError('Digite sua senha para confirmar.');
      return;
    }
    try {
      setDeleting(true);
      await deleteAccount(needsPassword ? password : undefined);
      // Conta apagada → onAuthStateChanged(null) leva para o Login.
    } catch (err: any) {
      setDeleteError(authErrorMessage(err, 'Não foi possível excluir a conta.'));
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={10}>
          <Feather name="chevron-left" size={22} color={COLORS.textMuted} />
          <Text style={styles.backText}>Voltar</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Minha conta</Text>
        <View style={{ width: 72 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.displayName || user?.email || '?').trim().charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            {!!user?.displayName && (
              <Text style={styles.name} numberOfLines={1}>
                {user.displayName}
              </Text>
            )}
            <Text style={styles.email} numberOfLines={1}>
              {user?.email}
            </Text>
          </View>
        </View>

        <View style={styles.group}>
          <Row icon="file-text" label="Termos de uso" onPress={() => WebBrowser.openBrowserAsync(LINKS.TERMS)} />
          <Row
            icon="shield"
            label="Política de privacidade"
            onPress={() => WebBrowser.openBrowserAsync(LINKS.PRIVACY)}
          />
          <Row
            icon="message-circle"
            label="Falar com a Apertai"
            onPress={() => Linking.openURL(LINKS.SUPPORT_WHATSAPP)}
            last
          />
        </View>

        <View style={styles.group}>
          <Row icon="log-out" label="Sair" onPress={confirmSignOut} last />
        </View>

        <Pressable
          onPress={() => {
            setPassword('');
            setDeleteError(null);
            setDeleteOpen(true);
          }}
          style={styles.deleteLink}
        >
          <Text style={styles.deleteLinkText}>Excluir minha conta</Text>
        </Pressable>

        <Text style={styles.version}>
          Apertai v{appVersion}
          {updateLabel}
        </Text>
      </ScrollView>

      <Modal visible={deleteOpen} transparent animationType="fade" onRequestClose={() => setDeleteOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalWrap}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Excluir conta</Text>
            <Text style={styles.modalText}>
              Sua conta e seus dados de login serão apagados permanentemente. Essa ação não pode ser
              desfeita.
              {!needsPassword ? ' Vamos pedir para você confirmar sua identidade com o Google ou a Apple.' : ''}
            </Text>
            {needsPassword && (
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Sua senha"
                placeholderTextColor={COLORS.textSubtle}
                secureTextEntry
                autoCapitalize="none"
                style={styles.input}
                autoFocus
              />
            )}
            {deleteError && <Text style={styles.error}>{deleteError}</Text>}
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setDeleteOpen(false)}
                style={[styles.modalBtn, styles.modalBtnGhost]}
                disabled={deleting}
              >
                <Text style={styles.modalBtnGhostText}>Cancelar</Text>
              </Pressable>
              <Pressable onPress={handleDelete} style={[styles.modalBtn, styles.modalBtnDanger]} disabled={deleting}>
                {deleting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalBtnDangerText}>Excluir</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const Row: React.FC<{
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  last?: boolean;
}> = ({ icon, label, onPress, last }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.row, !last && styles.rowBorder, pressed && { opacity: 0.7 }]}
  >
    <Feather name={icon} size={18} color={COLORS.textMuted} />
    <Text style={styles.rowLabel}>{label}</Text>
    <Feather name="chevron-right" size={18} color={COLORS.textSubtle} />
  </Pressable>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { width: 72, flexDirection: 'row', alignItems: 'center' },
  backText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '600' },
  headerTitle: { flex: 1, textAlign: 'center', color: COLORS.text, fontSize: 16, fontWeight: '700' },
  scroll: { padding: 20, gap: 16 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    backgroundColor: COLORS.backgroundCard,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(229,118,5,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: COLORS.primaryLight, fontSize: 20, fontWeight: '800' },
  name: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  email: { color: COLORS.textMuted, fontSize: 13, marginTop: 2 },
  group: {
    borderRadius: 14,
    backgroundColor: COLORS.backgroundCard,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  rowLabel: { flex: 1, color: COLORS.text, fontSize: 15 },
  deleteLink: { alignSelf: 'center', paddingVertical: 10, marginTop: 8 },
  deleteLinkText: { color: COLORS.error, fontSize: 13, fontWeight: '600' },
  version: { color: COLORS.textSubtle, fontSize: 11, textAlign: 'center' },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  modalCard: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  modalText: { color: COLORS.textMuted, fontSize: 14, lineHeight: 20, marginBottom: 16 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
  },
  error: { color: COLORS.error, fontSize: 13, marginTop: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalBtn: { flex: 1, paddingVertical: 13, borderRadius: 10, alignItems: 'center' },
  modalBtnGhost: { borderWidth: 1, borderColor: COLORS.border },
  modalBtnGhostText: { color: COLORS.text, fontWeight: '600', fontSize: 15 },
  modalBtnDanger: { backgroundColor: '#dc2626' },
  modalBtnDangerText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

export default AccountScreen;
