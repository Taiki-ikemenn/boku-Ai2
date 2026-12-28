# ミニキャラ ボーンリグ (v0.1.0)

ボーン（骨）と2.5D変形で動く、Live2D風のミニキャラ。カメラの顔追跡で表情・首振り・まばたき・口の動きが連動します。

- 公開: GitHub Pages で `main` / `/ (root)` を指定
- 使い方: 開いてドラッグ（顔が向く）、下のカメラボタンで顔追跡、「中央合わせ」で正面を記録
- カメラは https（GitHub Pages）でのみ使えます。顔追跡のモデルは初回に Google のサーバーから読み込みます

## 構成
- `index.html` ... 本体（WebGLでメッシュ変形、骨格、物理、追跡）
- `rig.json` ... 骨・パーツ配置・回転中心。アプリの「リグ設定」からも編集できます
- `parts/*.png` ... パーツ画像（透明PNG）
- `vendor/` ... MediaPipe Tasks Vision 0.10.21

## パーツの差し替え
アプリの「パーツ読込」で、下のファイル名の透明PNGを選ぶとその場で差し替わります（横幅は元のまま、縦は画像の比率）。
`head`(フード+頭) `torso`(体) `face`(顔の下地) `eyeL/eyeR` `blinkL/blinkR`(閉じ目) `happyL/happyR`(にっこり目) `squintL/squintR`(ぎゅっ目) `winkL` `mouthSmile/mouthOpen/mouthO` `blushL/blushR` `tears` `armBack` `upperF/forearmF`(右腕の2パーツ) `legL/legR` `tuft` `sparkle`

- `head` は顔の穴の部分を透明にしてください（顔パーツがその奥に見えます）
- 大きさや位置が変わるときは `rig.json` の `cx` `cy` `s`（中心座標と拡大率）、骨の `pv`（回転中心）を調整
- 「設定」でボーンガイドを出すと、回転中心を見ながら合わせられます

## 追跡が逆に動くとき
設定の「左右/上下/傾きを反転」「ミラー表示」を切り替えてください。正面を向いて「中央合わせ」。

## v0.2.0 ミニキャラAi（index.html）
- `index.html` : Muse風のチャット画面 + ミニキャラ（ボーン・カメラ追跡）+ エージェントAiの頭脳とコネクター。たいアカウントでログイン。
- `rig.html` : リグ単体のデモ。
- Muse連携 : Firestore の `muse_relay` で受け渡し。手順とMuseに貼るプロンプトは `Muse連携プロンプト.txt`（アプリ内「Muse連携」でもコピー可）。
- 返事のしかた（入力欄の下のチップで切替）: おまかせ（道具が要る内容はGemini、ふつうの会話はMuse）/ Muse / Gemini。
- エージェントAiと同じアカウント・チャット・接続（同じ github.io なので端末内のトークンも共通）。
- 最初に必要な設定 : Firebase の承認済みドメインに公開URLのドメインを追加 / Firestore ルールに muse_relay を追加（`Muse連携プロンプト.txt`）。
