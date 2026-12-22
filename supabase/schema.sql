-- Türkiye Harita Oyunu: hesaplar ve sıralama
-- Supabase SQL Editor'de bir kez çalıştırılır. Tekrar çalıştırılması güvenlidir.

-- 1) Oyuncu profili: sıralamada görünen takma ad
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  created_at timestamptz not null default now(),
  constraint nickname_format check (nickname ~ '^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_. -]{3,20}$')
);
create unique index if not exists profiles_nickname_unique on public.profiles (lower(nickname));

alter table public.profiles enable row level security;

drop policy if exists "Takma adlar herkese açık" on public.profiles;
create policy "Takma adlar herkese açık" on public.profiles
  for select using (true);

drop policy if exists "Oyuncu kendi profilini oluşturur" on public.profiles;
create policy "Oyuncu kendi profilini oluşturur" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Oyuncu kendi takma adını değiştirir" on public.profiles;
create policy "Oyuncu kendi takma adını değiştirir" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- İzinler projenin varsayılan ayarlarına bırakılmaz, açıkça verilir.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant insert (id, nickname), update (nickname) on public.profiles to authenticated;

-- 2) Rekorlar: her oyuncunun her oyundaki en iyi süresi
create table if not exists public.scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('locate', 'fill', 'listen', 'plate')),
  seconds integer not null check (seconds > 0),
  updated_at timestamptz not null default now(),
  last_submitted_at timestamptz not null default now(),
  primary key (user_id, mode)
);
create index if not exists scores_mode_seconds on public.scores (mode, seconds);

alter table public.scores enable row level security;

drop policy if exists "Rekorlar herkese açık" on public.scores;
create policy "Rekorlar herkese açık" on public.scores
  for select using (true);

-- Rekorlar tabloya doğrudan yazılamaz; yalnızca submit_score fonksiyonu yazar.
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;

-- 3) Rekor gönderme: sunucu tarafı kontroller
create or replace function public.submit_score(p_mode text, p_seconds integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_min integer;
  v_existing public.scores%rowtype;
begin
  if v_user is null then
    raise exception 'Giriş yapılmamış.';
  end if;
  if not exists (select 1 from public.profiles where id = v_user) then
    raise exception 'Önce takma ad seçilmeli.';
  end if;

  -- 81 ili bu sürenin altında tamamlamak gerçekçi değil.
  v_min := case p_mode
    when 'listen' then 60
    when 'locate' then 120
    when 'fill' then 90
    when 'plate' then 90
    else null
  end;
  if v_min is null then
    raise exception 'Geçersiz oyun modu.';
  end if;
  if p_seconds is null or p_seconds < v_min or p_seconds > 86400 then
    raise exception 'Süre kabul edilmedi.';
  end if;

  select * into v_existing from public.scores where user_id = v_user and mode = p_mode;

  -- Bir oyun en az bir dakika sürdüğü için dakikada bir gönderim yeterli.
  if found and v_existing.last_submitted_at > now() - interval '60 seconds' then
    raise exception 'Çok sık gönderim.';
  end if;

  if not found then
    insert into public.scores (user_id, mode, seconds) values (v_user, p_mode, p_seconds);
    return jsonb_build_object('saved', true, 'best', p_seconds, 'improved', true);
  end if;

  if p_seconds < v_existing.seconds then
    update public.scores
      set seconds = p_seconds, updated_at = now(), last_submitted_at = now()
      where user_id = v_user and mode = p_mode;
    return jsonb_build_object('saved', true, 'best', p_seconds, 'improved', true);
  end if;

  update public.scores set last_submitted_at = now() where user_id = v_user and mode = p_mode;
  return jsonb_build_object('saved', true, 'best', v_existing.seconds, 'improved', false);
end;
$$;

revoke execute on function public.submit_score(text, integer) from public, anon;
grant execute on function public.submit_score(text, integer) to authenticated;

-- 4) Sıralama: bir oyunun ilk 10'u
create or replace function public.leaderboard(p_mode text, p_limit integer default 10)
returns table (rank bigint, nickname text, seconds integer, updated_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select rank() over (order by s.seconds, s.updated_at) as rank, p.nickname, s.seconds, s.updated_at
  from public.scores s
  join public.profiles p on p.id = s.user_id
  where s.mode = p_mode
  order by s.seconds, s.updated_at
  limit least(greatest(coalesce(p_limit, 10), 1), 50);
$$;

grant execute on function public.leaderboard(text, integer) to anon, authenticated;
