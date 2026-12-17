# Netão Freeroll

Agenda estática de freerolls com senhas públicas, publicada no GitHub Pages.

## Arquitetura

- GitHub Actions coleta dados públicos e gera `web/public/tournaments.json`.
- Next.js gera uma exportação estática em `web/out`.
- GitHub Pages publica o conteúdo em `https://netaocope.github.io/netao-freeroll/`.
- Não há Supabase, Redis, API serverless ou Vercel.

## Desenvolvimento

Use Node.js 22:

```sh
npm ci --prefix web --include=dev
npm run collect:tournaments --prefix web
npm run typecheck --prefix web
npm test --prefix web
npm run build --prefix web
```

O fluxo publicado roda a coleta, testes, typecheck e build em `.github/workflows/deploy-pages.yml`.
