CREATE TABLE study_preferences (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  daily_new_card_limit INTEGER NOT NULL DEFAULT 10 CHECK (daily_new_card_limit BETWEEN 0 AND 100),
  time_zone TEXT NOT NULL CHECK (length(trim(time_zone)) BETWEEN 1 AND 100),
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE daily_card_introductions (
  card_id TEXT PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  local_date TEXT NOT NULL CHECK (local_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  introduced_at TEXT NOT NULL,
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE
) STRICT;

CREATE INDEX daily_card_introductions_local_date ON daily_card_introductions(local_date);
CREATE INDEX daily_card_introductions_session_id ON daily_card_introductions(session_id);