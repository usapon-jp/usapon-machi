# 曲フォルダの mp3 から、ゲーム用の曲と譜面を作る（zsh songs/build.sh ＝ valentine/ で実行）
M=../../../曲; cd "$(dirname $0)"
one(){ # ファイル 目安BPM 拍子 表示名 曲名
  [ -f "$M/$1.mp3" ] || return
  node ../tools/make-chart.mjs "$M/$1.mp3" "$1.json" $2 $3 "$5" .5 62
  local n=$(node -p "JSON.parse(require('fs').readFileSync('$1.json')).length+1.2")
  # 頭は切らない（切ると譜面とずれる）。おわりだけ フェードして短くする
  ffmpeg -v error -y -i "$M/$1.mp3" -map 0:a -map_metadata -1 -t $n -af "volume=-1.5dB,afade=t=out:st=$((n-2)):d=2" -ar 44100 -b:a 128k "$1.mp3"
}
# 1回目の A1・A2・B2・C1・C2 は 曲フォルダに残してある（ゲームには入れない）
A="チョコ・チョコ・しょうたいじょう" C="まよなかのチョコレートワルツ"
# A5 は 本命。イントロの「はー」を消した音と 歌に合わせた譜面（tools/stem-chart.py）を 別に作ったので、ここでは作り直さない
one A3 136 4 A-3 "$A" & one A4 166 4 A-4 "$A" & one A6 180 4 A-6 "$A" & one A7 184 4 A-7 "$A" & one A8 170 4 A-8 "$A" & one B1 115 4 B-1 "ぴよぴよハートビート" & wait
one C3 178 3 C-3 "$C" & one C4 178 3 C-4 "$C" & wait
node -e '
const fs=require("fs"),L=[["A5","アニメ声 1"],["A6","アニメ声 2"],["A7","もっと甘い声 1"],["A8","もっと甘い声 2"],["A3","近い声 1"],["A4","近い声 2"],["B1","ぴよぴよ"],["C4","ワルツ"],["C3","ワルツ 2"]],o=[];for(const [k,n] of L)if(fs.existsSync(k+".json"))o.push({id:k,name:k+" "+n,use:k[0]==="C"?"castle":"dance",file:k+".mp3",chart:k+".json"});fs.writeFileSync("songs.json",JSON.stringify(o,null,1));console.log(o.map(s=>s.name).join(" / "))'
