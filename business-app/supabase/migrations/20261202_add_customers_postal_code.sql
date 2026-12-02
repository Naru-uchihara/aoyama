-- 2026-12-02 顧客に郵便番号を追加（Supabase に適用済み）
alter table customers add column if not exists postal_code text not null default '';
