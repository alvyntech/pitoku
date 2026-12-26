// O registro que ainda está sendo escrito, um por perfil. Fica aqui porque é tão sensível quanto um
// registro guardado, e este é o único lugar cifrado do aparelho.
export const rascunho = `
CREATE TABLE rascunho (
  perfil_id TEXT PRIMARY KEY NOT NULL REFERENCES perfil (id) ON DELETE CASCADE,
  conteudo TEXT NOT NULL
) STRICT;
`
