// お土産の 写真の ポーズ。うけつけ（server/）も この一覧で たしかめるので、ほかを 読みこまない。
export const POSES=[
  {id:'niko',name:'にっこり',turn:.24,wl:.16,wr:.16,hz:.08},
  {id:'banzai',name:'ばんざーい',turn:.12,y:.06,wl:1.05,wr:1.05,hx:-.14,ll:.12,lr:.12},
  {id:'wave',name:'やっほー',turn:.18,wl:1.1,wr:.1,hz:-.13,tilt:-.05},
  {id:'gift',name:'チョコを どうぞ',turn:.36,wl:.3,wr:.3,fl:1.15,fr:1.15,hx:-.04,hz:.08,hold:1},
  {id:'jump',name:'ジャンプ',turn:.3,y:.12,tilt:.17,wl:1,wr:.8,ll:-.75,lr:.5,hx:-.1,hz:.05},
  {id:'sit',name:'おすわり',turn:.3,ll:-1.2,lr:-1.2,sit:1,wl:.12,wr:.12,hz:.09},
  {id:'dance',name:'ダンス',turn:-.42,tilt:-.12,wl:.78,wr:.42,fr:.5,ll:.1,lr:-.55,hz:.12,hy:.2},
  {id:'back',name:'ふりむき',turn:2.2,wl:.35,wr:.35,hy:-1.3,hz:.06}
];
export const poseOf=id=>POSES.find(p=>p.id===id)??POSES[0];
