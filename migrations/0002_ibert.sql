-- IBERT accomplishment log. Rows belong to the signed-in account.
create table if not exists team_settings (
  user_id text primary key,
  republic_line text not null default '',
  region text not null default '',
  barangay_line text not null default '',
  city text not null default '',
  team_name text not null default '',
  addressee_name text not null default '',
  addressee_title text not null default '',
  addressee_place text not null default '',
  salutation text not null default '',
  plate_number text not null default '',
  itinerary_title text not null default '',
  approved_by_name text not null default '',
  approved_by_title text not null default '',
  prepared_by text not null default '[]',
  show_monitor_names text not null default 'no'
);

create table if not exists ibert_cases (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  case_date text not null default '',
  patient_name text not null default '',
  address text not null default '',
  age text not null default '',
  sex text not null default '',
  place_visited text not null default '',
  focus text not null default '',
  data_text text not null default '',
  action_text text not null default '',
  response_text text not null default '',
  history_text text not null default '',
  bp text not null default '',
  pr text not null default '',
  rr text not null default '',
  spo2 text not null default '',
  date_note text not null default '',
  source_key text not null default ''
);
create index if not exists ibert_cases_user_idx on ibert_cases (user_id, case_date);
create index if not exists ibert_cases_source_idx on ibert_cases (user_id, source_key);

create table if not exists ibert_bp (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  reading_date text not null default '',
  patient_name text not null default '',
  age text not null default '',
  sex text not null default '',
  systolic text not null default '',
  diastolic text not null default '',
  classification text not null default '',
  source_key text not null default ''
);
create index if not exists ibert_bp_user_idx on ibert_bp (user_id, reading_date);

create table if not exists ibert_sugar (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  reading_date text not null default '',
  patient_name text not null default '',
  age text not null default '',
  sex text not null default '',
  mg_dl text not null default '',
  source_key text not null default ''
);
create index if not exists ibert_sugar_user_idx on ibert_sugar (user_id, reading_date);

create table if not exists ibert_trips (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  trip_date text not null default '',
  place_visited text not null default '',
  time_label text not null default '',
  passenger text not null default '',
  purpose text not null default '',
  source_key text not null default ''
);
create index if not exists ibert_trips_user_idx on ibert_trips (user_id, trip_date);

create table if not exists ibert_activities (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  activity_date text not null default '',
  time_label text not null default '',
  details text not null default '',
  source_key text not null default ''
);
create index if not exists ibert_activities_user_idx on ibert_activities (user_id, activity_date);

create table if not exists ibert_docs (
  id text primary key,
  user_id text not null,
  created_at text not null default '',
  doc_date text not null default '',
  caption text not null default '',
  images_json text not null default '[]',
  source_key text not null default ''
);
create index if not exists ibert_docs_user_idx on ibert_docs (user_id, doc_date);

create table if not exists ibert_imports (
  user_id text not null,
  import_key text not null,
  primary key (user_id, import_key)
);
