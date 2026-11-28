# Finanças Pessoais

PWA de controlo financeiro pessoal: gastos, entradas, transferências e ETFs, mês a mês.

## Características

- App 100% offline num único `index.html` (sem dependências externas)
- Instalável no telemóvel/desktop (manifest + service worker)
- Dados guardados no `localStorage` do browser (por dispositivo)
- Suporte claro/escuro automático

## Estrutura

```
web/            # conteúdo servido pelo nginx
  index.html    # a app completa
  manifest.json
  sw.js         # service worker (cache offline)
  icons/
docker-compose.yml
```

## Como correr

No servidor, na pasta do projeto:

```bash
docker compose up -d
```

Fica disponível em `http://<ip-do-servidor>:8090`.

### Servir do NAS

O compose serve a pasta local `./web`. Para servir diretamente de uma partilha do NAS, substitui o volume no `docker-compose.yml`:

```yaml
    volumes:
      - /srv/dev-disk-by-uuid-XXXX/rui/financas/web:/usr/share/nginx/html:ro
```

## Notas importantes

- **Os dados vivem no browser** (localStorage): limpar dados do site ou mudar de dispositivo apaga os registos. Faz backups periódicos com a funcionalidade de exportar da app, se existir.
- **Atualizações:** ao mudar o `index.html`, aumenta a versão do cache no `sw.js` (ex.: `financas-v3`) para os utilizadores receberem a nova versão.
