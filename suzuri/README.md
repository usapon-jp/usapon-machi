# お守りをグッズに（suzuri/）

画面：「画像だけ保存する」か「SUZURIで購入する」→「うさぽんショップに公開してもいいですか？（他の方も購入できます）」→ OK → 商品ができて、リンクが出る。

- `goods.js` 商品・板の色・トリブン300円（画面とサーバーで共通）
- 絵は 背景なし（白いもようと 絵だけ）。板と ひもの色は SUZURIで買う時に えらぶので、色ちがいは同じ商品
- できた商品は、SUZURI の「みんなのお守り」のページ（オモイデ。番号は `goods.js` の `ALBUM`）にも 受付が足す
- `desk.js` 受付とのやりとり
- `server/` 受付。Supabase（usapon-lab）の Edge Function `omamori-goods`
  - 絵は受けとらない。作品の中身（材料・場所・大きさ）だけを たしかめて、同じ絵を描きなおす。知らない絵は棚に出ない
  - 同じお守りは二重に作らない。スマホ1台から1日1こ（おなじ Wi-Fi からは5こまで）、ぜんぶで1日50こ・31日で90こまで（SUZURI の規約 第7条の、たくさん出した時の取り消しを さけるため。数は表 `omamori_goods_setting`）
  - `omamori/stamps/` に絵を足したら、同じ絵の PNG を `server/stamps/` にも置く。書体を直したら `.ttf` も直す
- テスト：`node --test suzuri/server/main.test.mjs`

## 受付の切りかえ（Supabase の表 `omamori_goods_setting` の `mode`）

`off` うけつけ中止／`rehearsal` 練習（SUZURIに送らない）／`live` 本番

## 鍵

SUZURI の APIキーは Supabase の Edge Function の ひみつ `suzuri` にだけ入れる。ここには絶対に置かない（だれでも読めるページなので）。
