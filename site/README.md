# Site do Pitoku

A página pública, em <https://pitoku.alvyntech.com>. HTML e CSS escritos à mão: não há build, JavaScript, cookie nem recurso de outra empresa.

| Arquivo | O que é |
|---|---|
| `index.html` | A página inicial |
| `privacidade/` | A [política de privacidade](../docs/privacidade/README.md). As lojas vão apontar para este endereço: não mude |
| `estilo.css` | As cores repetem [a marca](../docs/design/branding/README.md) |
| `telas/` | Telas do [protótipo](../docs/prototype/README.md), sem a aba “Voz do jovem”, que é da fase 2 |
| `desenhos/` | Ícones dos registros, o passarinho e a folha de exemplo, exportados do protótipo. O app gera dos ícones os PNG de `assets/registros/`: se mudar um, rode `npm run icones` |
| `simbolo.svg`, `icone.svg`, `icone-180.png` | Cópias da marca |
| `compartilhar.png` | A imagem de quando alguém manda o link, 1200 × 630 |
| `fontes/` | Inter e Montserrat, com a licença OFL |

## Ver no computador

```bash
python3 -m http.server 8000 --directory site
```

## Ao mudar

- **Diga só o que existe.** O app ainda está sendo feito. Não escreva data de lançamento, número, depoimento, promessa de resultado, diagnóstico nem terapia.
- Quando o app existir, troque as telas do protótipo pelas dele.
- A política descreve o que o código faz. Mudou o app, releia a página e troque a data no alto. A [avaliação de impacto](../docs/privacidade/avaliacao-de-impacto.md) diz o que conferir.
- `node scripts/conferir-site.mjs` confere o aviso, os links e se nada é carregado de fora. O pull request roda o mesmo comando quando o site muda.

## Publicar

Com `gcloud auth login` feito e a mudança commitada:

```bash
bash scripts/publicar-site.sh
```

O site fica na máquina `alvyntech-web`, junto com o alvyntech.com e atrás da Cloudflare. O servidor, o domínio e os cabeçalhos são configurados em `deploy/`, no repositório `alvyntech/site`. Quem garante a frase “não usa cookies nem mede visitas” é o servidor, com uma CSP sem scripts e `no-transform`. O script de publicação confere os dois, na página inicial e na política.
