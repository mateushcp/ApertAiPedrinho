import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useGoogleSignIn } from '../../hooks/useGoogleSignIn';
import { COLORS } from '../../utils/constants';
import BackgroundPaths from '../../components/BackgroundPaths';

const LoginScreen: React.FC = () => {
  const { signIn, resetPassword } = useAuth();
  const google = useGoogleSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMessage(null);
    if (!email.trim() || !password) {
      setErrorMessage('Informe email e senha.');
      return;
    }
    try {
      setSubmitting(true);
      await signIn(email, password);
      // Navigation happens automatically via AuthContext state change
    } catch (err: any) {
      const code = err?.code ?? '';
      if (code.includes('invalid') || code.includes('wrong') || code.includes('user-not-found')) {
        setErrorMessage('Email ou senha incorretos.');
      } else if (code.includes('too-many-requests')) {
        setErrorMessage('Muitas tentativas. Tente novamente em alguns minutos.');
      } else {
        setErrorMessage(err?.message ?? 'Erro ao fazer login.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async () => {
    if (!email.trim()) {
      Alert.alert('Redefinir senha', 'Digite seu email antes de pedir a redefinição.');
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert('Redefinir senha', 'Verifique seu email para redefinir a senha.');
    } catch (err: any) {
      Alert.alert('Erro', err?.message ?? 'Não foi possível enviar o email.');
    }
  };

  return (
    <View style={styles.root}>
      {/* Animated paths background */}
      <BackgroundPaths color={COLORS.primary} />
      {/* Subtle vignette to keep form readable over the SVG */}
      <View pointerEvents="none" style={styles.vignette} />

      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <Text style={styles.logo}>Apertai</Text>
              <Text style={styles.title}>Entrar na sua conta</Text>
              <Text style={styles.subtitle}>Insira seu email e senha para acessar seus vídeos</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="seu@email.com"
                placeholderTextColor={COLORS.textSubtle}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
              />

              <Text style={[styles.label, { marginTop: 16 }]}>Senha</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="******"
                  placeholderTextColor={COLORS.textSubtle}
                  style={[styles.input, { flex: 1 }]}
                  secureTextEntry={!showPassword}
                  textContentType="password"
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
                  <Text style={styles.eyeText}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text>
                </Pressable>
              </View>

              {(errorMessage || google.error) && (
                <Text style={styles.error}>{errorMessage ?? google.error}</Text>
              )}

              <Pressable onPress={handleForgot} style={styles.forgotBtn}>
                <Text style={styles.forgotText}>Esqueci a senha</Text>
              </Pressable>

              <Pressable
                onPress={handleLogin}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  (pressed || submitting) && { opacity: 0.85 },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryBtnText}>Entrar</Text>
                )}
              </Pressable>

              {google.available && (
                <>
                  <View style={styles.divider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>ou continue com</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <Pressable
                    onPress={google.signIn}
                    disabled={google.disabled || google.busy}
                    style={({ pressed }) => [
                      styles.googleBtn,
                      (pressed || google.busy) && { opacity: 0.85 },
                      (google.disabled || google.busy) && { opacity: 0.7 },
                    ]}
                  >
                    {google.busy ? (
                      <ActivityIndicator color={COLORS.text} />
                    ) : (
                      <>
                        <Text style={styles.googleG}>G</Text>
                        <Text style={styles.googleBtnText}>Continuar com Google</Text>
                      </>
                    )}
                  </Pressable>
                </>
              )}
            </View>

            <Text style={styles.footer}>
              Ao continuar, você concorda com os termos de serviço do Apertai.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,10,10,0.55)',
  },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: -1,
    marginBottom: 16,
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: COLORS.textMuted, textAlign: 'center' },
  form: { width: '100%' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textMuted, marginBottom: 8 },
  input: {
    backgroundColor: 'rgba(23,23,23,0.85)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 15,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(23,23,23,0.85)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  eyeText: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  error: {
    marginTop: 12,
    color: COLORS.error,
    fontSize: 13,
    textAlign: 'center',
  },
  forgotBtn: { alignSelf: 'flex-end', marginTop: 12 },
  forgotText: { color: COLORS.primaryLight, fontSize: 12, fontWeight: '600' },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    gap: 10,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { color: COLORS.textSubtle, fontSize: 11 },
  googleBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(23,23,23,0.85)',
  },
  googleG: {
    color: '#4285F4',
    fontSize: 18,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Helvetica' : 'sans-serif',
  },
  googleBtnText: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  footer: {
    marginTop: 40,
    color: COLORS.textSubtle,
    fontSize: 11,
    textAlign: 'center',
  },
});

export default LoginScreen;
