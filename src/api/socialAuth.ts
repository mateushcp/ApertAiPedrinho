import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { GoogleAuthProvider, OAuthCredential, OAuthProvider } from 'firebase/auth';
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from './firebase';

/** Usuário fechou a tela do Google/Apple — não é erro, só ignora. */
export class SocialSignInCancelled extends Error {
  constructor() {
    super('cancelled');
  }
}

let googleConfigured = false;
function ensureGoogleConfigured() {
  if (googleConfigured) return;
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
  });
  googleConfigured = true;
}

/** Abre o seletor de contas Google e devolve a credencial do Firebase. */
export async function getGoogleCredential(): Promise<OAuthCredential> {
  ensureGoogleConfigured();
  try {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    // Sempre mostra o seletor (não reaproveita a última conta silenciosamente).
    await GoogleSignin.signOut().catch(() => {});
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) throw new SocialSignInCancelled();
    const idToken = res.data.idToken;
    if (!idToken) throw new Error('Google não devolveu o token de identidade.');
    return GoogleAuthProvider.credential(idToken);
  } catch (e) {
    if (e instanceof SocialSignInCancelled) throw e;
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED || e.code === statusCodes.IN_PROGRESS) {
        throw new SocialSignInCancelled();
      }
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw Object.assign(new Error('Google Play Services indisponível neste aparelho.'), {
          code: 'social/play-services',
        });
      }
    }
    throw e;
  }
}

export async function isAppleSignInAvailable() {
  if (Platform.OS !== 'ios') return false;
  return AppleAuthentication.isAvailableAsync();
}

/**
 * Login com Apple. Devolve a credencial do Firebase, o nome (a Apple só manda
 * na PRIMEIRA autorização) e o authorizationCode (usado para revogar o token
 * quando o usuário exclui a conta — exigência da Apple).
 */
export async function getAppleCredential(): Promise<{
  credential: OAuthCredential;
  fullName: string | null;
  authorizationCode: string | null;
}> {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  try {
    const res = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!res.identityToken) throw new Error('Apple não devolveu o token de identidade.');
    const credential = new OAuthProvider('apple.com').credential({
      idToken: res.identityToken,
      rawNonce,
    });
    const fullName =
      [res.fullName?.givenName, res.fullName?.familyName].filter(Boolean).join(' ').trim() || null;
    return { credential, fullName, authorizationCode: res.authorizationCode };
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') throw new SocialSignInCancelled();
    throw e;
  }
}
