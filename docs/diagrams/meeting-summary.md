# Do diário ao resumo da reunião

A prévia e o PDF saem do mesmo conteúdo, para que a família imprima o que viu na tela.

```mermaid
sequenceDiagram
    actor F as Família
    participant T as Tela Reunião
    participant R as Gerador do resumo
    participant D as Banco cifrado
    participant P as expo-print
    T->>D: busca registros, metas, apoios e revisões
    D-->>T: fatos
    F->>T: escolhe período e seções
    T->>R: montarResumo
    R-->>T: resumo inteiro, com "O que funcionou" primeiro
    F->>T: muda ou esconde um item, só no resumo
    T->>R: ajustarResumo
    R-->>T: resumo com os ajustes
    T->>R: paginarResumo
    R-->>T: linhas de uma folha A4 e quantos itens ficaram fora
    alt cabe em uma página
        T-->>F: prévia completa
    else passa de uma página
        T-->>F: prévia com seleção e aviso de que o texto completo tem tudo
    end
    F->>T: Ver o texto completo
    T->>R: textoDoResumo
    R-->>T: texto completo, com todos os itens
    F->>T: Copiar o texto
    T-->>F: texto na área de transferência
    F->>T: Compartilhar em PDF
    T->>P: HTML em A4, preto e branco, com as linhas da prévia
    P-->>T: arquivo temporário
    T-->>F: folha de compartilhamento
    T->>T: apaga o arquivo temporário
```
