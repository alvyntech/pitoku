# Protótipo

Protótipo interativo do Pitoku, feito para decidir fluxos e telas antes do app. Comece pelas [boas-vindas](onboarding.html) ou abra o [diário de exemplo](index.html), com um mês de registros fictícios.

No GitHub, use **Download raw file** e abra o HTML no navegador. `index.html` e `onboarding.html` funcionam sozinhos, sem instalação nem internet. Para a [prévia em largura de celular](mobile.html), mantenha a pasta completa.

![Hoje, Novo registro, Plano escolar e Reunião no protótipo](../design/media/telas-do-prototipo.png)

## Roteiro de três minutos

1. Em **Hoje**, toque em **Dia completo**. O registro aparece na hora. Use **Desfazer**.
2. Escolha **Funcionou**, escreva uma frase e toque em **Guardar no diário**.
3. Em **Diário**, filtre por **Aguardando resposta**, abra a conversa e marque a resposta.
4. Em **Plano escolar**, veja a meta em aberto e a pergunta pronta. Depois, abra **Revisar apoios**.
5. Em **Reunião**, mude o período e as seções e baixe o PDF. Há um [exemplo pronto](materiais/resumo-exemplo.pdf).

## O que vale para a v1

| Tela | Requisito | Na v1? |
|---|---|---|
| Boas-vindas | RF-01 | Sim |
| Hoje, novo registro | RF-04 | Sim |
| Diário | RF-06 | Sim |
| Plano escolar | RF-03 | Sim |
| Apoios da semana | RF-05 | Sim |
| Reunião, PDF e texto | RF-07 | Sim |
| Ajustes, cópia cifrada, apagar tudo | RF-08 | Sim |
| Localidade | RF-02 | Sim, só o Brasil |
| Ajuda | RF-09 | Sim |
| Perfis da família | RF-10 | Não, fase 2 |
| Voz do jovem | RF-12 | Não, fase 2 |
| Preparar um e-mail | RF-14 | Não, fase 2 |

As três telas iniciais em comparação são [A · Hoje](index.html?variant=A), [B · Registro](index.html?variant=B) e [C · Histórico](index.html?variant=C). A proposta é a A, que deixa os seis registros à vista.

## O que ele só simula

**Use apenas dados fictícios.** Os registros ficam na memória da aba e somem ao recarregar. Não há banco cifrado, app nativo nem instalação. Faltam teste em aparelho físico, leitor de tela, revisão com famílias e medição dos tempos do PRD.

## Mudar

O código é descartável: responde a uma pergunta e não é a base do app. Edite [src/](src) e rode `node build.mjs` nesta pasta para refazer os três HTMLs. O símbolo vem de [branding/](../design/branding/README.md).

- `node testes/resumo.cjs` confere ordem, privacidade, volume e as cinco localidades do resumo.
- `node testes/fluxos.cjs` percorre os fluxos. Precisa do `jsdom` 29.
- `node testes/navegador.cjs` gera uma página que mede as telas em dez larguras.

Inter e Montserrat usam a licença SIL OFL, e os ícones são do Lucide. As licenças estão em [assets/](assets).
