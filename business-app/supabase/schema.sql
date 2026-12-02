-- 業務支援アプリ（aoyama）のデータベース定義
-- Supabase ダッシュボードの「SQL Editor」に貼り付けて実行する

create extension if not exists "pgcrypto";

-- 更新日時を自動で記録する
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- 顧客
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text not null default '',
  contact_person text not null default '',
  phone text not null default '',
  email text not null default '',
  postal_code text not null default '',
  address text not null default '',
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 案件（1案件＝1顧客。顧客を削除すると案件は顧客未設定になる）
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  customer_id uuid references customers(id) on delete set null,
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'done')),
  owner text not null default '',
  start_date date,
  due_date date,
  sales bigint,           -- 売上高（税抜・円）
  expected_sales bigint,  -- 売上高見込（税抜・円）
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_customer_id_idx on projects(customer_id);

-- ナレッジ・外部情報
create table if not exists knowledge (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'knowledge'
    check (category in ('rule', 'knowledge', 'external')),
  body text not null,
  source_url text not null default '',
  author text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 売上目標（period: 年度=2026 / 四半期=2026-Q1 / 月=2026-04）
create table if not exists sales_targets (
  id uuid primary key default gen_random_uuid(),
  period_type text not null check (period_type in ('year', 'quarter', 'month')),
  period text not null,
  amount bigint not null,
  unique (period_type, period)
);

drop trigger if exists customers_updated_at on customers;
create trigger customers_updated_at before update on customers
  for each row execute function set_updated_at();
drop trigger if exists projects_updated_at on projects;
create trigger projects_updated_at before update on projects
  for each row execute function set_updated_at();
drop trigger if exists knowledge_updated_at on knowledge;
create trigger knowledge_updated_at before update on knowledge
  for each row execute function set_updated_at();

-- アクセス制御：ログインした利用者は全員、閲覧・登録・編集・削除ができる（権限区分なし）
-- ログインしていない利用者は一切アクセスできない
alter table customers enable row level security;
alter table projects enable row level security;
alter table knowledge enable row level security;
alter table sales_targets enable row level security;

drop policy if exists "authenticated full access" on customers;
create policy "authenticated full access" on customers
  for all to authenticated using (true) with check (true);
drop policy if exists "authenticated full access" on projects;
create policy "authenticated full access" on projects
  for all to authenticated using (true) with check (true);
drop policy if exists "authenticated full access" on knowledge;
create policy "authenticated full access" on knowledge
  for all to authenticated using (true) with check (true);
drop policy if exists "authenticated full access" on sales_targets;
create policy "authenticated full access" on sales_targets
  for all to authenticated using (true) with check (true);

-- ユーザーのアイコン画像（Storage）。「ユーザーID/avatar.jpg」に保存し、本人だけが書き込める
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "avatars_select_own" on storage.objects;
create policy "avatars_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_update_own" on storage.objects;
create policy "avatars_update_own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
