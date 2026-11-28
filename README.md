# Controlo Financeiro

App web de controlo financeiro pessoal: registo de receitas e despesas com categorias, dashboard com saldo, gráfico mensal (receitas vs despesas) e donut de despesas por categoria.

## Stack

- **Backend:** Node.js + Express + SQLite (better-sqlite3)
- **Frontend:** HTML/CSS/JS puro (gráficos desenhados em canvas, sem dependências externas)
- **Deploy:** Docker + docker compose

## Como correr

No teu servidor com Docker:

```bash
docker compose up -d --build
```

A app fica disponível em `http://<ip-do-servidor>:8080`.

Os dados ficam guardados no volume `financas-data` (ficheiro SQLite em `/data/financas.db` dentro do container) e persistem entre reinícios.

## API

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/transactions` | Lista todos os movimentos (`?month=YYYY-MM` para filtrar) |
| POST | `/api/transactions` | Cria movimento: `{type: "income"|"expense", amount, category, description?, date: "YYYY-MM-DD"}` |
| DELETE | `/api/transactions/:id` | Apaga um movimento |
| GET | `/api/summary` | Totais, despesas por categoria e séries mensais |

## Configuração

| Variável | Predefinição | Descrição |
|---|---|---|
| `PORT` | `8080` | Porta do servidor |
| `DB_PATH` | `/data/financas.db` | Caminho da base de dados SQLite |

## Backup

```bash
docker exec financas sqlite3 /data/financas.db ".backup /data/backup.db"
docker cp financas:/data/backup.db ./backup-$(date +%F).db
```
