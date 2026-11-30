import { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GOOGLE_WEB_CLIENT_ID, GOOGLE_IOS_CLIENT_ID, GOOGLE_ANDROID_CLIENT_ID } from '../api/firebase';
import { useAuth } from '../contexts/AuthContext';

// Finalize any in-flight OAuth session when the app re-opens from browser.
WebBrowser.maybeCompleteAuthSession();

/**
 * Google Sign-In requires a redirect URI registered in Google Cloud Console.
 * Expo Go sends `exp://...` which Google rejects — it only works in a real
 * dev/standalone build where the app's native scheme is used.
 */
export const IS_EXPO_GO = Constants.appOwnership === 'expo';
export const GOOGLE_SIGN_IN_AVAILABLE = !IS_EXPO_GO;

export function useGoogleSignIn() {
  const { signInWithGoogleIdToken } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: GOOGLE_WEB_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = (response.params as any)?.id_token;
      if (!idToken) {
        setError('Google não devolveu o token de identidade.');
        setBusy(false);
        return;
      }
      signInWithGoogleIdToken(idToken)
        .catch((e: any) => {
          setError(e?.message ?? 'Erro ao autenticar com o Firebase.');
        })
        .finally(() => setBusy(false));
    } else if (response.type === 'error') {
      setError(response.error?.message ?? 'Erro no login com Google.');
      setBusy(false);
    } else {
      // dismiss / cancel
      setBusy(false);
    }
  }, [response, signInWithGoogleIdToken]);

  const signIn = async () => {
    setError(null);
    if (IS_EXPO_GO) {
      setError('Login com Google não funciona no Expo Go. Use um build standalone.');
      return;
    }
    if (!GOOGLE_WEB_CLIENT_ID) {
      setError('Google Client ID não configurado. Veja src/api/firebase.ts.');
      return;
    }
    try {
      setBusy(true);
      await promptAsync();
    } catch (e: any) {
      setError(e?.message ?? 'Erro ao iniciar login com Google.');
      setBusy(false);
    }
  };

  return {
    signIn,
    busy,
    error,
    disabled: !request || IS_EXPO_GO,
    available: GOOGLE_SIGN_IN_AVAILABLE,
  };
}
