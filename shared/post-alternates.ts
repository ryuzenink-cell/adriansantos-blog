// Pares antigos, de antes da ligação de traduções pelo admin (posts.translation_id).
// Servem só de reserva enquanto a migração 0002 não roda; novos pares são feitos no admin.
export interface PostAlternatePair {
  en: string;
  pt: string;
}

export const POST_ALTERNATE_PAIRS: PostAlternatePair[] = [
  {
    en: 'bits-transistors-and-logic-gates-the-foundations-behind-software',
    pt: 'bits-transistores-e-portas-logicas-os-fundamentos-por-tras-do-software',
  },
  {
    en: 'updates-from-the-fourth-week-of-july',
    pt: 'atualizacoes-da-quarta-semana-de-julho',
  },
  {
    en: 'building-yorokobi-studio-the-beginning-of-a-long-visual-novel-journey',
    pt: 'construindo-a-yorokobi-studio-o-inicio-de-uma-longa-jornada-com-visual-novels',
  },
  {
    en: 'why-i-chose-visual-novels-as-my-first-serious-game-project',
    pt: 'por-que-escolhi-visual-novels-como-meu-primeiro-projeto-serio-de-jogo',
  },
];
