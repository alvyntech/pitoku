// The entry still being written, one per profile. It is kept here because it is as sensitive as a saved
// entry, and this is the only encrypted place on the device.
export const draft = `
CREATE TABLE draft (
  profile_id TEXT PRIMARY KEY NOT NULL REFERENCES profile (id) ON DELETE CASCADE,
  content TEXT NOT NULL
) STRICT;
`
