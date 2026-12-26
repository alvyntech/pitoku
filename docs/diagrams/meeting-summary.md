# Do diário ao resumo da reunião

A prévia e o PDF saem do mesmo conteúdo, para que a família imprima o que viu na tela. Fluxo planejado para a v1.

```mermaid
sequenceDiagram
    actor F as Família
    participant T as Tela Reunião
    participant R as Gerador do resumo
    participant D as Banco cifrado
    participant P as expo-print
    F->>T: escolhe período e seções
    T->>D: busca registros, metas e revisões do período
    D-->>T: fatos
    T->>R: monta o resumo
    R-->>T: "O que funcionou" primeiro, depois as outras seções
    alt cabe em uma página
        T-->>F: prévia completa
    else passa de uma página
        T-->>F: prévia com seleção e aviso de que o texto completo tem tudo
    end
    F->>T: exportar PDF
    T->>P: HTML em A4, preto e branco
    P-->>T: arquivo PDF
    T-->>F: folha de compartilhamento
```
