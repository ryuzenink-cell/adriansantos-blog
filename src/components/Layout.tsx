import type { ReactNode } from 'react';
import { Header } from './Header';
import { getLanguagePreference } from '../utils/languagePreference';
import { KardioIcon } from './KardioIcon';
import { KARDIO_URL, PROFESSIONAL_GITHUB_URL } from '../utils/links';
import type { Language } from '../types';

interface LayoutProps {
  children: ReactNode;
  /** Conteúdo opcional da coluna lateral direita (ex.: sumário). */
  sidebar?: ReactNode;
  sidebarClassName?: string;
  mainClassName?: string;
  language?: Language;
}

/**
 * Layout público: header fixo no topo, conteúdo central com largura máxima
 * e uma sidebar opcional à direita (visível só no desktop).
 */
export function Layout({ children, sidebar, sidebarClassName = '', mainClassName = '', language }: LayoutProps) {
  const resolvedLanguage = language ?? getLanguagePreference().interfaceLanguage;
  const isPt = resolvedLanguage === 'pt';

  return (
    <div className="page">
      <a href="#main-content" className="skip-link">
        {isPt ? 'Pular para o conteúdo' : 'Skip to content'}
      </a>
      <Header language={resolvedLanguage} />
      <div className={`page__body${sidebar ? ' page__body--with-sidebar' : ''}`}>
        <main id="main-content" className={`page__main${mainClassName ? ` ${mainClassName}` : ''}`} tabIndex={-1}>{children}</main>
        {sidebar && (
          <aside className={`page__sidebar${sidebarClassName ? ` ${sidebarClassName}` : ''}`}>
            {sidebar}
          </aside>
        )}
      </div>
      <footer className="site-footer">
        <p>© {new Date().getFullYear()} Adrian Santos</p>
        <nav className="site-footer__links" aria-label={isPt ? 'Links do site e profissionais' : 'Site and professional links'}>
          <a href="/apps">Apps</a>
          <a href="/posts">{isPt ? 'Artigos' : 'Articles'}</a>
          <a
            href={PROFESSIONAL_GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isPt ? 'GitHub profissional de Adrian Santos (abre em uma nova aba)' : 'Adrian Santos professional GitHub profile (opens in a new tab)'}
          >
            GitHub <span aria-hidden="true">↗</span>
          </a>
          <a
            href={KARDIO_URL}
            className="site-footer__kardio"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isPt ? 'Kardio, Kanban com metas (abre em uma nova aba)' : 'Kardio, goal-based Kanban (opens in a new tab)'}
          >
            <KardioIcon size={15} /> Kardio
          </a>
        </nav>
      </footer>
    </div>
  );
}
