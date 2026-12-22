# お守りをグッズに（suzuri/）— 模擬

通信も登録もしません。`mock-api.js` が SUZURI の API のまねをします。

- 試す：`python3 -m http.server 8931` → `http://localhost:8931/suzuri/?work=sample`
- 自動テスト：`node --test suzuri/mock-api.test.mjs`
- 調べた公式仕様と、本物にする前の残りは おはぎ手帳「2027お正月」の ③の引き継ぎに書いてあります。
- APIキーは絶対にここへ置かない（公開ページなので だれでも読めてしまう）。
