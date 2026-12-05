# CicloGov — Plataforma Estratégica de Ciclo de Estudos para Concursos

Plataforma Full-Stack (Next.js 16 + TypeScript + Prisma + SQLite) para organização de estudos para concursos públicos com foco em editais reais, modo pós-edital com revisão por banca, importação de cadernos de questões e segurança cibernética.

## Funcionalidades

- **Ciclo Base por Carreira**: Auditor Fiscal, Auditor de Controle, Policial Federal, PRF, Polícia Civil, Delegado de Polícia, Polícia Militar e Analista de Tribunais de Justiça (TJ).
- **Busca em Bancas Organizadoras**: Consulta nos portais (Cebraspe, FGV, Vunesp, PCI Concursos) e referências dos últimos editais de cada carreira.
- **Modo Pós-Edital & Cronograma de Revisão**: Upload de edital em PDF ou texto programático, detecção automática de banca e geração de cronograma de revisão com **provas anteriores** e **questões inéditas no perfil da banca**.
- **Importação de Cadernos (Tec Concursos / QConcursos)**: Suporte a PDF, CSV, Excel (`.xlsx`), JSON e texto colado (questões resolvidas ou pendentes), recalculando automaticamente as prioridades do ciclo e gerando indicações de estudo.
- **Segurança Cibernética**: Senhas com hash `bcrypt` (custo 12), sessões `HttpOnly` JWT (HS256), proteção contra força bruta (rate limiting + bloqueio após 5 falhas), validação `Zod` e trilha de auditoria (`SecurityLog`).

## Como executar localmente

```bash
npm install
npx prisma db push
npm run dev
```

Acesse `http://localhost:3000`.
