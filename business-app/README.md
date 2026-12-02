# AOYAMA 業務支援アプリ

案件・顧客・KPI・ナレッジを一元管理する業務支援アプリです。仕様は [要件定義書](../要件定義書/要件定義書.md) を参照してください。

- 画面：Next.js 16（App Router）＋ Tailwind CSS
- データベース・ログイン：Supabase
- 公開先：Vercel

## 画面

| サイドバー | URL | 主な機能 |
| --- | --- | --- |
| 案件一覧 | `/projects` | 未着手・進行中・完了の3列表示、案件名検索、新規登録、詳細（進捗変更・編集・削除） |
| 顧客・案件管理 | `/customers` | 顧客名検索、新規顧客ポップアップ（案件の複数選択）、詳細（関連案件・編集・削除） |
| KPI分析 | `/kpi` | 売上高・売上高見込・目標達成率、年度／四半期／月の切替、売上推移・顧客別グラフ、案件別売上表 |
| ナレッジ・外部情報 | `/knowledge` | タイトル・本文検索、カテゴリ絞り込み、新規追加、詳細（編集・削除） |

## ローカルで動かす

```powershell
cd business-app
npm install
npm run dev
```

ブラウザで http://localhost:3000 を開きます。

Supabase の接続情報（`.env.local`）が無い場合は **デモモード** で動きます。ログインは不要で、サンプルデータがブラウザ（localStorage）に保存されます。データを初期状態に戻すには、ブラウザの開発者ツールで `localStorage` の `aoyama-demo-data-v1` を削除してください。

## Supabase の準備（本番運用時）

1. [Supabase](https://supabase.com) でプロジェクトを作成する
2. ダッシュボードの **SQL Editor** で [`supabase/schema.sql`](supabase/schema.sql) を実行する（テーブルとアクセス制御が作成されます）
3. **Authentication > Sign In / Providers** で、メールによる新規登録（Allow new users to sign up）を **オフ** にする（管理者の招待のみでアカウントを発行するため）
4. **Authentication > URL Configuration** で
   - Site URL：公開先のURL（例：`https://xxxx.vercel.app`）
   - Redirect URLs：`https://xxxx.vercel.app/set-password` と `http://localhost:3000/set-password`
5. **Project Settings > API** の URL と anon key を `.env.local` に設定する（[`.env.example`](.env.example) を参照）

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
```

### 利用者の招待

Supabase ダッシュボードの **Authentication > Users > Invite user** でメールアドレスを入力して招待します。招待メールのリンクを開くと `/set-password` 画面でパスワードを設定でき、以降はメールアドレスとパスワードでログインします。

## Vercel への公開

1. Vercel で GitHub リポジトリ `aoyama` をインポートする
2. **Root Directory** を `business-app` にする
3. **Environment Variables** に `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定してデプロイする

## 集計ルール（KPI分析）

- 売上高＝進捗が「完了」の案件の売上高の合計
- 売上高見込＝全案件の売上高見込の合計
- 金額はすべて税抜、案件の **期限日の月** に計上（期限日が未設定の案件は集計対象外）
- 年度は4月始まり（Q1＝4〜6月）

## フォルダ構成

```
src/
  app/            画面（URLごと）
  components/     共通部品（サイドバー、フォーム、ポップアップなど）
  lib/
    store/        データの読み書き（Supabase／デモモード）
    kpi.ts        KPI の集計ロジック
    types.ts      データ型
supabase/
  schema.sql      データベース定義
```
