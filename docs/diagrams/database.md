# O que o banco guarda

Um perfil tem metas, apoios e registros. A revisão semanal liga um apoio a uma semana. As tabelas nascem nas [migrações](../../src/data/database/migrations/index.ts), e um teste confere se este diagrama tem as mesmas tabelas e colunas.

```mermaid
erDiagram
    PERFIL ||--o{ META : tem
    PERFIL ||--o{ APOIO : tem
    PERFIL ||--o{ REGISTRO : tem
    PERFIL ||--o| RASCUNHO : "está escrevendo"
    APOIO ||--o{ REVISAO_SEMANAL : recebe
    APOIO |o--o{ REGISTRO : "ajudou em"
    REGISTRO ||--o{ REGISTRO_VERSAO : guarda

    PERFIL {
        text id PK
        text apelido
        int ano_escolar "posição na lista da localidade"
        text localidade "código, como br"
        text criado_em
    }
    META {
        text id PK
        text perfil_id FK
        text texto
        text criterio "nulo = em aberto"
        bool arquivada
        text criado_em
    }
    APOIO {
        text id PK
        text perfil_id FK
        text texto
        bool arquivado
        text criado_em
    }
    REVISAO_SEMANAL {
        text apoio_id PK, FK
        text semana PK "data da segunda-feira"
        text resposta "sim, parte, nao, nao_sei"
    }
    REGISTRO {
        text id PK
        text perfil_id FK
        text tipo "seis tipos"
        text data
        text nota
        text papel "código, nunca um nome"
        text meio "código"
        real horas_fora
        bool aguardando_resposta
        text respondida_em "data da resposta"
        text apoio_id FK
        text criado_em
    }
    REGISTRO_VERSAO {
        text id PK
        text registro_id FK
        text conteudo "versão anterior, em JSON"
        text alterado_em
    }
    RASCUNHO {
        text perfil_id PK, FK
        text conteudo "registro ainda não guardado, em JSON"
    }
```

- Não há nome completo, data de nascimento, foto nem diagnóstico.
- A v1 mostra um perfil só, mas as tabelas já apontam para `perfil_id`, para que a fase 2 (RF-10) não exija refazer o banco.
- Em um registro, a família só precisa informar a data. O tipo vem do botão tocado, e o que não foi informado fica nulo.
- Tipo, papel, meio e resposta são códigos. O nome que aparece vem dos textos e da localidade.
- Editar um registro guarda a versão anterior na mesma transação. Apagar o registro apaga também as versões, na hora. O **Desfazer** fica na memória, e não no banco.
- O rascunho é um por perfil e sai na mesma transação que guarda o registro.
- Metas e apoios saem do plano por arquivamento, e não são apagados. As revisões e os registros continuam ligados a eles.
- Datas usam AAAA-MM-DD, sem fuso. Os campos `criado_em` e `alterado_em` guardam o instante, em UTC.
- Preferências de tema e movimento ficam fora deste banco.
