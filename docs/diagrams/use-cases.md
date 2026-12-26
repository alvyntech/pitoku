# Quem usa o Pitoku na v1

A família registra e prepara a reunião. A escola nunca acessa o app: recebe só o resumo que a família decidir levar. O diagrama mostra o que a v1 deve cobrir. Por enquanto, dá para criar o diário e guardar ou restaurar uma cópia dele.

```mermaid
flowchart LR
    F([Família])
    E([Escola])
    subgraph Pitoku["Pitoku, no aparelho da família"]
        A[Criar o diário com apelido e ano escolar]
        B[Registrar o dia]
        C[Cadastrar metas e apoios]
        D[Revisar os apoios da semana]
        G[Rever o diário e as pendências]
        H[Preparar o resumo da reunião]
        I[Guardar, restaurar ou apagar tudo]
    end
    F --> A & B & C & D & G & H & I
    H -->|PDF ou papel, levado pela família| E
```

Voz do jovem, vários perfis, anexos, sincronização e modelos de e-mail entram na fase 2 ([PRD](../prd-pitoku.md#5-requisitos-funcionais-por-fase)).
