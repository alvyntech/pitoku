// Datas são texto em AAAA-MM-DD, e instantes são ISO 8601 em UTC. Nulo é o que não foi informado.
export const initial = `
CREATE TABLE profile (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL,
  grade INTEGER NOT NULL,
  region TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE goal (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  criterion TEXT,
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX goal_by_profile ON goal (profile_id);

CREATE TABLE support (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX support_by_profile ON support (profile_id);

CREATE TABLE weekly_review (
  support_id TEXT NOT NULL REFERENCES support (id) ON DELETE CASCADE,
  week TEXT NOT NULL,
  answer TEXT NOT NULL CHECK (answer IN ('yes', 'partly', 'no', 'not_sure')),
  PRIMARY KEY (support_id, week)
) STRICT;

CREATE TABLE entry (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (
    type IN ('full_day', 'short_day', 'stay_home', 'incident', 'chat', 'worked')
  ),
  date TEXT NOT NULL,
  note TEXT,
  role TEXT,
  channel TEXT,
  hours_out REAL CHECK (hours_out BETWEEN 0 AND 24),
  waiting INTEGER NOT NULL DEFAULT 0 CHECK (waiting IN (0, 1)),
  replied_on TEXT,
  support_id TEXT REFERENCES support (id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
) STRICT;
CREATE INDEX entry_by_profile ON entry (profile_id, date);
CREATE INDEX entry_by_support ON entry (support_id);

CREATE TABLE entry_version (
  id TEXT PRIMARY KEY NOT NULL,
  entry_id TEXT NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  changed_at TEXT NOT NULL
) STRICT;
CREATE INDEX entry_version_by_entry ON entry_version (entry_id);
`
