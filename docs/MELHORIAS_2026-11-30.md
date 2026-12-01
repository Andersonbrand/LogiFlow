# Melhorias de 30/11/2026 — preparação para entrega

## Segurança e higiene
- `.env` removido do pacote (ele continha chaves). `.gitignore` agora ignora `.env`, `.env.*` (menos `.env.example`), `dist/` e `node_modules/`.
  **Troque as chaves que já circularam** (principalmente `ORS_API_KEY`) antes de entregar ao cliente.
- E-mail pessoal removido de `supabase/migrations/20261129e_desenvolvedor_manutencao.sql` (agora `SEU-EMAIL@exemplo.com`; troque antes de rodar em outro banco).

## Código
- Erro de lint corrigido (`LicenseNotice` chamava hook de forma condicional). Lint: 0 erros.
- ~125 arquivos mortos removidos: cópias antigas (`components/ui/*`, `utils/*Service.js`, `utils/AuthContext`, `src/Routes.jsx`, abas duplicadas em `pages/carretas`) e todo o resíduo do e-commerce Next.js (`src/app`, `src/lib`, `src/middleware.ts`, `*.tsx`, `next.config.mjs`, `next-env.d.ts`, `image-hosts.config.js`). Os `.sql` do legado foram para `supabase/schema/legado-ecommerce/`.
- Há agora um único `AuthContext` (`src/context/AuthContext.jsx`) e um único arquivo de rotas (`src/routes/routes.jsx`).

## Desempenho
- Telas carregadas sob demanda (`React.lazy`) e bibliotecas pesadas (Excel, gráficos, animações) em arquivos próprios.
- `DreDemonstrativo` saiu do barrel `components` (arrastava a biblioteca de Excel para todo mundo): importe de `components/DreDemonstrativo`.
- JavaScript baixado no primeiro acesso: de ~4,3 MB para ~1,6 MB.

## Dependências
- `react-router-dom` 6.0.2 → 6.30.x e `vite` 5.0.0 → 5.4.x (mesma versão principal).
- **Pendente:** `xlsx` 0.18.5 (npm) tem vulnerabilidades publicadas; a versão corrigida é distribuída fora do npm (cdn.sheetjs.com). Atualize numa máquina com acesso a essa fonte.

## Testes
- De 46 para 62 testes: frete GBI (5% cimento / 3% demais), resumo por empresa, normalização de cidade e mensagens de erro.
- Continuam sem teste automatizado: telas (componentes) e regras RLS do banco.
