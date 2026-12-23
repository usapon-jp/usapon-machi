# 声・ドラム・ベース・ほか に分けた音から、歌に合わせた譜面を作る（demucs で分けたフォルダ, もとの譜面json, 出力json, [いちばん短い間の秒]）
# notes=[秒, レーン, 音の高さ(midi)] / chords=[秒, 根音, 0長調 1短調]（タップ音と かさねる楽器が 曲と同じ音になる）
import sys,json,numpy as np,librosa
D,src,dst=sys.argv[1:4];C=json.load(open(src));sr=22050;hop=128;END=C['notes'][-1][0]+.05
L=lambda k:librosa.load(f'{D}/{k}.wav',sr=sr)[0]
voc,dr,ot,ba=[L(k) for k in ('vocals','drums','other','bass')]
def onsets(y,delta=.12,fmax=8000):
    e=librosa.onset.onset_strength(y=y,sr=sr,hop_length=hop,n_fft=1024,n_mels=64,fmax=fmax);f=librosa.onset.onset_detect(onset_envelope=e,sr=sr,hop_length=hop,delta=delta);return f*hop/sr,e[f]
V,vs=onsets(voc,.07);A,as_=onsets(dr)
rms=librosa.feature.rms(y=voc,frame_length=1024,hop_length=hop)[0];loud=lambda t:rms[min(len(rms)-1,int((t+.05)*sr/hop))]
ok=np.array([loud(t)>.02 for t in V]);V,vs=V[ok],vs[ok]
b=np.array(C['beatTimes']);near=lambda a,t:a[np.argmin(np.abs(a-t))]-t
# 拍を ドラムの ほんとうの位置へ（まわり17拍の まん中の値で なめらかに）
d=np.array([near(A,t) for t in b]);d[np.abs(d)>.05]=np.nan;sh=np.array([np.nanmedian(d[max(0,i-8):i+9]) if np.isfinite(d[max(0,i-8):i+9]).sum()>3 else np.nan for i in range(len(b))]);sh=np.where(np.isnan(sh),np.nanmedian(d),sh);b=b+sh
f0,vf,_=librosa.pyin(voc,fmin=160,fmax=1400,sr=sr,frame_length=2048,hop_length=256);m0=librosa.hz_to_midi(f0)
ch=librosa.feature.chroma_cqt(y=ot+ba*.7+voc*.5,sr=sr,hop_length=512);cb=librosa.feature.chroma_cqt(y=ba,sr=sr,hop_length=512,fmin=librosa.note_to_hz('C1'),n_octaves=4)
MAJ=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];MIN=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17]
tot=ch.mean(1);ks=[(np.corrcoef(np.roll(p,k),tot)[0,1],k,i) for i,p in enumerate((MAJ,MIN)) for k in range(12)];_,key,mn=max(ks);scale={(key+x)%12 for x in ([0,2,3,5,7,8,10] if mn else [0,2,4,5,7,9,11])}
snap=lambda m:min((x for x in range(int(m)-2,int(m)+4) if x%12 in scale),key=lambda x:abs(x-m))
chords=[];pre=None;ST=3 if C['beats']==3 else 2 # 3拍子は 1小節に 1つ
for i in range(0,len(b)-ST,ST):
    if b[i]>END+3:break
    f=slice(int(b[i]*sr/512),int(b[i+ST]*sr/512));c=ch[:,f].mean(1);c=c/(c.max()+1e-6);q=cb[:,f].mean(1);q=q/(q.max()+1e-6)
    best=max((c[r]+c[(r+(3 if m else 4))%12]+c[(r+7)%12]+.8*q[r]+(.25 if pre==(r,m) else 0),r,m) for r in range(12) for m in (0,1) if {r,(r+(3 if m else 4))%12,(r+7)%12}<=scale)
    pre=best[1:];chords.append([round(float(b[i]),3),int(best[1]),int(best[2])])
def pitch(t):
    w=m0[int((t+.03)*sr/256):int((t+.2)*sr/256)];w=w[np.isfinite(w)]
    return float(np.median(w)) if len(w)>3 else None
en=lambda t:[s for s in C['sections'] if s[0]<=t+.05][-1][1] if C['sections'][0][0]<=t+.05 else .4
cand=[]
for i in range(len(b)-1):
    for h in (0,.5):
        t=b[i]+(b[i+1]-b[i])*h
        if t<2.2 or t>END:continue
        v=max([s for a,s in zip(V,vs) if abs(a-t)<.075],default=0);a=max([s for q,s in zip(A,as_) if abs(q-t)<.04],default=0)
        cand.append(dict(t=t,i=i,h=h,v=v,a=a))
mv=np.median([c['v'] for c in cand if c['v']]);ma=np.median([c['a'] for c in cand if c['a']]);B=C['beats']
sing=lambda t:rms[int(max(0,t-.8)*sr/hop):int((t+.8)*sr/hop)].max()>.03
for c in cand:
    g=c['i']%B;c['w']=(2+min(2,c['v']/mv) if c['v'] else 0)+(.35*min(2,c['a']/ma))+(.5 if c['h']==0 else 0)+(.4 if c['h']==0 and g==0 else .15 if B==4 and c['h']==0 and g==2 else 0)
    if not c['v']:c['w']-=0 if (c['h']==0 and (g in((0,2) if B==4 else (0,)) or en(c['t'])>.7)) else 9
    if not c['v'] and sing(c['t']) and g in((1,3) if B==4 else (1,2)):c['w']-=9
# 強い所から えらぶ。となりとは 1拍ちかく あける（片手で おせる速さ）
beat=max(np.median(np.diff(b)),float(sys.argv[4]) if len(sys.argv)>4 else 0);pick=[]
for c in sorted(cand,key=lambda c:-c['w']):
    if c['w']<.6:break
    if all(abs(c['t']-p['t'])>beat*.93 for p in pick):pick.append(c)
pick.sort(key=lambda c:c['t']);notes=[];last=1;run=0;lp=None
for c in pick:
    p=pitch(c['t']) if c['v'] else None
    if p is None:
        k=[x for x in chords if x[0]<=c['t']+.02] or chords[:1];r,mi=k[-1][1:];p=64+((r-64)%12)+[0,(3 if mi else 4),7][len(notes)%3]
        l=[0,1,2,1][len(notes)%4]
    else:
        l=last if lp is None or abs(p-lp)<.8 else min(2,last+1) if p>lp else max(0,last-1);lp=p
        if l==last:
            run+=1
            if run>=2:l=(l+1)%3 if l<2 else 1;run=0
        else:run=0
    q=snap(p);q+=12*(q<69);q-=12*(q>88);notes.append([round(float(c['t']),3),int(l),int(q)]);last=l
C.update(beatTimes=[round(float(x),3) for x in b],offset=round(float(b[0]),3),notes=notes,chords=chords,key=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][key]+('m' if mn else ''))
json.dump(C,open(dst,'w'),ensure_ascii=False,separators=(',',':'))
N=np.array([n[0] for n in notes]);s=[abs(near(V,t))<.06 for t in N if sing(t)];x=[near(A,t)*1000 for t in N if abs(near(A,t))<.05]
print('調',C['key'],'音符',len(N),'歌の所で歌にのる',sum(s),'/',len(s),'ドラムとのずれ中央',round(float(np.median(x)),1),'ms レーン',np.bincount([n[1] for n in notes]),'いちばん近い間',round(float(np.diff(N).min()),3),'1秒に',round(len(N)/END,2));NM='C C# D D# E F F# G G# A A# B'.split();print(' '.join(NM[c[1]]+('m' if c[2] else '') for c in chords))
