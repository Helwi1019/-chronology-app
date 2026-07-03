-- Supabase SQL Editor で実行してください。
-- 共有年表用テーブルと Realtime 購読を有効化します。

create table if not exists public.shared_timelines (
  id uuid primary key default gen_random_uuid(),
  share_code text unique not null,
  name text not null default '共有年表',
  year_start int not null default 1900,
  year_end int not null default 2026,
  genres jsonb not null default '[]'::jsonb,
  events jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists shared_timelines_share_code_idx
  on public.shared_timelines (share_code);

alter table public.shared_timelines enable row level security;

drop policy if exists "shared_timelines_select" on public.shared_timelines;
drop policy if exists "shared_timelines_insert" on public.shared_timelines;
drop policy if exists "shared_timelines_update" on public.shared_timelines;

-- リンクを知っている人が読み書きできる（share_code が実質パスワード）
create policy "shared_timelines_select"
  on public.shared_timelines for select using (true);

create policy "shared_timelines_insert"
  on public.shared_timelines for insert with check (true);

create policy "shared_timelines_update"
  on public.shared_timelines for update using (true);

-- Realtime（Database → Replication で shared_timelines を有効化）
alter publication supabase_realtime add table public.shared_timelines;
