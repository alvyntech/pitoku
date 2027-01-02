# Partes do aplicativo

Tudo acontece dentro do aparelho. As telas chamam regras puras, e só a camada de dados toca no banco cifrado. É a estrutura planejada para a v1, a mesma do Tralalá.

```mermaid
flowchart TB
    subgraph Aparelho
        T["Telas: Boas-vindas · Hoje · Diário · Plano · Reunião · Ajustes · Ajuda · Sobre"]
        R["Regras: registro · revisão semanal · resumo · cópia"]
        L["Localidade: vocabulário, anos escolares e fontes"]
        D["Dados: repositórios e migrações"]
        B[("SQLite + SQLCipher")]
        K["Cofre do sistema: chave do banco"]
    end
    T --> R
    T --> L
    R --> L
    T --> D
    R -.->|tipos| D
    D --> B
    K -->|abre| B
    M["Banco na memória, só para conferir a cópia"]
    D --> M
    T -->|folha de compartilhamento ou pasta| S["PDF, texto ou cópia cifrada"]
```

## Telas e caminhos

```mermaid
flowchart LR
    V["Boas-vindas"] -->|apelido e ano escolar| H
    subgraph Abas
        H["Hoje"]
        D["Diário"]
        P["Plano escolar"]
        R["Reunião"]
    end
    H -->|outros cinco tipos| N["Novo registro"]
    Abas -->|Registrar| N
    N -->|guardado, com Desfazer| H
    D & H -->|toque em um registro| E["Registro"]
    E -->|Editar| F["Editar registro"]
    F -->|guardado, com a versão anterior| E
    P -->|Revisar apoios| S["Apoios da semana"]
    Abas -->|alto da tela| J["Ajustes"]
    J & P --> A["Ajuda"]
    J --> G["Guardar uma cópia"]
    J --> C["Trazer uma cópia"]
    C -->|diário trocado| H
    J --> X["Apagar tudo"]
    X -->|duas confirmações| V
    J --> O["Sobre o Pitoku"]
    O --> Z["Licenças"]
    V -->|já tenho uma cópia| H
    I["O diário não abre"] -->|começar de novo| V
    I -->|trazer uma cópia| H
```

**Dia completo** não abre outra tela: Hoje guarda na hora e mostra o Desfazer.

As boas-vindas aparecem só quando não há perfil. Elas não têm rota: ficam na [porta](../../src/features/profile/ProfileGate.tsx) em volta de todas as telas, então nenhum link passa na frente delas.

A tela **O diário não abre** também não tem rota. Os dois caminhos dela só aparecem em algumas falhas e pedem duas confirmações ([ADR 0005](../adr/0005-chave-e-backup-do-banco.md)).

Voz do jovem, Perfis da família e Preparar um e-mail são da fase 2 e não têm rota. Um endereço que não existe abre Hoje.

## Regras

As regras não importam React, Expo nem o banco, para que o gerador de resumo possa ser testado sem simulador.
