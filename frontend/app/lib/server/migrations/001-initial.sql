CREATE TABLE app_metadata (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;

CREATE TABLE cards (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('word-explanation', 'phrase-correction')),
  origin TEXT NOT NULL CHECK (origin IN ('bundled', 'learner')),
  cefr_level TEXT CHECK (cefr_level IS NULL OR cefr_level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  term TEXT,
  incorrect_phrase TEXT,
  corrected_phrase TEXT,
  explanation TEXT NOT NULL CHECK (length(trim(explanation)) BETWEEN 1 AND 20000),
  reviewed INTEGER CHECK (reviewed IS NULL OR reviewed = 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (kind = 'word-explanation' AND term IS NOT NULL AND length(trim(term)) BETWEEN 1 AND 20000
      AND incorrect_phrase IS NULL AND corrected_phrase IS NULL AND reviewed IS NULL)
    OR
    (kind = 'phrase-correction' AND term IS NULL AND incorrect_phrase IS NOT NULL
      AND corrected_phrase IS NOT NULL AND incorrect_phrase <> corrected_phrase AND reviewed = 1)
  ),
  CHECK (
    (origin = 'bundled' AND cefr_level IS NOT NULL)
    OR
    (origin = 'learner' AND cefr_level IS NULL AND kind = 'word-explanation')
  )
) STRICT;

CREATE TABLE card_progress (
  card_id TEXT PRIMARY KEY REFERENCES cards(id) ON DELETE CASCADE,
  mastery TEXT NOT NULL CHECK (mastery IN ('learning', 'mastered')),
  last_rating TEXT CHECK (last_rating IS NULL OR last_rating IN ('hard', 'good', 'easy')),
  last_rated_at TEXT,
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  updated_at TEXT NOT NULL,
  CHECK ((last_rating IS NULL) = (last_rated_at IS NULL))
) STRICT;

CREATE TABLE card_sources (
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL,
  PRIMARY KEY (card_id, source_id)
) STRICT;

CREATE TABLE study_sessions (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('active', 'completed')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  current_side TEXT NOT NULL CHECK (current_side IN ('front', 'back')),
  CHECK ((status = 'completed') = (completed_at IS NOT NULL))
) STRICT;

CREATE UNIQUE INDEX one_active_study_session ON study_sessions(status) WHERE status = 'active';

CREATE TABLE session_cards (
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES cards(id),
  starting_position INTEGER NOT NULL CHECK (starting_position >= 0),
  PRIMARY KEY (session_id, card_id),
  UNIQUE (session_id, starting_position)
) STRICT;

CREATE TABLE session_queue (
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES cards(id),
  position INTEGER NOT NULL CHECK (position >= 0),
  PRIMARY KEY (session_id, card_id),
  UNIQUE (session_id, position)
) STRICT;

CREATE TABLE rating_events (
  id TEXT PRIMARY KEY,
  command_id TEXT NOT NULL UNIQUE,
  session_id TEXT NOT NULL REFERENCES study_sessions(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL REFERENCES cards(id),
  rating TEXT NOT NULL CHECK (rating IN ('hard', 'good', 'easy')),
  sequence INTEGER NOT NULL CHECK (sequence > 0),
  committed_at TEXT NOT NULL,
  reversed_at TEXT,
  previous_mastery TEXT NOT NULL CHECK (previous_mastery IN ('learning', 'mastered')),
  previous_last_rating TEXT CHECK (previous_last_rating IS NULL OR previous_last_rating IN ('hard', 'good', 'easy')),
  previous_last_rated_at TEXT,
  previous_review_count INTEGER NOT NULL CHECK (previous_review_count >= 0),
  previous_queue_position INTEGER NOT NULL CHECK (previous_queue_position >= 0),
  UNIQUE (session_id, sequence),
  CHECK ((previous_last_rating IS NULL) = (previous_last_rated_at IS NULL))
) STRICT;

CREATE INDEX rating_events_card_time ON rating_events(card_id, committed_at);

CREATE TABLE mutation_commands (
  command_id TEXT PRIMARY KEY,
  operation TEXT NOT NULL,
  payload_fingerprint TEXT NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT;