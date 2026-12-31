# Do diário ao resumo da reunião

A prévia e o PDF saem do mesmo conteúdo, para que a família imprima o que viu na tela. O gerador e a tela já existem. Copiar o texto e exportar o PDF ainda são planejados.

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
    F->>T: copiar o texto
    T->>R: textoDoResumo
    R-->>T: texto completo, com todos os itens
    F->>T: exportar PDF
    T->>P: HTML em A4, preto e branco, com as linhas da prévia
    P-->>T: arquivo PDF
    T-->>F: folha de compartilhamento
```
