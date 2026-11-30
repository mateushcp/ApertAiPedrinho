import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * OTA (EAS Update). O expo-updates já baixa o update em background ao abrir
 * (checkAutomatically: ON_LOAD) e aplica no próximo launch. Aqui aceleramos:
 *  - se o download terminar enquanto o splash ainda está na tela, recarrega na hora
 *    (o usuário nem percebe e já abre na versão nova);
 *  - ao voltar do background, checa de novo (aplica no próximo launch).
 */
export function useOtaUpdates(splashVisible: boolean) {
  const splashRef = useRef(splashVisible);
  splashRef.current = splashVisible;

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let cancelled = false;

    const check = async (canReloadNow: boolean) => {
      try {
        const res = await Updates.checkForUpdateAsync();
        if (!res.isAvailable || cancelled) return;
        const fetched = await Updates.fetchUpdateAsync();
        if (fetched.isNew && canReloadNow && splashRef.current && !cancelled) {
          await Updates.reloadAsync();
        }
      } catch (e) {
        // Sem rede / servidor fora: segue na versão atual.
        console.warn('OTA check failed', e);
      }
    };

    check(true);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check(false);
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);
}
