-- Crew accounts for the shared IBERT log. member_user_id is the signed-in
-- Better Auth user. owner_user_id is the admin whose rows everyone on the
-- crew reads and writes. active is 'yes' or 'no'.
create table if not exists crew_account (
  member_user_id text primary key,
  owner_user_id text not null,
  username text not null unique,
  role text not null,
  active text not null default 'yes',
  created_at text not null default ''
);

create index if not exists crew_account_owner_idx on crew_account (owner_user_id);
