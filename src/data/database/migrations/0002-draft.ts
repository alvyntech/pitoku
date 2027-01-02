// O registro que ainda está sendo escrito, um por perfil. Fica aqui porque é tão sensível quanto um
// registro guardado, e este é o único lugar cifrado do aparelho.
export const draft = `
CREATE TABLE draft (
  profile_id TEXT PRIMARY KEY NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  content TEXT NOT NULL
) STRICT;
`
