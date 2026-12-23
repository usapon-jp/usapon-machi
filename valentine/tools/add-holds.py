# 歌が のびている所の音符を「長押し」にする（声だけの wav, 譜面json, 出力json）。notes=[秒, レーン, 音の高さ, 長さ秒]
# 1つの指で遊べるよう、長押しの間に ほかの音符は置かない。歌の出だしにのっている音符は 消さない。
import sys,json,numpy as np,librosa
W,src,dst=sys.argv[1:4];C=json.load(open(src));sr=22050;N=[n[:3] for n in C['notes']];b=np.array(C['beatTimes']);beat=float(np.median(np.diff(b)))
y=librosa.load(W,sr=sr)[0];f0,_,_=librosa.pyin(y,fmin=160,fmax=1400,sr=sr,frame_length=2048,hop_length=256);m=librosa.hz_to_midi(f0);rms=librosa.feature.rms(y=y,frame_length=1024,hop_length=256)[0];fr=sr/256
# 音の高さ: 歌が はっきりしている所は、ほんとうに歌っている音にそろえる（最後に keep と付けると、音の高さを かえず、長押しも 少なめにする）
fix=0
if 'keep' not in sys.argv:
    for n in N:
        w=m[int((n[0]+.03)*fr):int((n[0]+.2)*fr)];w=w[np.isfinite(w)]
        if len(w)<7:continue
        q=float(np.median(w))
        if np.mean(np.abs(w-q)<.6)<.6:continue
        q=int(round(q));q+=12*(q<69);q-=12*(q>88)
        if (q-n[2])%12:n[2]=q;fix+=1
e=librosa.onset.onset_strength(y=y,sr=sr,hop_length=128,n_fft=1024,n_mels=64,fmax=8000);f=librosa.onset.onset_detect(onset_envelope=e,sr=sr,hop_length=128,delta=.07);V=f[e[f]>np.percentile(e[f],45)]*128/sr # はっきりした歌い出しだけ
half=np.sort(np.r_[b,(b[1:]+b[:-1])/2])
def sustain(t): # 同じ高さの声が つづく秒
    i=int((t+.05)*fr);ref=m[i:i+int(.18*fr)];ref=ref[np.isfinite(ref)]
    if len(ref)<4:return 0
    ref=np.median(ref);bad=0;j=i
    while j<len(m) and j<len(rms):
        ok=rms[j]>.018 and np.isfinite(m[j]) and min(abs(m[j]-ref),abs(abs(m[j]-ref)-12))<2.4
        bad=0 if ok else bad+1
        if bad>.13*fr:break
        j+=1
    return (j-bad)/fr-t
c=[]
for i,n in enumerate(N):
    d=sustain(n[0]);v=[x for x in V if n[0]+.18<x<n[0]+d-.05]
    if v:d=min(d,v[0]-n[0]) if len(v)>1 else d
    end=min(n[0]+min(d,beat*8,2.8),C['length']-.8);h=half[half<=end+.06]
    if not len(h):continue
    d=h[-1]-n[0]
    if d<max(.55,beat*(.95 if beat>.45 else 1.45)):continue
    c.append((d,i))
c=sorted(c,key=lambda x:-x[0])[:round(N[-1][0]/(12 if 'keep' in sys.argv else 6))] # 多すぎないよう、長いものから 6秒に1つくらいまで
hold={};last=-9
for d,i in sorted(c,key=lambda x:N[x[1]][0]):
    if N[i][0]-last<beat*3:continue
    hold[i]=d;last=N[i][0]+d
out=[];cut=0;until=-1
for i,n in enumerate(N):
    if n[0]<until:cut+=1;continue
    if i in hold:out.append([*n,round(float(hold[i]),3)]);until=n[0]+hold[i]+max(.3,beat*.7)
    else:out.append(n)
C['notes']=out;json.dump(C,open(dst,'w'),ensure_ascii=False,separators=(',',':'))
print('高さを直した',fix,'長押し',len(hold),'へった音符',cut,'のこり',len(out),[(round(N[i][0],1),round(float(d),2)) for i,d in hold.items()])
