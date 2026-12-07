import { useState } from 'react';
import { usePwaInstall, type InstallPlatform } from '../hooks/usePwaInstall';
import type { Language } from '../types';

interface InstallAppButtonProps {
  className?: string;
  /** Texto do botão (padrão "Install App"). */
  label?: string;
  /** Chamado após a instalação pelo prompt nativo (ex.: fechar o menu mobile). */
  onInstalled?: () => void;
  ariaLabel?: string;
  language?: Language;
}

const HELP: Record<Language, Record<Exclude<InstallPlatform, 'other'>, { title: string; steps: string[] }>> = {
  pt: {
    ios: {
      title: 'Instalar no iPhone/iPad',
      steps: [
        'Abra este site no Safari.',
        'Toque no botão Compartilhar (quadrado com seta para cima).',
        'Escolha “Adicionar à Tela de Início” e confirme em “Adicionar”.',
      ],
    },
    android: {
      title: 'Instalar no Android',
      steps: [
        'Abra o menu do navegador (⋮ no canto superior).',
        'Toque em “Instalar app” ou “Adicionar à tela inicial”.',
        'Confirme em “Instalar”.',
      ],
    },
  },
  en: {
    ios: {
      title: 'Install on iPhone/iPad',
      steps: [
        'Open this site in Safari.',
        'Tap the Share button (square with an up arrow).',
        'Choose “Add to Home Screen” and tap “Add”.',
      ],
    },
    android: {
      title: 'Install on Android',
      steps: [
        'Open the browser menu (⋮ at the top).',
        'Tap “Install app” or “Add to Home screen”.',
        'Confirm with “Install”.',
      ],
    },
  },
};

/**
 * Botão "Install App".
 *  - Com prompt nativo (Chromium): instala com um toque.
 *  - No celular sem prompt (Safari/iOS, ou Android sem prompt): mostra o passo
 *    a passo do navegador.
 *  - Já instalado, ou desktop sem suporte: não renderiza nada.
 */
export function InstallAppButton({
  className,
  label = 'Install App',
  onInstalled,
  ariaLabel = 'Install this blog as an app',
  language = 'pt',
}: InstallAppButtonProps) {
  const { canInstall, needsInstructions, platform, installApp } = usePwaInstall();
  const [showHelp, setShowHelp] = useState(false);

  if (!canInstall && !needsInstructions) return null;

  const handleClick = async () => {
    if (canInstall) {
      const accepted = await installApp();
      if (accepted) onInstalled?.();
      return;
    }
    setShowHelp((value) => !value);
  };

  const help = platform !== 'other' ? HELP[language][platform] : null;

  return (
    <>
      <button
        type="button"
        className={className ?? 'btn btn--ghost install-btn'}
        onClick={() => void handleClick()}
        aria-label={ariaLabel}
        aria-expanded={needsInstructions ? showHelp : undefined}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
        {label}
      </button>
      {needsInstructions && showHelp && help && (
        <div className="install-help" role="note">
          <p className="install-help__title">{help.title}</p>
          <ol className="install-help__steps">
            {help.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </div>
      )}
    </>
  );
}
