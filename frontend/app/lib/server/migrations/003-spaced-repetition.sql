ALTER TABLE card_progress ADD COLUMN due_at TEXT;
ALTER TABLE card_progress ADD COLUMN algorithm_id TEXT;
ALTER TABLE card_progress ADD COLUMN algorithm_state TEXT NOT NULL DEFAULT '{}';

ALTER TABLE rating_events ADD COLUMN previous_due_at TEXT;
ALTER TABLE rating_events ADD COLUMN previous_algorithm_id TEXT;
ALTER TABLE rating_events ADD COLUMN previous_algorithm_state TEXT;

CREATE INDEX card_progress_due_at ON card_progress(due_at);