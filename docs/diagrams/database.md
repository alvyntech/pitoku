# O que o banco guarda

Um perfil tem metas, apoios e registros. A revisão semanal liga um apoio a uma semana. As tabelas nascem nas [migrações](../../src/data/database/migrations/index.ts), e um teste confere se este diagrama tem as mesmas tabelas e colunas.

```mermaid
erDiagram
    PROFILE ||--o{ GOAL : tem
    PROFILE ||--o{ SUPPORT : tem
    PROFILE ||--o{ ENTRY : tem
    PROFILE ||--o| DRAFT : "está escrevendo"
    SUPPORT ||--o{ WEEKLY_REVIEW : recebe
    SUPPORT |o--o{ ENTRY : "ajudou em"
    ENTRY ||--o{ ENTRY_VERSION : guarda

    PROFILE {
        text id PK
        text nickname
        int grade "posição na lista da localidade"
        text region "código, como br"
        text created_at
    }
    GOAL {
        text id PK
        text profile_id FK
        text text
        text criterion "nulo = em aberto"
        bool archived
        text created_at
    }
    SUPPORT {
        text id PK
        text profile_id FK
        text text
        bool archived
        text created_at
    }
    WEEKLY_REVIEW {
        text support_id PK, FK
        text week PK "data da segunda-feira"
        text answer "yes, partly, no, not_sure"
    }
    ENTRY {
        text id PK
        text profile_id FK
        text type "seis tipos"
        text date
        text note
        text role "código, nunca um nome"
        text channel "código"
        real hours_out
        bool waiting
        text replied_on "data da resposta"
        text support_id FK
        text created_at
    }
    ENTRY_VERSION {
        text id PK
        text entry_id FK
        text content "versão anterior, em JSON"
        text changed_at
    }
    DRAFT {
        text profile_id PK, FK
        text content "registro ainda não guardado, em JSON"
    }
```

- Não há nome completo, data de nascimento, foto nem diagnóstico.
- A v1 mostra um perfil só, mas as tabelas já apontam para `profile_id`, para que a fase 2 (RF-10) não exija refazer o banco.
- Em um registro, a família só precisa informar a data. O tipo vem do botão tocado, e o que não foi informado fica nulo.
- Tipo, papel, meio e resposta são códigos. O nome que aparece vem dos textos e da localidade.
- Editar um registro guarda a versão anterior na mesma transação. Apagar o registro apaga também as versões, na hora. O **Desfazer** fica na memória, e não no banco.
- O rascunho é um por perfil e sai na mesma transação que guarda o registro.
- Metas e apoios saem do plano por arquivamento, e não são apagados. As revisões e os registros continuam ligados a eles.
- Datas usam AAAA-MM-DD, sem fuso. Os campos `created_at` e `changed_at` guardam o instante, em UTC.
- Preferências de tema e movimento ficam fora deste banco.
