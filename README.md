# zmk-CLine38-studio

CLine38 キーボードの ZMK ファームウェアと、Web 管理ソフト（DYA Studio）を 1 つのリポジトリで管理するモノレポです。

## ディレクトリ構成

| パス | 内容 |
| --- | --- |
| `./`（ルート） | CLine38 ZMK ファームウェア（`boards/`, `config/`, `zephyr/`, `build.yaml`） |
| `studio/` | DYA Studio（キーマップ / マクロ / コンボ / 設定の Web 管理ソフト） |
| `.github/workflows/build.yml` | ファームウェアビルド（GitHub Actions） |
| `.github/workflows/deploy-studio.yml` | 管理ソフトの GitHub Pages 公開（GitHub Actions） |

## ファームウェアのビルドとダウンロード

1. `boards/`, `config/`, `zephyr/`, `build.yaml` を変更して `push` するか、GitHub の **Actions** タブから **Build Firmware** を手動実行します。
2. ビルド完了後、**Artifacts** の `firmware` をダウンロードします。
   - `CLine38_R.uf2`（右手 / Central）
   - `CLine38_L.uf2`（左手 / Peripheral）
   - `settings_reset.uf2`（設定リセット用）

### Runtime Combo 上限

`boards/shields/CLine38/CLine38_R.conf` で最大 20 個に設定しています（デフォルトは 8 個）。

```kconfig
CONFIG_ZMK_RUNTIME_COMBO=y
CONFIG_ZMK_RUNTIME_COMBO_STUDIO_RPC=y
CONFIG_ZMK_RUNTIME_COMBO_MAX_COMBOS=20
```

## 管理ソフト（DYA Studio）のローカル実行

```bash
cd studio
npm ci
npm run dev
```

## GitHub Pages での公開手順

1. GitHub リポジトリの **Settings** → **Pages** を開きます。
2. **Build and deployment** の **Source** を **GitHub Actions** に変更します。
3. **Actions** タブから **Deploy Studio to GitHub Pages** を実行（または `studio/` を更新して `main` に `push`）します。
4. 公開 URL: `https://dev-andrushe.github.io/zmk-CLine38-studio/`

## アップストリームからの更新取り込み

`studio/` に元リポジトリ（`cormoran/dya-studio`）の変更を取り込む場合:

```bash
git fetch studio-upstream
git subtree pull --prefix=studio studio-upstream main
```
