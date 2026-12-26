# Na v1, os dados ficam só no aparelho

O diário guarda incidentes, conversas com a escola e observações sobre uma criança. Decidimos que a v1 não tem conta, servidor, sincronização nem ferramenta de medição de terceiros: tudo fica no aparelho da família, e o app funciona inteiro sem internet. Assim a Alvyn Tech não recebe esses dados, e a família não depende de nós para lê-los ou apagá-los.

**Opções consideradas**

- Conta com sincronização desde o início: resolve a troca de aparelho e o uso por dois cuidadores, mas exige servidor, base legal e cifragem de ponta a ponta antes de sabermos se a família usa o diário. Fica para a fase 2 (RF-13).

**Consequências**

- Quem perde o aparelho sem ter guardado uma cópia cifrada perde o diário. Por isso exportar **e restaurar** fazem parte da v1 (RF-08), e o app precisa dizer isso com clareza.
- Não há como medir o uso à distância. As métricas do beta vêm de conversas e do que cada família decidir contar.
- Qualquer SDK novo que envie dados reabre esta decisão.

Fonte: [PRD, seções 5 a 7](../prd-pitoku.md#5-requisitos-funcionais-por-fase).
