# 曲フォルダの mp3 から、ゲーム用の曲と譜面を作る（zsh songs/build.sh ＝ valentine/ で実行）
M=../../../曲; cd "$(dirname $0)"
one(){ # ファイル 目安BPM 拍子 表示名 曲名
  [ -f "$M/$1.mp3" ] || return
  node ../tools/make-chart.mjs "$M/$1.mp3" "$1.json" $2 $3 "$5" .5 62
  local n=$(node -p "JSON.parse(require('fs').readFileSync('$1.json')).length+1.2")
  # 頭は切らない（切ると譜面とずれる）。おわりだけ フェードして短くする
  ffmpeg -v error -y -i "$M/$1.mp3" -map 0:a -map_metadata -1 -t $n -af "volume=-1.5dB,afade=t=out:st=$((n-2)):d=2" -ar 44100 -b:a 128k "$1.mp3"
}
one A1 140 4 A-1 "チョコ・チョコ・しょうたいじょう" & one A2 164 4 A-2 "チョコ・チョコ・しょうたいじょう" & one B1 115 4 B-1 "ぴよぴよハートビート" & one B2 115 4 B-2 "ぴよぴよハートビート" & wait
one C1 174 3 C-1 "まよなかのチョコレートワルツ" & one C2 174 3 C-2 "まよなかのチョコレートワルツ" & wait
node -e '
const fs=require("fs"),L={A:"A イケイケ",B:"B キュート",C:"C ワルツ"},o=[];for(const k of ["A1","A2","B1","B2","C1","C2"])if(fs.existsSync(k+".json"))o.push({id:k,name:L[k[0]]+" "+k[1],file:k+".mp3",chart:k+".json"});fs.writeFileSync("songs.json",JSON.stringify(o,null,1));console.log(o.map(s=>s.name).join(" / "))'
