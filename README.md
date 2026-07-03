# 年表アプリ (chronology-app)

年表の時間軸上に作品を配置し、ジャンル別に整理できる Web アプリです。

## 機能

- **年表表示** — 年（＋任意で月）に応じた位置に作品を配置
- **ジャンル管理** — 名前と色で分類、年表上も色分け
- **作品の追加・編集** — タイトル・作者・説明
- **ローカル保存** — 個人用年表はブラウザに自動保存
- **共有年表** — Supabase 経由でリンクを知っている全員が同じ年表をリアルタイム編集

## 必要環境

- [Node.js](https://nodejs.org/) 18 以上

## セットアップ（ローカルのみ）

```bash
cd chronology-app
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開いてください。

## 共有年表のセットアップ（Supabase）

1. [Supabase](https://supabase.com) で無料プロジェクトを作成
2. **SQL Editor** で `supabase/schema.sql` の内容を実行
3. **Database → Replication** で `shared_timelines` を Realtime 有効化（SQL だけで足りない場合）
4. **Settings → API** から Project URL と `anon` public key をコピー
5. プロジェクト直下に `.env` を作成:

```bash
cp .env.example .env
```

`.env` に値を設定:

```
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

6. 開発サーバーを再起動:

```bash
npm run dev
```

### 使い方

1. サイドバー「**共有年表を作成**」→ リンクが発行される
2. 「**リンクをコピー**」してメンバーに送る
3. 相手はリンクを開くか、共有コードを「**参加**」に入力
4. 誰かが作品を追加・編集すると、他の人の画面にも数秒以内に反映

**注意:** リンクを知っている人は誰でも編集できます（パスワードなし）。信頼できるメンバーだけに共有してください。

## オンライン公開（Vercel など）

1. GitHub に push
2. [Vercel](https://vercel.com) などでインポート
3. 環境変数 `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` を設定
4. Build: `npm run build` / Output: `dist`

## ビルド

```bash
npm run build
npm run preview
```
