# Partes do aplicativo

Tudo acontece dentro do aparelho. As telas chamam regras puras, e só a camada de dados toca no banco cifrado. É a estrutura planejada para a v1, a mesma do Tralalá.

```mermaid
flowchart TB
    subgraph Aparelho
        T["Telas: Hoje · Diário · Plano · Reunião · Ajustes · Ajuda"]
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
    T -->|folha de compartilhamento| S["PDF, texto ou cópia cifrada"]
```

## Telas e caminhos

```mermaid
flowchart LR
    subgraph Abas
        H["Hoje"]
        D["Diário"]
        P["Plano escolar"]
        R["Reunião"]
    end
    Abas -->|Registrar| N["Novo registro"]
    Abas -->|menu| A["Ajuda"]
    Abas -->|menu| J["Ajustes"]
```

Voz do jovem, Perfis da família e Preparar um e-mail são da fase 2 e não têm rota. Um endereço que não existe abre Hoje.

## Regras

As regras não importam React, Expo nem o banco, para que o gerador de resumo possa ser testado sem simulador.
