# お土産を グッズに（valentine/server/）

チョコ工房の「お土産づくり」の作品を、SUZURI の アンブレラマーカー・ステッカーにする うけつけ。Supabase（usapon-lab）の Edge Function `valentine-goods`。

- `../goods.js` 商品・トリブン300円（画面と 共通）／`../goods-desk.js` 画面からの やりとり
- 絵は うけとらない。作品の中身（材料・場所・大きさ）だけを たしかめて、同じ絵を 描きなおす
- `art/` 描きなおすための PNG。お洋服・ぼうし・ポーズ・チョコを 足したり直したら、`../tools/server-art.js` で 書き出しなおす
- 数の上限は お守り（`/suzuri/`）と あわせて 数える。記録も おなじ表 `omamori_goods`。お守り側の 表・関数は 変えていない
- テスト：`node --test valentine/server/main.test.mjs`（どこにも 送らない）

## 切りかえ（表 `valentine_goods_setting` の `mode`）
`off` うけつけ中止／`rehearsal` 練習（SUZURIに送らない）／`live` 本番。**`live` にする前に かならず フミオさんに 確認する。**

## 鍵
SUZURI の APIキーは Supabase の ひみつの場所に だけある。ここには 絶対に 置かない（だれでも読めるページなので）。
