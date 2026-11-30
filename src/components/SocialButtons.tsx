import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import Svg, { Path } from 'react-native-svg';
import { authErrorMessage, useAuth } from '../contexts/AuthContext';
import { isAppleSignInAvailable } from '../api/socialAuth';
import { COLORS } from '../utils/constants';

const GoogleLogo = ({ size = 18 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 48 48">
    <Path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
    />
    <Path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <Path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <Path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
    />
  </Svg>
);

interface Props {
  /** Texto do divisor acima dos botões. */
  dividerLabel?: string;
  onError: (message: string | null) => void;
}

/** "Continuar com Google" (iOS e Android) + "Entrar com Apple" (só iOS — exigência da Apple). */
const SocialButtons: React.FC<Props> = ({ dividerLabel = 'ou continue com', onError }) => {
  const { signInWithGoogle, signInWithApple } = useAuth();
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    isAppleSignInAvailable().then(setAppleAvailable).catch(() => setAppleAvailable(false));
  }, []);

  const run = async (kind: 'google' | 'apple') => {
    if (busy) return;
    onError(null);
    setBusy(kind);
    try {
      await (kind === 'google' ? signInWithGoogle() : signInWithApple());
      // Sucesso → RootNavigator troca para a Home; o componente desmonta.
    } catch (err: any) {
      console.warn(`${kind} sign-in error`, err?.code, err?.message);
      onError(authErrorMessage(err, `Não foi possível entrar com ${kind === 'google' ? 'Google' : 'Apple'}.`));
      setBusy(null);
    }
  };

  return (
    <View>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>{dividerLabel}</Text>
        <View style={styles.dividerLine} />
      </View>

      {Platform.OS === 'ios' && appleAvailable && (
        <View style={styles.appleWrap} pointerEvents={busy ? 'none' : 'auto'}>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={10}
            style={styles.appleBtn}
            onPress={() => run('apple')}
          />
          {busy === 'apple' && (
            <View style={styles.appleBusy}>
              <ActivityIndicator color="#000" />
            </View>
          )}
        </View>
      )}

      <Pressable
        onPress={() => run('google')}
        disabled={!!busy}
        style={({ pressed }) => [styles.googleBtn, (pressed || busy === 'google') && { opacity: 0.85 }]}
        accessibilityRole="button"
        accessibilityLabel="Continuar com Google"
      >
        {busy === 'google' ? (
          <ActivityIndicator color={COLORS.text} />
        ) : (
          <>
            <GoogleLogo />
            <Text style={styles.googleText}>Continuar com Google</Text>
          </>
        )}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', marginTop: 20, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { color: COLORS.textSubtle, fontSize: 11 },
  appleWrap: { marginTop: 14 },
  appleBtn: { width: '100%', height: 48 },
  appleBusy: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtn: {
    marginTop: 12,
    height: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(23,23,23,0.9)',
  },
  googleText: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
});

export default SocialButtons;
