// Datas são texto em AAAA-MM-DD, e instantes são ISO 8601 em UTC. Nulo é o que não foi informado.
export const inicial = `
CREATE TABLE perfil (
  id TEXT PRIMARY KEY NOT NULL,
  apelido TEXT NOT NULL,
  ano_escolar INTEGER NOT NULL,
  localidade TEXT NOT NULL,
  criado_em TEXT NOT NULL
) STRICT;

CREATE TABLE meta (
  id TEXT PRIMARY KEY NOT NULL,
  perfil_id TEXT NOT NULL REFERENCES perfil (id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  criterio TEXT,
  arquivada INTEGER NOT NULL DEFAULT 0 CHECK (arquivada IN (0, 1)),
  criado_em TEXT NOT NULL
) STRICT;
CREATE INDEX meta_do_perfil ON meta (perfil_id);

CREATE TABLE apoio (
  id TEXT PRIMARY KEY NOT NULL,
  perfil_id TEXT NOT NULL REFERENCES perfil (id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  arquivado INTEGER NOT NULL DEFAULT 0 CHECK (arquivado IN (0, 1)),
  criado_em TEXT NOT NULL
) STRICT;
CREATE INDEX apoio_do_perfil ON apoio (perfil_id);

CREATE TABLE revisao_semanal (
  apoio_id TEXT NOT NULL REFERENCES apoio (id) ON DELETE CASCADE,
  semana TEXT NOT NULL,
  resposta TEXT NOT NULL CHECK (resposta IN ('sim', 'parte', 'nao', 'nao_sei')),
  PRIMARY KEY (apoio_id, semana)
) STRICT;

CREATE TABLE registro (
  id TEXT PRIMARY KEY NOT NULL,
  perfil_id TEXT NOT NULL REFERENCES perfil (id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (
    tipo IN ('dia_completo', 'dia_encurtado', 'ficar_em_casa', 'incidente', 'conversa', 'funcionou')
  ),
  data TEXT NOT NULL,
  nota TEXT,
  papel TEXT,
  meio TEXT,
  horas_fora REAL CHECK (horas_fora BETWEEN 0 AND 24),
  aguardando_resposta INTEGER NOT NULL DEFAULT 0 CHECK (aguardando_resposta IN (0, 1)),
  respondida_em TEXT,
  apoio_id TEXT REFERENCES apoio (id) ON DELETE SET NULL,
  criado_em TEXT NOT NULL
) STRICT;
CREATE INDEX registro_do_perfil ON registro (perfil_id, data);
CREATE INDEX registro_do_apoio ON registro (apoio_id);

CREATE TABLE registro_versao (
  id TEXT PRIMARY KEY NOT NULL,
  registro_id TEXT NOT NULL REFERENCES registro (id) ON DELETE CASCADE,
  conteudo TEXT NOT NULL,
  alterado_em TEXT NOT NULL
) STRICT;
CREATE INDEX registro_versao_do_registro ON registro_versao (registro_id);
`
