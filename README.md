# FoodManager Pro

Aplicativo web de gestao para restaurante industrial com dashboard gerencial, vendas, estoque, fornecedores, planner e relatorios.

## Stack

- Frontend: React + Vite + Tailwind + Recharts + Axios
- Backend: Node.js + Express + Prisma
- Banco: PostgreSQL
- Upload/Parsing: Multer + pdf-parse (PDF) + csv-parse (pedidos em CSV)

## Arquitetura (camadas)

Backend organizado em:

- `src/routes`: rotas REST
- `src/controllers`: entrada HTTP
- `src/services`: regras de negocio
- `src/repositories`: acesso ao banco
- `src/config`: client Prisma
- `src/utils`: parser de PDF/CSV e helpers

## Como subir o banco (PostgreSQL)

Na raiz do projeto:

```bash
docker compose up -d
```

## Configurar backend

Arquivo `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/foodmanager_pro?schema=public"
PORT=3001
```

Comandos:

```bash
cd backend
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run dev
```

## Configurar frontend

```bash
cd frontend
npm install
npm run dev
```

## Rodar tudo da raiz

```bash
npm install
npm run dev
```

## Endpoints principais

- `GET /health`
- `GET /dashboard/metrics`
- `GET /dashboard/charts`
- `GET/POST /vendas`
- `GET/POST /estoque`
- `POST /estoque/:itemId/movimentacoes`
- `GET/POST /fornecedores`
- `POST /fornecedores/:supplierId/pedidos`
- `PATCH /pedidos/:orderId/status`
- `POST /fornecedores/import/orders-file` (CSV)
- `GET/POST /planner`
- `PATCH /planner/:id/concluir`
- `POST /upload-pdf/preview` (drag-and-drop PDF)
- `POST /upload-pdf/confirm`
- `GET /relatorios/vendas.csv`

## Fluxo de upload PDF (vendas)

1. Arraste PDF no modulo de Vendas
2. Backend faz parsing e retorna preview (data/refeicoes/valor)
3. Usuario confirma
4. Sistema grava venda e atualiza dashboard

## Funcionalidades implementadas

- Dashboard com KPIs: refeicoes, faturamento, ticket medio, CPV, estoque critico e crescimento
- Graficos: vendas diarias, vendas mensais, consumo estimado, estoque vs minimo, faturamento acumulado
- Alertas inteligentes basicos: queda > 2%, estoque critico, pedido pendente
- Planner com criacao, conclusao, filtro por tipo e calendario mensal
- Estoque com cadastro, movimentacao manual e projecao de dias restantes
- Movimentacao automatica de estoque via regras de consumo ao registrar venda
- Fornecedores com pedidos e status (Pendente/Enviado/Recebido)
- Importacao de pedidos por arquivo CSV
- Exportacao CSV de vendas

## Observacoes

- Para movimentacao automatica precisa cadastrar regras em `RecipeConsumption` no banco.
- O parser de PDF usa regex generica. Ajuste conforme layout real dos seus PDFs.
