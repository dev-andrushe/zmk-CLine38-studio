# zmk-CLine38-studio

CLine38 キーボードの ZMK ファームウェア（ころころKit・慣性スクロール・Ctrl+Layer8 対応）と、Web 管理ソフト（DYA Studio + ジェスチャー設定統合版）を 1 つのリポジトリで管理するモノレポです。

## ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `./`（ルート） | CLine38 ZMK ファームウェア（`boards/`, `config/`, `zephyr/`, `src/`, `dts/`, `cmake/`, `scripts/`, `snippets/`, `build.yaml`） |
| `studio/` | DYA Studio（キーマップ / マクロ / コンボ / トラックボール / **ジェスチャー（ころころKit）** / 各種設定の Web 管理ソフト） |
| `.github/workflows/build.yml` | ファームウェアビルド（GitHub Actions） |
| `.github/workflows/test-mixed-scroll.yml` | ポインティング・ジェスチャーロジックの回帰テスト（GitHub Actions） |
| `.github/workflows/deploy-studio.yml` | 管理ソフトの GitHub Pages 公開（現在は Private 運用のため手動実行のみ） |

## ファームウェアのビルドとダウンロード

1. ファームウェア関連ファイル（`boards/`, `config/`, `src/`, `dts/` 等）を変更して `push` するか、GitHub の **Actions** タブから **Build Firmware** を手動実行します。
2. ビルド完了後、**Artifacts** の `firmware` をダウンロードします。
   - `CLine38_R.uf2`（右手 / Central・慣性スクロールあり）
   - `CLine38_R-no-inertia.uf2`（右手 / Central・慣性スクロールなし）
   - `CLine38_L.uf2`（左手 / Peripheral）
   - `settings_reset.uf2`（設定リセット用）

### Runtime Combo 上限

`boards/shields/CLine38/CLine38_R.conf` で最大 20 個に設定しています（デフォルトは 8 個）。

```kconfig
CONFIG_ZMK_RUNTIME_COMBO=y
CONFIG_ZMK_RUNTIME_COMBO_STUDIO_RPC=y
CONFIG_ZMK_RUNTIME_COMBO_MAX_COMBOS=20
```

### ころころKit（ジェスチャー機能）

`feat/korokoro-standard-gestures` の内容を取り込み済みです（`jpttm/zmk-feature-gesture-action`、`kot149/zmk-mouse-gesture`、`jpttm/zmk-input-processor-layer-router`、`mjmjm0101/zmk-input-processor-scroll-inertia` を利用）。

- 6 グループ × 4 方向（上下左右）= 24 スロット構成
- 初期状態でグループ 1〜4 がレイヤー 7〜10 に割り当て済み、グループ 5〜6 は未割り当て
- レイヤー 0〜6 は既存用途として予約済み（`reserved-layers = <0 1 2 3 4 5 6>`）
- グループ 1（レイヤー 7）の上下は連続スクロール、左右は編集可能な戻る・進む
- レイヤー 8 の上下は低速 Ctrl+ホイールズーム、左右は戻る・進む（ファームウェア固定）
- レイヤー 3 のスクロールには慣性スクロールを適用（不要な場合は `CLine38_R-no-inertia.uf2` を使用）

## 管理ソフト（DYA Studio）のローカル実行

```bash
cd studio
npm ci
npm run dev
```

接続後、**Gestures（ジェスチャー）** タブから以下を設定できます：

- Windows / macOS 切替、プリセット適用（プレビュー確認付き）
- グループ別の対象レイヤー割り当て（1 レイヤーにつき 1 グループまで）
- 各グループの上下左右アクション編集（名前付きショートカット選択 or 標準の ZMK ビヘイビア選択）
- スロットのデフォルト復帰（Reset）

## GitHub Pages での公開手順（将来用）

現在は Private 運用のため無効化しています（`.github/workflows/deploy-studio.yml` は `workflow_dispatch` のみ）。公開する場合は以下を実施してください：

1. `.github/workflows/deploy-studio.yml` の `push:` トリガーのコメントを解除します。
2. GitHub リポジトリの **Settings** → **Pages** → **Build and deployment** の **Source** を **GitHub Actions** に変更します。
3. **Actions** タブから **Deploy Studio to GitHub Pages** を実行します。

## アップストリームからの更新取り込み

`studio/` に元リポジトリ（`cormoran/dya-studio`）の変更を取り込む場合:

```bash
git fetch studio-upstream
git subtree pull --prefix=studio studio-upstream main
```
