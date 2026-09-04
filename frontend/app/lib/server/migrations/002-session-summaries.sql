ALTER TABLE study_sessions ADD COLUMN summary_starting_count INTEGER NOT NULL DEFAULT 0 CHECK (summary_starting_count >= 0);
ALTER TABLE study_sessions ADD COLUMN summary_hard INTEGER NOT NULL DEFAULT 0 CHECK (summary_hard >= 0);
ALTER TABLE study_sessions ADD COLUMN summary_good INTEGER NOT NULL DEFAULT 0 CHECK (summary_good >= 0);
ALTER TABLE study_sessions ADD COLUMN summary_easy INTEGER NOT NULL DEFAULT 0 CHECK (summary_easy >= 0);
ALTER TABLE study_sessions ADD COLUMN summary_mastered INTEGER NOT NULL DEFAULT 0 CHECK (summary_mastered >= 0);