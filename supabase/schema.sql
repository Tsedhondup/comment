create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$')
);
create table comments (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  platform text not null,
  source_url text not null check (source_url ~* '^https?://'),
  created_at timestamptz not null default now()
);
create unique index one_claim on comments (source_url, md5(body));
create table likes (
  comment_id uuid references comments on delete cascade,
  user_id uuid default auth.uid() references profiles on delete cascade,
  primary key (comment_id, user_id)
);
create table replies (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references comments on delete cascade,
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create function new_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles values (new.id, new.raw_user_meta_data->>'username');
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function new_profile();

alter table profiles enable row level security;
alter table comments enable row level security;
alter table likes enable row level security;
alter table replies enable row level security;

create policy read on profiles for select using (true);
create policy read on comments for select using (true);
create policy read on likes for select using (true);
create policy read on replies for select using (true);
create policy add on comments for insert with check (owner = auth.uid());
create policy remove on comments for delete using (owner = auth.uid());
create policy add on likes for insert with check (user_id = auth.uid());
create policy remove on likes for delete using (user_id = auth.uid());
create policy add on replies for insert with check (user_id = auth.uid());
create policy remove on replies for delete using (user_id = auth.uid());

grant select on profiles, comments, likes, replies to anon, authenticated;
grant insert, delete on comments, likes, replies to authenticated;
alter table comments add column post_title text
  check (char_length(trim(post_title)) between 1 and 200);