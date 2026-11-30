import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { authErrorMessage, useAuth } from '../../contexts/AuthContext';
import { COLORS, LINKS } from '../../utils/constants';
import { RootStackParamList } from '../../navigation';
import BackgroundPaths from '../../components/BackgroundPaths';
import SocialButtons from '../../components/SocialButtons';

type NavProp = StackNavigationProp<RootStackParamList, 'SignUp'>;
type Field = 'name' | 'email' | 'phone' | 'birthday' | 'password' | 'confirm' | 'terms';

const MIN_AGE = 16;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** (31) 99999-9999 enquanto digita. */
export function formatPhone(raw: string) {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function ageOn(birth: Date, today = new Date()) {
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function formatDateBR(date: Date) {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

const SignUpScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { signUp } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerDate, setPickerDate] = useState(new Date(2000, 0, 1));
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (name.trim().length < 3 || !name.trim().includes(' '))
      next.name = 'Informe seu nome e sobrenome.';
    if (!EMAIL_RE.test(email.trim())) next.email = 'Email inválido, confira o endereço.';
    if (phone.replace(/\D/g, '').length < 11) next.phone = 'Confira o celular com DDD.';
    if (!birthday) next.birthday = 'Informe sua data de nascimento.';
    else if (ageOn(birthday) < MIN_AGE)
      next.birthday = `Você precisa ter ${MIN_AGE} anos ou mais para se cadastrar.`;
    if (password.length < 6) next.password = 'A senha precisa ter pelo menos 6 caracteres.';
    if (confirm !== password) next.confirm = 'As senhas não conferem.';
    if (!acceptedTerms) next.terms = 'Você precisa aceitar os termos para continuar.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const clearError = (field: Field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    if (!validate()) return;
    try {
      setSubmitting(true);
      await signUp({ name, email, password });
      // Usuário logado → o RootNavigator troca para a Home automaticamente.
    } catch (err: any) {
      setSubmitError(authErrorMessage(err, 'Não foi possível criar sua conta.'));
      setSubmitting(false);
    }
  };

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event.type === 'set' && selected) {
        setBirthday(selected);
        clearError('birthday');
      }
      return;
    }
    if (selected) setPickerDate(selected);
  };

  const confirmIosDate = () => {
    setBirthday(pickerDate);
    clearError('birthday');
    setShowDatePicker(false);
  };

  const openDatePicker = () => {
    if (birthday) setPickerDate(birthday);
    setShowDatePicker(true);
  };

  return (
    <View style={styles.root}>
      <BackgroundPaths color={COLORS.primary} />
      <View pointerEvents="none" style={styles.vignette} />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.backBtn}>
            <Feather name="chevron-left" size={22} color={COLORS.textMuted} />
            <Text style={styles.backText}>Entrar</Text>
          </Pressable>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Text style={styles.logo}>Apertai</Text>
              <Text style={styles.title}>Criar sua conta</Text>
              <Text style={styles.subtitle}>Preencha seus dados para assistir e baixar seus replays</Text>
            </View>

            <LabeledInput label="Nome completo" error={errors.name}>
              <TextInput
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  clearError('name');
                }}
                placeholder="Seu nome"
                placeholderTextColor={COLORS.textSubtle}
                style={[styles.input, errors.name && styles.inputError]}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            </LabeledInput>

            <LabeledInput label="Email" error={errors.email}>
              <TextInput
                ref={emailRef}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  clearError('email');
                }}
                placeholder="seu@email.com"
                placeholderTextColor={COLORS.textSubtle}
                style={[styles.input, errors.email && styles.inputError]}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => phoneRef.current?.focus()}
              />
            </LabeledInput>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <LabeledInput label="Celular" error={errors.phone}>
                  <TextInput
                    ref={phoneRef}
                    value={phone}
                    onChangeText={(v) => {
                      setPhone(formatPhone(v));
                      clearError('phone');
                    }}
                    placeholder="(31) 99999-9999"
                    placeholderTextColor={COLORS.textSubtle}
                    style={[styles.input, errors.phone && styles.inputError]}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    maxLength={15}
                  />
                </LabeledInput>
              </View>
              <View style={{ flex: 1 }}>
                <LabeledInput label="Nascimento" error={errors.birthday}>
                  <Pressable
                    onPress={openDatePicker}
                    style={[styles.input, styles.dateInput, errors.birthday && styles.inputError]}
                  >
                    <Text style={birthday ? styles.dateText : styles.datePlaceholder}>
                      {birthday ? formatDateBR(birthday) : 'dd/mm/aaaa'}
                    </Text>
                    <Feather name="calendar" size={16} color={COLORS.textSubtle} />
                  </Pressable>
                </LabeledInput>
              </View>
            </View>

            <LabeledInput label="Crie uma senha" error={errors.password}>
              <View style={styles.passwordRow}>
                <TextInput
                  ref={passwordRef}
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    clearError('password');
                  }}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={COLORS.textSubtle}
                  style={[styles.input, { flex: 1 }, errors.password && styles.inputError]}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmRef.current?.focus()}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn} hitSlop={6}>
                  <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>
            </LabeledInput>

            <LabeledInput label="Confirme a senha" error={errors.confirm}>
              <TextInput
                ref={confirmRef}
                value={confirm}
                onChangeText={(v) => {
                  setConfirm(v);
                  clearError('confirm');
                }}
                placeholder="Repita a senha"
                placeholderTextColor={COLORS.textSubtle}
                style={[styles.input, errors.confirm && styles.inputError]}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
              />
            </LabeledInput>

            <Pressable
              onPress={() => {
                setAcceptedTerms((v) => !v);
                clearError('terms');
              }}
              style={styles.termsRow}
              hitSlop={6}
            >
              <View style={[styles.checkbox, acceptedTerms && styles.checkboxOn, errors.terms && styles.inputError]}>
                {acceptedTerms && <Feather name="check" size={14} color="#fff" />}
              </View>
              <Text style={styles.termsText}>
                Li e aceito os{' '}
                <Text style={styles.link} onPress={() => WebBrowser.openBrowserAsync(LINKS.TERMS)}>
                  termos de uso
                </Text>{' '}
                e a{' '}
                <Text style={styles.link} onPress={() => WebBrowser.openBrowserAsync(LINKS.PRIVACY)}>
                  política de privacidade
                </Text>
                .
              </Text>
            </Pressable>
            {errors.terms && <Text style={styles.fieldError}>{errors.terms}</Text>}

            {submitError && <Text style={styles.submitError}>{submitError}</Text>}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={({ pressed }) => [styles.primaryBtn, (pressed || submitting) && { opacity: 0.85 }]}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryBtnText}>Criar conta</Text>
              )}
            </Pressable>

            <SocialButtons dividerLabel="ou cadastre-se com" onError={setSubmitError} />

            <Pressable onPress={() => navigation.goBack()} style={styles.loginLink}>
              <Text style={styles.loginLinkText}>
                Já tem conta? <Text style={styles.link}>Entrar</Text>
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Android: diálogo nativo. iOS: roleta numa folha inferior com "Confirmar". */}
      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={birthday ?? pickerDate}
          mode="date"
          display="default"
          maximumDate={new Date()}
          minimumDate={new Date(1920, 0, 1)}
          onChange={onDateChange}
        />
      )}
      {Platform.OS === 'ios' && (
        <Modal visible={showDatePicker} transparent animationType="slide" onRequestClose={() => setShowDatePicker(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowDatePicker(false)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShowDatePicker(false)} hitSlop={10}>
                <Text style={styles.sheetCancel}>Cancelar</Text>
              </Pressable>
              <Text style={styles.sheetTitle}>Data de nascimento</Text>
              <Pressable onPress={confirmIosDate} hitSlop={10}>
                <Text style={styles.sheetConfirm}>Confirmar</Text>
              </Pressable>
            </View>
            <DateTimePicker
              value={pickerDate}
              mode="date"
              display="spinner"
              maximumDate={new Date()}
              minimumDate={new Date(1920, 0, 1)}
              onChange={onDateChange}
              themeVariant="dark"
              locale="pt-BR"
              textColor={COLORS.text}
            />
          </View>
        </Modal>
      )}
    </View>
  );
};

const LabeledInput: React.FC<{ label: string; error?: string; children: React.ReactNode }> = ({
  label,
  error,
  children,
}) => (
  <View style={{ marginBottom: 14 }}>
    <Text style={styles.label}>{label}</Text>
    {children}
    {error && <Text style={styles.fieldError}>{error}</Text>}
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  vignette: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,10,0.7)' },
  topBar: { paddingHorizontal: 12, paddingTop: 4 },
  backBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 6 },
  backText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '600' },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 32 },
  header: { alignItems: 'center', marginBottom: 24, marginTop: 4 },
  logo: { fontSize: 28, fontWeight: '800', color: COLORS.primary, letterSpacing: -1, marginBottom: 10 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted, marginBottom: 8 },
  input: {
    backgroundColor: 'rgba(23,23,23,0.9)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
    minHeight: 48,
  },
  inputError: { borderColor: COLORS.error },
  dateInput: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateText: { color: COLORS.text, fontSize: 15 },
  datePlaceholder: { color: COLORS.textSubtle, fontSize: 15 },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyeBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(23,23,23,0.9)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fieldError: { color: COLORS.error, fontSize: 12, marginTop: 6 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 4 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.textSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  termsText: { flex: 1, color: COLORS.textMuted, fontSize: 13, lineHeight: 20 },
  link: { color: COLORS.primaryLight, fontWeight: '600' },
  submitError: { color: COLORS.error, fontSize: 13, textAlign: 'center', marginTop: 16 },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  loginLink: { alignItems: 'center', marginTop: 20, paddingVertical: 6 },
  loginLinkText: { color: COLORS.textMuted, fontSize: 13 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: COLORS.backgroundCard,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  sheetCancel: { color: COLORS.textMuted, fontSize: 15 },
  sheetConfirm: { color: COLORS.primaryLight, fontSize: 15, fontWeight: '700' },
});

export default SignUpScreen;
