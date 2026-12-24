-- RouteBongo — Kolkata, One Route at a Time. (PostgreSQL + PostGIS Schema)
-- Ready for Supabase / Neon / self-hosted Postgres (Phase 0 -> Phase 3+)

CREATE EXTENSION IF NOT EXISTS postgis;

-- 1. Bus Stops
CREATE TABLE stops (
  id                TEXT PRIMARY KEY,
  name_en           TEXT NOT NULL,
  name_bn           TEXT NOT NULL,
  aliases           TEXT[] NOT NULL DEFAULT '{}',
  geom              GEOGRAPHY(POINT, 4326) NOT NULL,
  landmarks         TEXT NOT NULL DEFAULT '',
  boarding_notes    TEXT NOT NULL DEFAULT '',
  nearest_metro_name TEXT,
  nearest_metro_line TEXT,
  is_interchange    BOOLEAN NOT NULL DEFAULT FALSE,
  zone              TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX stops_geom_idx ON stops USING GIST (geom);
CREATE INDEX stops_aliases_idx ON stops USING GIN (aliases);

-- 2. Bus Routes (preserve exact suffixes like S-12, 12C/1, AC-39)
CREATE TABLE routes (
  id                  TEXT PRIMARY KEY,
  slug                TEXT UNIQUE NOT NULL,
  bus_number          TEXT NOT NULL,
  operator_type       TEXT NOT NULL CHECK (operator_type IN ('WBTC', 'AC_VOLVO', 'PRIVATE', 'MINIBUS', 'ELECTRIC')),
  visual_cue          TEXT NOT NULL,
  body_color_hex      TEXT NOT NULL DEFAULT '#1D4ED8',
  stripe_color_hex    TEXT NOT NULL DEFAULT '#FACC15',
  board_text_bn       TEXT NOT NULL,
  board_pronunciation TEXT NOT NULL,
  via_summary         TEXT NOT NULL,
  fare_min_inr        INTEGER NOT NULL,
  fare_max_inr        INTEGER NOT NULL,
  supports_live_app   BOOLEAN NOT NULL DEFAULT FALSE,
  live_app_note       TEXT,
  reliability_status  TEXT NOT NULL CHECK (reliability_status IN ('verified', 'community', 'estimated')),
  last_verified_at    DATE NOT NULL,
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Directional Ordered Stop Sequences (UP / DOWN kept separate for one-way streets)
CREATE TABLE route_stops (
  route_id                TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  direction               TEXT NOT NULL CHECK (direction IN ('UP', 'DOWN')),
  stop_sequence           INTEGER NOT NULL,
  stop_id                 TEXT NOT NULL REFERENCES stops(id) ON DELETE RESTRICT,
  distance_from_start_km  NUMERIC(5, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (route_id, direction, stop_sequence)
);

CREATE INDEX route_stops_stop_idx ON route_stops (stop_id, route_id);

-- 4. Frequency-Based Schedules (handles buses without published timetables)
CREATE TABLE route_schedules (
  id                      SERIAL PRIMARY KEY,
  route_id                TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  direction               TEXT NOT NULL CHECK (direction IN ('UP', 'DOWN')),
  day_type                TEXT NOT NULL CHECK (day_type IN ('weekday', 'weekend')),
  first_bus_approx        TIME NOT NULL,
  last_bus_approx         TIME NOT NULL,
  freq_peak_min_low       INTEGER NOT NULL,
  freq_peak_min_high      INTEGER NOT NULL,
  freq_offpeak_min_low    INTEGER NOT NULL,
  freq_offpeak_min_high   INTEGER NOT NULL,
  frequency_tier          TEXT NOT NULL CHECK (frequency_tier IN ('very_frequent', 'frequent', 'moderate', 'rare')),
  is_timetable_fixed      BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (route_id, direction, day_type)
);

-- 5. Crowdsourced Check-Ins (Phase 3 — organically learns live sightings & real headways)
CREATE TABLE sightings (
  id          BIGSERIAL PRIMARY KEY,
  route_id    TEXT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  stop_id     TEXT REFERENCES stops(id) ON DELETE SET NULL,
  direction   TEXT NOT NULL CHECK (direction IN ('UP', 'DOWN')),
  event_type  TEXT NOT NULL CHECK (event_type IN ('spotted', 'boarded', 'waited_20m')),
  device_hash TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX sightings_recent_idx ON sightings (route_id, direction, created_at DESC);

-- 6. Community Corrections / Diversion Reports
CREATE TABLE reports (
  id          BIGSERIAL PRIMARY KEY,
  route_id    TEXT REFERENCES routes(id) ON DELETE SET NULL,
  stop_id     TEXT REFERENCES stops(id) ON DELETE SET NULL,
  issue_type  TEXT NOT NULL CHECK (issue_type IN ('wrong_stop', 'cut_trip', 'diversion', 'timing_change', 'fare_change', 'other')),
  note        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper view: nearest bus stops within radius meters
-- Usage:
-- SELECT id, name_en, name_bn, ST_Distance(geom, ST_MakePoint(88.352, 22.565)::geography) AS meters
-- FROM stops
-- WHERE ST_DWithin(geom, ST_MakePoint(88.352, 22.565)::geography, 1000)
-- ORDER BY meters ASC;
