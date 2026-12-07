import { useCallback, useEffect, useSyncExternalStore } from 'react';

// Evento beforeinstallprompt não é padrão tipado no TS DOM lib.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    /** Guardado por um script inline no index.html, antes do React carregar. */
    __pwaInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type InstallPlatform = 'ios' | 'android' | 'other';

// ----------------------------------------------------------------------------
// Store global (fora do React).
//
// O Chrome dispara beforeinstallprompt UMA vez, logo após o carregamento. Antes,
// cada botão registrava o próprio listener ao montar; o botão do menu mobile só
// monta quando o menu abre, então perdia o evento e nunca aparecia. Agora o
// evento é capturado uma única vez (index.html + este módulo) e compartilhado
// por todos os botões.
// ----------------------------------------------------------------------------
let deferredPrompt: BeforeInstallPromptEvent | null =
  typeof window !== 'undefined' ? window.__pwaInstallPrompt ?? null : null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    window.__pwaInstallPrompt = deferredPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    window.__pwaInstallPrompt = null;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Detecta se o app já está rodando instalado (standalone). */
function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  // iOS Safari expõe navigator.standalone.
  const iosStandalone = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return mq || iosStandalone;
}

function detectPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  // iPadOS se apresenta como Mac, mas com tela de toque.
  const isIpadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/i.test(ua) || isIpadOs) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'other';
}

/**
 * Lógica de instalação PWA.
 *
 *  - canInstall: há prompt nativo (Chrome/Edge/Samsung Internet) → um toque instala.
 *  - needsInstructions: celular sem prompt nativo (Safari no iPhone/iPad, ou
 *    Android quando o navegador não ofereceu o prompt) → o botão mostra o passo
 *    a passo do próprio navegador.
 *  - isInstalled: já rodando como app; nenhum botão aparece.
 */
export function usePwaInstall() {
  const prompt = useSyncExternalStore(subscribe, () => deferredPrompt, () => null);
  const wasInstalled = useSyncExternalStore(subscribe, () => installed, () => false);
  const standalone = useSyncExternalStore(
    (listener: () => void) => {
      const mq = window.matchMedia?.('(display-mode: standalone)');
      mq?.addEventListener?.('change', listener);
      return () => mq?.removeEventListener?.('change', listener);
    },
    detectStandalone,
    () => false,
  );
  const platform = detectPlatform();
  const isInstalled = wasInstalled || standalone;

  // Mantém o estado coerente se o evento chegou antes deste módulo carregar.
  useEffect(() => {
    if (!deferredPrompt && window.__pwaInstallPrompt) {
      deferredPrompt = window.__pwaInstallPrompt;
      notify();
    }
  }, []);

  const installApp = useCallback(async () => {
    if (!deferredPrompt) return false;
    const current = deferredPrompt;
    await current.prompt();
    const choice = await current.userChoice;
    // O evento só pode ser usado uma vez.
    deferredPrompt = null;
    window.__pwaInstallPrompt = null;
    if (choice.outcome === 'accepted') installed = true;
    notify();
    return choice.outcome === 'accepted';
  }, []);

  const canInstall = !isInstalled && prompt !== null;
  const needsInstructions = !isInstalled && !canInstall && platform !== 'other';

  return { canInstall, needsInstructions, platform, isInstalled, installApp };
}
