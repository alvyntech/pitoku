# Protótipo

Protótipo interativo do Pitoku, feito para decidir fluxos e telas antes do app. Comece pelas [boas-vindas](onboarding.html) ou abra o [diário de exemplo](index.html), com um mês de registros fictícios.

No GitHub, use **Download raw file** e abra o HTML no navegador. `index.html`, `onboarding.html` e `ios.html` funcionam sozinhos, sem instalação nem internet. Para a [prévia em largura de celular](mobile.html), mantenha a pasta completa.

![Hoje, Novo registro, Plano escolar e Reunião no protótipo](../design/media/telas-do-prototipo.png)

## Redesenho para iOS

O [redesenho](ios.html) é uma proposta, ainda sem aprovação, para o app seguir o padrão do iOS. Os dados são fictícios.

- **Abas:** Hoje, Diário, Plano e Reunião ficam em uma barra flutuante de vidro, que só navega.
- **Registrar e Ajustes:** ficam no alto, à direita. A Ajuda fica dentro de Ajustes.
- **Calendário:** Hoje mostra a semana, e o Diário mostra o mês. O ponto marca um dia com registro. Um dia vazio não recebe marca nem cobrança.
- **Folhas:** Registrar, ver e filtrar abrem por cima da tela, com saída à vista.

Ao lado do celular, mude o tamanho da letra, a largura e a transparência. O modo claro ou escuro muda em Ajustes. No app, o vidro vem do sistema: o do navegador é uma imitação.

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

O código é descartável: responde a uma pergunta e não é a base do app. Edite [src/](src) e rode `node build.mjs` nesta pasta para refazer os quatro HTMLs. O redesenho fica em [src/ios/](src/ios). O símbolo vem de [branding/](../design/branding/README.md).

- `node testes/resumo.cjs` confere ordem, privacidade, volume e as cinco localidades do resumo.
- `node testes/fluxos.cjs` percorre os fluxos. Precisa do `jsdom` 29.
- `node testes/navegador.cjs` gera uma página que mede as telas em dez larguras.

Inter e Montserrat usam a licença SIL OFL, e os ícones são do Lucide. As licenças estão em [assets/](assets).
