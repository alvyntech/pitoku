# Migrações e consultas em SQL, sem ORM

O plano previa o Drizzle ORM, como no Tralalá. Com o modelo desenhado, são seis tabelas e consultas curtas, e decidimos escrever o SQL direto sobre o `expo-sqlite`. As migrações são uma lista em ordem, e a versão do banco fica em `PRAGMA user_version`. O mesmo código roda nos testes contra um SQLite de verdade, o do Node, sem simulador.

**Opções consideradas**

- Drizzle ORM: traria as consultas com tipo e as migrações geradas. Em troca, pede duas dependências, uma mudança no empacotador para ler arquivos `.sql` e uma tabela própria de controle. Ele não resolveria sozinho a fila de escritas nem o cuidado com as chaves estrangeiras.

**Como funciona**

- Cada migração roda em uma transação, com a troca da versão junto. Se falhar, o banco fica como estava, e o app explica.
- As chaves estrangeiras ficam desligadas durante as migrações, porque refazer uma tabela com elas ligadas apagaria em cascata o que aponta para ela. Antes de confirmar, `PRAGMA foreign_key_check` procura ligações quebradas. Depois elas são ligadas.
- Um banco feito por um app mais novo não é aberto nem alterado. A tela pede a versão mais recente.
- Toda escrita passa por uma fila, em `inTransaction()`. Na mesma conexão, uma escrita solta entraria na transação de outra. O `withExclusiveTransactionAsync` do `expo-sqlite` abre outra conexão, sem a chave do SQLCipher, e por isso não serve.

**Consequências**

- Os tipos das linhas são escritos à mão. Os testes dos repositórios conferem se o que foi guardado volta igual.
- Uma migração publicada não muda mais. Para corrigir, acrescente outra.
- As versões anteriores de um registro ficam em JSON. Uma migração que mude o nome ou o sentido de um campo do registro precisa mudar também esse JSON.
