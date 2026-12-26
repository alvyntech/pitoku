# O que o banco guarda

Um perfil tem metas, apoios e registros. A revisão semanal liga um apoio a uma semana. Modelo proposto para a v1; os nomes definitivos nascem com a primeira migração.

```mermaid
erDiagram
    PERFIL ||--o{ META : tem
    PERFIL ||--o{ APOIO : tem
    PERFIL ||--o{ REGISTRO : tem
    APOIO ||--o{ REVISAO_SEMANAL : recebe
    APOIO |o--o{ REGISTRO : "ajudou em"
    REGISTRO ||--o{ REGISTRO_VERSAO : guarda

    PERFIL {
        text id PK
        text apelido
        int ano_escolar
        text localidade "br, on, bc, sk, qc"
    }
    META {
        text id PK
        text perfil_id FK
        text texto
        text criterio "vazio = em aberto"
        bool arquivada
    }
    APOIO {
        text id PK
        text perfil_id FK
        text texto
        bool arquivado
    }
    REVISAO_SEMANAL {
        text apoio_id PK
        text semana PK "data da segunda-feira"
        text resposta "sim, parte, nao, nao_sei"
    }
    REGISTRO {
        text id PK
        text perfil_id FK
        text tipo "seis tipos"
        text data
        text nota
        text papel "nunca um nome"
        text meio
        real horas_fora
        bool aguardando_resposta
        text apoio_id FK
    }
    REGISTRO_VERSAO {
        text id PK
        text registro_id FK
        text conteudo "versão anterior"
        text alterado_em
    }
```

- Não há nome completo, data de nascimento, foto nem diagnóstico.
- A v1 mostra um perfil só, mas as tabelas já apontam para `perfil_id`, para que a fase 2 (RF-10) não exija refazer o banco.
- Preferências de tema e movimento ficam fora deste banco.
