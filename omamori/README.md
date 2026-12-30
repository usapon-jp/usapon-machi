# お守り屋さん（omamori/）

ひとりで動く編集画面です。村がなくても試せます。読むのは `../shared/omamori-store.js`（保管）と `../shared/save-picture.js`（画像の保存・送る）だけ。

- `parts.js` … スタンプ・言葉・白いもよう・板の色の一覧（増やす時はここ）
- `draw.js` … 絵。画面と保存画像で同じものを使う。外形と穴は SUZURI の型紙に合わせてある
- `app.js` … 画面の動き

## 試し方
リポジトリの一番上で `python3 -m http.server 8931` → `http://localhost:8931/omamori/`

## 素材
- うさ・ぽん・ピヨちゃん：公開リポジトリ usapon-days の絵。だるまのうさぎ：usagi-omikuji の絵
- お正月小物7つ：村の3D小物のもとにした絵（AI_POST/attachments/20261210-newyear）。白地を抜いて白ふちを付けた
- 書体：Kaisei Decol Bold（SIL OFL、`fonts/OFL.txt`）。使う字だけの小さな書体なので、言葉を足したら作り直す：
  `pyftsubset KaiseiDecol-Bold.ttf --text="使う字ぜんぶ" --flavor=woff2 --output-file=fonts/kaisei-decol-omamori.woff2`
  同じ字で `../suzuri/server/kaisei-decol-omamori.ttf` も作る（`--flavor` なし）。足りない字は 受付のテストが知らせる
