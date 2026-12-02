-- Homespace commercial foundation. Apply ONLY to a new, isolated Supabase project.
begin;
create table public.hs_platform_admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table public.hs_artists(
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
 name text not null check(length(trim(name)) between 1 and 120),
 plan text not null check(plan in ('plus','pro','premium')),
 state text not null default 'trial' check(state in ('trial','active','suspended','cancelled')),
 renewal_date date, created_at timestamptz not null default now()
);
create table public.hs_members(
 artist_id uuid not null references public.hs_artists(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','musician')),
 primary key(artist_id,user_id)
);
create index hs_members_user on public.hs_members(user_id);
create table public.hs_brand(
 artist_id uuid primary key references public.hs_artists(id) on delete cascade,
 slug text not null unique check(slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
 display_name text not null check(length(trim(display_name)) between 1 and 120),
 bio text not null default '' check(length(bio)<=2500),
 accent text not null default '#a31837' check(accent ~ '^#[0-9a-fA-F]{6}$'),
 instagram text not null default '' check(length(instagram)<=200),
 logo_url text not null default '' check(length(logo_url)<=1000),
 photo_url text not null default '' check(length(photo_url)<=1000),
 published boolean not null default false
);
create table public.hs_shows(
 id uuid primary key default gen_random_uuid(), artist_id uuid not null references public.hs_artists(id) on delete cascade,
 date date not null, time time, city text not null check(length(city)<=150), venue text not null default '' check(length(venue)<=200),
 published boolean not null default false
);
create index hs_shows_artist on public.hs_shows(artist_id,date);
alter table public.hs_platform_admins enable row level security;
alter table public.hs_artists enable row level security;
alter table public.hs_members enable row level security;
alter table public.hs_brand enable row level security;
alter table public.hs_shows enable row level security;
revoke all on public.hs_platform_admins,public.hs_artists,public.hs_members,public.hs_brand,public.hs_shows from anon,authenticated;
grant select on public.hs_platform_admins to authenticated;
grant select,insert,update on public.hs_artists to authenticated;
grant select,insert,update,delete on public.hs_members to authenticated;
grant select on public.hs_brand,public.hs_shows to anon,authenticated;
grant insert,update,delete on public.hs_brand,public.hs_shows to authenticated;
create policy hs_admin_self on public.hs_platform_admins for select to authenticated using(user_id=(select auth.uid()));
create policy hs_members_read on public.hs_members for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.hs_platform_admins));
create policy hs_members_admin on public.hs_members for all to authenticated using(exists(select 1 from public.hs_platform_admins)) with check(exists(select 1 from public.hs_platform_admins));
create policy hs_artists_read on public.hs_artists for select to authenticated using(exists(select 1 from public.hs_platform_admins) or exists(select 1 from public.hs_members m where m.artist_id=id));
create policy hs_artists_admin on public.hs_artists for all to authenticated using(exists(select 1 from public.hs_platform_admins)) with check(exists(select 1 from public.hs_platform_admins));
-- Public visibility is maintained by a trigger, never by an owner editing subscription state.
create schema if not exists hs_private;
revoke all on schema hs_private from public,anon,authenticated;
grant usage on schema hs_private to anon,authenticated;
create function hs_private.public_artist(p_artist uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.hs_artists a where a.id=p_artist and a.state in ('trial','active'));
$$;
revoke all on function hs_private.public_artist(uuid) from public;
grant execute on function hs_private.public_artist(uuid) to anon,authenticated;
create policy hs_brand_public on public.hs_brand for select to anon,authenticated using(published and hs_private.public_artist(artist_id));
create policy hs_brand_private on public.hs_brand for select to authenticated using(exists(select 1 from public.hs_platform_admins) or exists(select 1 from public.hs_members m where m.artist_id=hs_brand.artist_id));
create policy hs_brand_admin on public.hs_brand for all to authenticated using(exists(select 1 from public.hs_platform_admins)) with check(exists(select 1 from public.hs_platform_admins));
-- Owners may edit only public-facing columns; immutable keys are enforced by trigger below.
create policy hs_brand_owner_update on public.hs_brand for update to authenticated
 using(exists(select 1 from public.hs_members m join public.hs_artists a on a.id=m.artist_id where m.artist_id=hs_brand.artist_id and m.role='owner' and a.state in ('trial','active')))
 with check(exists(select 1 from public.hs_members m join public.hs_artists a on a.id=m.artist_id where m.artist_id=hs_brand.artist_id and m.role='owner' and a.state in ('trial','active')));
create function hs_private.brand_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.artist_id<>old.artist_id or new.slug<>old.slug then raise exception 'Identity fields cannot be changed'; end if;
 return new;
end $$;
revoke all on function hs_private.brand_guard() from public;
create trigger hs_brand_guard before update on public.hs_brand for each row execute function hs_private.brand_guard();
create policy hs_shows_public on public.hs_shows for select to anon,authenticated using(published and hs_private.public_artist(artist_id) and exists(select 1 from public.hs_brand b where b.artist_id=hs_shows.artist_id and b.published));
create policy hs_shows_member_read on public.hs_shows for select to authenticated using(exists(select 1 from public.hs_members m join public.hs_artists a on a.id=m.artist_id where m.artist_id=hs_shows.artist_id and a.state in ('trial','active')));
create policy hs_shows_admin on public.hs_shows for all to authenticated using(exists(select 1 from public.hs_platform_admins)) with check(exists(select 1 from public.hs_platform_admins));
create policy hs_shows_owner on public.hs_shows for all to authenticated
 using(exists(select 1 from public.hs_members m join public.hs_artists a on a.id=m.artist_id where m.artist_id=hs_shows.artist_id and m.role='owner' and a.state in ('trial','active')))
 with check(exists(select 1 from public.hs_members m join public.hs_artists a on a.id=m.artist_id where m.artist_id=hs_shows.artist_id and m.role='owner' and a.state in ('trial','active')));
-- Atomic provisioning: SECURITY INVOKER, policies authorize every write.
create function public.hs_create_artist(p_name text,p_slug text,p_plan text,p_owner uuid,p_renewal date default null) returns uuid language plpgsql security invoker set search_path='' as $$
declare aid uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.hs_platform_admins where user_id=auth.uid()) then raise exception 'Administrator required'; end if;
 insert into public.hs_artists(name,slug,plan,renewal_date) values(p_name,p_slug,p_plan,p_renewal) returning id into aid;
 insert into public.hs_members(artist_id,user_id,role) values(aid,p_owner,'owner');
 insert into public.hs_brand(artist_id,slug,display_name) values(aid,p_slug,p_name);
 return aid;
end $$;
revoke all on function public.hs_create_artist(text,text,text,uuid,date) from public,anon;
grant execute on function public.hs_create_artist(text,text,text,uuid,date) to authenticated;
commit;
-- Bootstrap: create confirmed administrator in Auth, then insert their exact UUID
-- into hs_platform_admins using SQL Editor. Never publish a privileged key.
