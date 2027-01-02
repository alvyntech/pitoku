# O app mantém a escolha de claro ou escuro

A Apple [recomenda](https://developer.apple.com/design/human-interface-guidelines/dark-mode) não ter um ajuste de modo só do app: a pessoa passa a ter dois lugares para mexer e pode achar que o app não respeita o aparelho. Com o redesenho para iOS, decidimos manter a escolha em Ajustes mesmo assim, com **Como no aparelho** já marcado. Quem nunca mexe nela tem o comportamento que a Apple pede. Quem tem sensibilidade à luz pode deixar só o Pitoku sempre claro ou sempre escuro, sem mudar o resto do celular.

O [PRD](../prd-pitoku.md#62-design-neuroinclusivo) pede um design neuroinclusivo, e controlar a luz faz parte disso. A escolha já vale para as cores, o teclado, o calendário e os avisos do sistema.

**Opções consideradas**

- Tirar a escolha e só seguir o aparelho: é o que a Apple pede, e seria menos código. Mas quem precisa de outro modo no Pitoku teria que mudar o celular inteiro, toda vez.
- Mandar a pessoa para os ajustes do iPhone: lá não há um modo por app. Ela sairia do Pitoku e mudaria todos os outros.

**Consequências**

- **Como no aparelho** continua sendo o padrão, também depois de **Apagar tudo** e quando a escolha guardada não pode ser lida.
- Toda cor nova precisa de um valor para cada modo, com o contraste conferido nos dois.
- A escolha é uma linha em Ajustes, e não uma pergunta nas boas-vindas.
- Nas lojas ou com as famílias, se ninguém usar os modos fixos, dá para reabrir esta decisão. O app não mede uso, então a resposta vem das entrevistas.
