-- ============================================================================
-- Migração 0002 — ligação de traduções PT <-> EN pelo admin.
--
-- Rode UMA vez em cada banco que JÁ existia antes desta mudança:
--   npm run db:migrate:local    (banco local do wrangler)
--   npm run db:migrate:remote   (produção — ANTES de publicar o código novo)
-- Bancos criados do zero com o schema.sql atual já têm a coluna: não rode.
-- ============================================================================

ALTER TABLE posts ADD COLUMN translation_id INTEGER REFERENCES posts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_posts_translation ON posts (translation_id);

-- Converte os pares que antes ficavam fixos no código (shared/post-alternates.ts).
UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'bits-transistores-e-portas-logicas-os-fundamentos-por-tras-do-software')
 WHERE slug = 'bits-transistors-and-logic-gates-the-foundations-behind-software';
UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'bits-transistors-and-logic-gates-the-foundations-behind-software')
 WHERE slug = 'bits-transistores-e-portas-logicas-os-fundamentos-por-tras-do-software';

UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'atualizacoes-da-quarta-semana-de-julho')
 WHERE slug = 'updates-from-the-fourth-week-of-july';
UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'updates-from-the-fourth-week-of-july')
 WHERE slug = 'atualizacoes-da-quarta-semana-de-julho';

UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'construindo-a-yorokobi-studio-o-inicio-de-uma-longa-jornada-com-visual-novels')
 WHERE slug = 'building-yorokobi-studio-the-beginning-of-a-long-visual-novel-journey';
UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'building-yorokobi-studio-the-beginning-of-a-long-visual-novel-journey')
 WHERE slug = 'construindo-a-yorokobi-studio-o-inicio-de-uma-longa-jornada-com-visual-novels';

UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'por-que-escolhi-visual-novels-como-meu-primeiro-projeto-serio-de-jogo')
 WHERE slug = 'why-i-chose-visual-novels-as-my-first-serious-game-project';
UPDATE posts SET translation_id = (SELECT id FROM posts WHERE slug = 'why-i-chose-visual-novels-as-my-first-serious-game-project')
 WHERE slug = 'por-que-escolhi-visual-novels-como-meu-primeiro-projeto-serio-de-jogo';
