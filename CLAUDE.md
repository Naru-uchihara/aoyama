# CLAUDE.md（aoyama プロジェクト）

業務支援アプリ（`business-app/`）とその要件定義書（`要件定義書/`）を管理するフォルダ。
このフォルダは GitHub リポジトリ `Naru-uchihara/aoyama`（`main` ブランチ）と同じ内容を保つ。

## 変更の自動保存（コミットと push）

アプリ（`business-app/`）、要件定義書、画面イメージなど、このフォルダ内のファイルを変更したら、**ユーザーに確認せずに**、作業の区切りごとに次を行うこと。

1. アプリのコードを変更した場合は、`business-app` で `npx tsc --noEmit` と `npm run lint` を実行し、エラーがないことを確認する（エラーがあれば直してから進む。直せない場合はコミットせずにユーザーへ報告する）。
2. `git add -A` で変更をステージし、内容がわかる日本語のコミットメッセージでコミットする。
3. `Naru-uchihara/aoyama` の `main` へ push する。
   - gh の既定アカウントは `ounkjm-lab` のため、push は `Naru-uchihara` の認証情報を使う：
     ```bash
     TOKEN=$(gh auth token -u Naru-uchihara)
     git -c credential.helper= -c "credential.helper=!f() { echo username=Naru-uchihara; echo password=$TOKEN; }; f" push
     ```
4. 完了したら、何をコミット・push したかを一言ユーザーに伝える。

### 注意

- `.env.local` などの秘密情報を含むファイルはコミットしない（`.gitignore` で除外済み。`git status` で混入していないか確認する）。
- `main` への push は Vercel の自動デプロイ（公開）につながるため、ビルドが壊れる変更は push しない。
- 強制 push（`--force`）や履歴の書き換えはしない。
- 新しいリポジトリは作らない（作る必要がある場合は必ず事前にユーザーの許可を取る）。
