"""Composes and synthesises the soundtrack. python3 tools/music.py [names...]"""
import numpy as np, sys, os, subprocess, re
SR=32000; OUT=os.path.join(os.path.dirname(__file__),'../web/assets/mus')
NM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def midi(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)',s); return NM[m[1]]+(m[2]=='#')-(m[2]=='b')+12*(int(m[3])+1)
Q={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10),'m7':(0,3,7,10),'M7':(0,4,7,11),'sus':(0,5,7),'dim':(0,3,6),'5':(0,7),'9':(0,4,7,14),'m9':(0,3,7,14)}
def chord(s):
    b=None
    if '/' in s: s,b=s.split('/')
    m=re.match(r'([A-G][#b]?)(.*)',s); r=midi(m[1]+'0')%12; return r,Q[m[2]],(midi(b+'0')%12 if b else r)
hz=lambda m:440*2**((m-69)/12)
def env(n,a,d,s,r,L):
    t=np.arange(n)/SR; e=np.minimum(t/max(a,1e-4),1); e*=s+(1-s)*np.exp(-np.maximum(t-a,0)/d); rel=np.clip((L-t)/r+1,0,1); return e*rel**1.5
def harm(f,n,amps,vib=0,vr=5.3,det=0,ph=0):
    t=np.arange(n)/SR; p=2*np.pi*f*(1+det)*t
    if vib: p+=vib*f/vr*np.minimum(t/.35,1)*(1-np.cos(2*np.pi*vr*t))
    o=np.zeros(n); K=int(min(len(amps),SR*.45/f))
    for k in range(K):
        if amps[k]: o+=amps[k]*np.sin((k+1)*p+ph*(k+1)*1.7)
    return o
saw=lambda c,n=40:[1/(k+1)/(1+((k+1)/c)**3) for k in range(n)]
rng=np.random.default_rng(3)
def I_pluck(f,L,v):
    n=int(SR*min(2.4,L+1.2)); t=np.arange(n)/SR; o=sum(np.sin(2*np.pi*f*(k+1)*(1+.0002*k*k)*t)*np.exp(-t*(2.2+k*1.5))*(1/(k+1))*(.5+abs(np.sin((k+1)*.55))) for k in range(min(12,int(SR*.45/f)))); return o*v*.5*np.minimum(t/.002,1)
def I_piano(f,L,v):
    n=int(SR*min(3,L+1.0)); t=np.arange(n)/SR; o=sum(np.sin(2*np.pi*f*(k+1)*(1+.0003*k*k)*t+k)*np.exp(-t*(1.1+k*.7))*(1/(k+1)**1.25) for k in range(min(14,int(SR*.45/f)))); return o*v*.55*np.minimum(t/.003,1)*np.clip((L+.9-t)/.5,0,1)
def I_bell(f,L,v):
    n=int(SR*3.2); t=np.arange(n)/SR; return v*.34*sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*d) for r,a,d in((.5,.35,.9),(1,1,1.2),(1.19,.35,1.7),(2,.6,2),(2.74,.3,3),(3.01,.35,3.5),(4.1,.15,5)))*np.minimum(t/.002,1)
def I_strings(f,L,v):
    n=int(SR*(L+.5)); a=saw(7 if f<400 else 5); return v*.24*sum(harm(f,n,a,.004,4.7+d*40,d,i) for i,d in enumerate((-.004,0,.005)))*env(n,.16,2,.85,.45,L)
def I_violin(f,L,v):
    n=int(SR*(L+.25)); a=[x*(1.5 if k in(1,2,4)else 1) for k,x in enumerate(saw(6))]; return v*.42*(harm(f,n,a,.007,5.8)+.35*harm(f,n,a,.006,5.2,.003,1))*env(n,.05,1,.85,.2,L)
def I_flute(f,L,v):
    n=int(SR*(L+.2)); nz=rng.standard_normal(n); nz=np.convolve(nz,np.ones(6)/6,'same')*.05; return v*.55*(harm(f,n,[1,.32,.12,.04],.005,5)+nz)*env(n,.05,1,.85,.14,L)
def I_choir(f,L,v):
    n=int(SR*(L+.6)); K=int(min(30,SR*.45/f)); am=[(np.exp(-((f*(k+1)-650)/220)**2)+.6*np.exp(-((f*(k+1)-1080)/200)**2)+.25*np.exp(-((f*(k+1)-2600)/400)**2)+.12/(k+1)) for k in range(K)]; return v*.34*sum(harm(f,n,am,.006,4.6+i*.5,d,i*2) for i,d in enumerate((-.005,.001,.006)))*env(n,.22,2,.9,.5,L)
def I_guitar(f,L,v):
    n=int(SR*(L+.06)); x=harm(f,n,saw(18),.0,5)+.8*harm(f*1.5,n,saw(18),0,5,.001)+.5*harm(f*2,n,saw(14),0,5,-.001); t=np.arange(n)/SR; x=np.tanh(x*3.2*(.55+.45*np.exp(-t*2.5))); k=np.hanning(13); k/=k.sum(); x=np.convolve(x,k,'same'); x-=np.convolve(x,np.ones(200)/200,'same'); return v*.3*x*env(n,.004,1.5,.75,.05,L)
def I_lead(f,L,v):
    n=int(SR*(L+.15)); x=harm(f,n,saw(16),.009,5.9)+.5*harm(f,n,saw(10),.008,5.9,.004,1); x=np.tanh(x*2); k=np.hanning(9); k/=k.sum(); return v*.3*np.convolve(x,k,'same')*env(n,.012,1,.85,.12,L)
def I_bass(f,L,v):
    n=int(SR*(L+.08)); t=np.arange(n)/SR; return v*.62*(harm(f,n,saw(5,16))*.7+np.sin(2*np.pi*f*t)*.7)*env(n,.006,.8,.6,.07,L)
def I_brass(f,L,v):
    n=int(SR*(L+.2)); return v*.3*(harm(f,n,saw(10),.003,5)+.6*harm(f,n,saw(8),.003,5,.004,1))*env(n,.05,.5,.8,.15,L)
def I_harp(f,L,v): return I_pluck(f,L,v)*.9
INS={k[2:]:v for k,v in globals().items() if k.startswith('I_')}
def drum(k):
    r=np.random.default_rng(ord(k[0])); 
    if k=='k': t=np.arange(int(SR*.32))/SR; return np.sin(2*np.pi*(48*t+ (110/28)*(1-np.exp(-t*28))))*np.exp(-t*11)*1.1
    if k=='s': t=np.arange(int(SR*.25))/SR; z=r.standard_normal(len(t)); return (.5*z*np.exp(-t*17)+.6*np.sin(2*np.pi*190*t)*np.exp(-t*24))*.75
    if k=='h': t=np.arange(int(SR*.07))/SR; z=r.standard_normal(len(t)); return np.diff(z,prepend=0)*np.exp(-t*65)*.22
    if k=='o': t=np.arange(int(SR*.3))/SR; z=r.standard_normal(len(t)); return np.diff(z,prepend=0)*np.exp(-t*11)*.17
    if k=='c': t=np.arange(int(SR*1.6))/SR; z=r.standard_normal(len(t)); return np.diff(z,prepend=0)*np.exp(-t*2.8)*.3
    if k=='t': t=np.arange(int(SR*.5))/SR; return np.sin(2*np.pi*(85*t+(60/14)*(1-np.exp(-t*14))))*np.exp(-t*7)*.9
    if k=='b': t=np.arange(int(SR*.18))/SR; z=r.standard_normal(len(t)); return (np.sin(2*np.pi*260*t)*np.exp(-t*24)+.15*z*np.exp(-t*50))*.5
    if k=='a': t=np.arange(int(SR*.09))/SR; z=r.standard_normal(len(t)); return z*np.exp(-t*40)*np.minimum(t/.02,1)*.16
    if k=='g': t=np.arange(int(SR*.22))/SR; return sum(np.sin(2*np.pi*q*t) for q in(540,811,1270))*np.exp(-t*18)*.16
class Song:
    def __init__(s,bpm,bars,beats=4): s.e=60/bpm/2; s.bar=beats*2; s.n=int(round(bars*s.bar*s.e*SR)); s.bars=bars; s.dry=np.zeros((s.n,2)); s.wet=np.zeros((s.n,2)); s.D={}
    def add(s,x,t,pan=0,wet=.3):
        i=int(round(t*s.e*SR))%s.n; l=np.cos((pan+1)*np.pi/4)*1.3; r=np.sin((pan+1)*np.pi/4)*1.3
        while len(x):
            m=min(len(x),s.n-i); y=x[:m,None]*np.array([l,r]); s.dry[i:i+m]+=y; s.wet[i:i+m]+=y*wet; x=x[m:]; i=0
    def note(s,ins,m,t,L,v=1,pan=0,wet=.3,gate=.95): s.add(INS[ins](hz(m),L*s.e*gate,v),t,pan,wet)
    def mel(s,ins,txt,bar=0,tr=0,v=.8,pan=0,wet=.35,gate=.97):
        t=bar*s.bar
        for tok in txt.replace('|',' ').split():
            n,_,l=tok.partition(':'); l=float(l or 1)
            if n!='-': s.note(ins,midi(n)+tr,t,l,v*(1.06 if (t%s.bar)==0 else 1),pan,wet,gate)
            t+=l
        return (t-bar*s.bar)/s.bar
    def chords(s,prog,bar=0):
        o=[]; t=bar*s.bar
        for p in prog.split('|'):
            cs=p.split(); 
            for c in cs: o.append((t,s.bar/len(cs),chord(c))); t+=s.bar/len(cs)
        return o
    def pad(s,ins,ch,base=55,v=.4,wet=.5):
        for t,L,(r,q,b) in ch:
            for i,x in enumerate(q):
                m=r+x; 
                while m<base: m+=12
                while m>base+12: m-=12
                s.note(ins,m,t,L,v,(i-1)*.45,wet,1)
    def arp(s,ins,ch,pat,base=60,v=.4,step=1,wet=.35,pan=.3,gate=1.2):
        for t,L,(r,q,b) in ch:
            T=[]; 
            for o in range(4): T+=[r+x+12*o for x in q if x<12]
            m0=min(m for m in range(r,140,12) if m>=base); T=[m0-r+x for x in T]; k=0; u=0
            while u<L-1e-6:
                p=pat[k%len(pat)]
                if p is not None: s.note(ins,T[p],t+u,step,v*(1.15 if k%4==0 else .9),pan*(1 if k%2 else -1),wet,gate)
                k+=1;u+=step
    def bass(s,ch,pat,base=33,v=.6,ins='bass',gate=.9):
        for t,L,(r,q,b) in ch:
            m=min(x for x in range(b,140,12) if x>=base); u=0
            for tok in (pat.split()*8):
                o,_,l=tok.partition(':'); l=float(l or 1)
                if u>=L-1e-6: break
                if o!='-': s.note(ins,m+{'1':0,'5':7,'8':12,'4':5,'b7':10}[o],t+u,min(l,L-u),v,0,.06,gate)
                u+=l
    def drums(s,pat,b0,b1,v=.6):
        for k,p in pat.items():
            x=s.D.setdefault(k,drum(k)); st=s.bar/len(p) 
            for b in range(b0,b1):
                for i,c in enumerate(p):
                    if c!='.': s.add(x*v*(1 if c=='x' else .5),b*s.bar+i*st,{'h':.35,'o':.35,'c':-.3,'b':-.4,'a':.4,'g':.4}.get(k,0),.12 if k!='t' else .4)
    def out(s,name,rev=1.9,amt=.5,q='112k'):
        n=s.n; m=int(SR*3); t=np.arange(m)/SR; W=np.zeros_like(s.dry)
        for c in (0,1):
            ir=np.random.default_rng(20+c).standard_normal(m)*np.exp(-t*6.9/rev)*np.minimum(t/.015,1); ir=np.convolve(ir,np.ones(4)/4,'same'); ir/=np.sqrt((ir**2).sum()); big=np.zeros(n); 
            for i in range(0,m,n): seg=ir[i:i+n]; big[:len(seg)]+=seg
            W[:,c]=np.real(np.fft.irfft(np.fft.rfft(s.wet[:,c])*np.fft.rfft(big),n))
        x=s.dry+W*amt*1.6; x/=np.sqrt((x**2).mean())*6.2; x=np.tanh(x*1.15)*.9
        pre=int(SR*.25); y=np.concatenate([x[-pre:],x,x[:pre]]); pcm=(np.clip(y,-1,1)*32000).astype('<i2').tobytes(); os.makedirs(OUT,exist_ok=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a',q,f'{OUT}/{name}.mp3'],input=pcm,check=True); print(name,round(n/SR,3),flush=True); open(f'{OUT}/{name}.len','w').write(str(n/SR))
T={}
def track(f): T[f.__name__]=f; return f
@track
def title():
    s=Song(84,24); A='Dm|Bb|F|C|Dm|Bb|Gm|A'; B='F|C/E|Dm|Bb|F|C/E|Gm A|D'; c=s.chords(A+'|'+A+'|'+B); s.pad('strings',c,50,.5); s.pad('choir',c[8:],57,.28); s.arp('harp',c,[0,2,3,4,5,4,3,2],50,.5); s.bass(c,'1:4 5:4',33,.45)
    a='D5:3 E5:1 F5:2 A5:2|G5:3 F5:1 D5:4|C5:3 F5:1 A5:2 G5:2|E5:6 C5:2|D5:3 E5:1 F5:2 A5:2|D6:3 C6:1 A#5:4|A#5:2 A5:2 G5:2 F5:2|E5:8'
    b='C6:4 A5:3 F5:1|G5:3 A5:1 C6:4|D6:3 C6:1 A5:2 F5:2|A#5:3 A5:1 G5:2 F5:2|A5:4 C6:3 F6:1|E6:3 D6:1 C6:4|A#5:2 D6:2 C#6:2 E6:2|D6:8'
    s.mel('flute',a,0,0,.75); s.mel('violin',a,8,0,.62); s.mel('flute',a,8,0,.35,.4); s.mel('violin',b,16,0,.72); s.mel('strings',b,16,-12,.5)
    for b_ in range(0,24,2): s.note('bell',62 if b_%8<6 else 57,b_*8,8,.5,-.3,.8)
    s.drums({'t':'x...x.o.','c':'........'},8,24,.45); s.drums({'c':'x.......'},8,9,.5); s.drums({'c':'x.......'},16,17,.6); s.out('title',2.8,.7)
@track
def village():
    s=Song(108,24); A='G|D/F#|Em|C|G|D/F#|C D|G'; B='C|D|Bm|Em|C|D|Am7 D|G'; c=s.chords(A+'|'+A+'|'+B); s.arp('pluck',c,[0,2,1,2,3,2,1,2],50,.55); s.pad('strings',c[9:],55,.25); s.bass(c,'1:3 5:1 1:2 5:2',33,.42)
    a='D5:2 B4:1 D5:1 G5:3 F#5:1|E5:1 D5:1 B4:2 A4:4|B4:1 C5:1 D5:2 E5:2 G5:2|E5:3 D5:1 C5:4|D5:2 B4:1 D5:1 G5:3 A5:1|B5:1 A5:1 G5:2 F#5:4|E5:1 G5:1 C5:2 A4:1 B4:1 C5:1 F#5:1|G5:6 -:2'
    b='E5:2 G5:2 C6:3 B5:1|A5:1 G5:1 F#5:2 D5:4|D5:1 F#5:1 B5:3 A5:1 F#5:2|G5:3 F#5:1 E5:4|E5:1 F#5:1 G5:2 C6:2 E6:2|D6:3 C6:1 A5:4|C6:2 A5:1 G5:1 F#5:2 A5:2|G5:6 -:2'
    s.mel('flute',a,0,0,.7,-.1); s.mel('flute',a,8,0,.6,-.2); s.mel('violin',a,8,-12,.35,.3); s.mel('violin',b,16,0,.55,.1); s.mel('flute',b,16,0,.4,-.3); s.drums({'b':'x..o..x.x..o.ox.','a':'x.x.x.x.'},0,24,.45); s.drums({'t':'x.......'},16,24,.3); s.out('village',1.5,.45)
@track
def strand():
    s=Song(152,32); A='D|A|Bm|G|D|A|G|A'; B='Bm|G|D|A|Bm|G|Em7|A'; C_='G|A|F#m|Bm|G|A|D|A'; c=s.chords('|'.join([A,A,B,C_])); s.pad('strings',c,52,.34); s.arp('pluck',c,[0,2,3,2,4,3,2,3],50,.38); s.bass(c,'1 1 8 1 1 5 8 5',33,.52)
    for t,L,(r,q,b) in c[8:]:
        m=40+((r-40)%12); [s.note('guitar',m,t+u,l,.36,(-.5 if u%4 else .5),.12) for u,l in((0,2),(3,1),(4,2),(6,2))]
    a='F#5:3 E5:1 D5:2 A5:2|C#6:3 B5:1 A5:4|B5:2 A5:1 B5:1 D6:2 F#5:2|G5:3 A5:1 B5:4|F#5:3 E5:1 D5:2 A5:2|E6:3 D6:1 C#6:2 A5:2|B5:1 A5:1 G5:2 B5:2 D6:2|C#6:6 -:2'
    b='D6:3 C#6:1 B5:2 F#5:2|G5:3 A5:1 B5:2 D6:2|A5:3 F#5:1 D5:2 F#5:2|E5:6 -:2|D6:3 C#6:1 B5:2 D6:2|E6:3 D6:1 B5:2 G5:2|E5:1 G5:1 B5:2 D6:1 C#6:1 B5:2|C#6:4 E6:4'
    d='B5:2 D6:2 G6:3 F#6:1|E6:3 C#6:1 A5:4|A5:2 C#6:2 F#6:3 E6:1|D6:3 C#6:1 B5:4|B5:1 C#6:1 D6:2 G6:2 F#6:2|E6:2 F#6:1 E6:1 C#6:2 A5:2|D6:6 A5:2|C#6:4 E6:4'
    s.mel('violin',a,0,0,.62); s.mel('lead',a,8,0,.5,.1); s.mel('violin',a,8,0,.4,-.3); s.mel('lead',b,16,0,.52); s.mel('violin',d,24,0,.62,-.2); s.mel('lead',d,24,-12,.36,.3); s.mel('brass','D4:8|E4:8|F#4:8|G4:8|D4:8|E4:8|G4:8|A4:8',0,0,.35)
    s.drums({'k':'x...x.o.','s':'..x...x.','h':'xoxoxoxo'},0,32,.55); [s.drums({'c':'x.......'},b,b+1,.5) for b in(0,8,16,24)]; s.drums({'s':'....oxxx','t':'x.x.....'},31,32,.4); s.out('strand',1.3,.3)
@track
def grotto():
    s=Song(92,16); c=s.chords('Em|C|Am|B|Em|C|F|B|Em9|Am|Em|F#dim B|C|D|Am|B'.replace('Em9','Em')); s.pad('choir',c,50,.3,.8); s.pad('strings',c,45,.3,.6); s.arp('bell',c,[0,None,3,None,2,None,4,1],64,.22,1,.8); s.arp('pluck',c,[0,2,4,2],52,.35,2,.6); s.bass(c,'1:6 5:2',28,.45)
    s.mel('flute','B5:4 G5:3 F#5:1|E5:8|C6:3 B5:1 A5:2 E5:2|F#5:8|G5:3 A5:1 B5:2 E6:2|D6:3 C6:1 G5:4|A5:2 C6:2 F5:2 A5:2|D#5:8|B5:4 E6:4|E6:2 D6:1 C6:1 A5:4|G5:3 F#5:1 E5:4|C6:2 A5:2 B5:4|E5:2 G5:2 C6:3 B5:1|A5:3 G5:1 F#5:4|E5:2 C5:2 A5:2 G5:2|F#5:4 D#5:4',0,0,.5,0,.8); s.drums({'t':'x.....o.','g':'....o...','a':'..o...o.'},0,16,.4); s.out('grotto',3.2,.9)
@track
def mire():
    s=Song(96,24,3); c=s.chords('Am|G|F|E|Am|G|F E|Am|C|G|Dm|Am|F|C|Dm|E|Am|Em|F|C|Dm|Am|E|Am'); s.pad('strings',c,52,.36); s.arp('harp',c,[0,2,3,4,3,2],50,.5); s.bass(c,'1:4 5:2',33,.42)
    s.mel('violin','A4:2 C5:1 E5:3|D5:2 B4:1 G4:3|A4:2 C5:1 F5:3|E5:4 G#4:2|A4:2 C5:1 E5:3|G5:2 F5:1 D5:3|C5:2 A4:1 B4:2 G#4:1|A4:6|G5:3 E5:1 C5:2|B4:2 D5:1 G5:3|F5:2 E5:1 D5:3|E5:4 C5:2|A5:3 G5:1 F5:2|G5:2 E5:1 C5:3|D5:2 F5:1 A5:3|G#5:6|E5:2 A5:1 C6:3|B5:2 G5:1 E5:3|A5:2 F5:1 C5:3|G5:4 E5:2|F5:2 E5:1 D5:3|C5:2 B4:1 A4:3|B4:2 C5:1 D5:1 B4:2|A4:6',0,0,.6,0,.5); s.mel('flute','-:48|E6:3 C6:3|D6:6|A5:3 D6:3|C6:6|C6:3 A5:3|G5:6|F5:3 A5:3|B5:6',0,0,.35,.4,.7); s.drums({'t':'x.....','b':'..o.o.','a':'.o.o.o'},0,24,.38); s.drums({'g':'....o.'},8,16,.35); s.out('mire',2.4,.65)
@track
def cinder():
    s=Song(160,32); A='Em|Em|C|D|Em|Em|Am|B'; B='C|D|Em|G|C|D|B|B'; c=s.chords('|'.join([A,A,B,A])); s.pad('strings',c,52,.3); s.bass(c,'1 1 1 8 1 1 b7 8',28,.55)
    for t,L,(r,q,b) in c:
        m=40+((r-40)%12); [s.note('guitar',m+o,t+u,l*.8,.42,p,.1) for p in(-.6,.6) for u,l,o in((0,1,0),(1,1,0),(2,1,0),(3,1.5,0),(5,1,0),(6,2,0))]
    a='E5:1 G5:1 B5:2 A5:1 G5:1 F#5:2|G5:3 F#5:1 E5:4|C6:2 B5:1 A5:1 G5:2 E5:2|F#5:3 G5:1 A5:4|E5:1 G5:1 B5:2 E6:2 D6:2|B5:3 A5:1 G5:4|A5:1 B5:1 C6:2 E6:2 C6:2|B5:4 D#6:4'
    b='E6:3 D6:1 C6:2 G5:2|F#6:3 E6:1 D6:2 A5:2|G6:3 F#6:1 E6:2 B5:2|D6:4 B5:4|C6:1 D6:1 E6:2 G6:2 E6:2|F#6:2 D6:2 A5:2 F#5:2|B5:2 D#6:2 F#6:2 A6:2|B6:6 -:2'
    s.mel('lead',a,0,0,.55); s.mel('lead',a,8,0,.55); s.mel('violin',a,8,0,.45,-.3); s.mel('violin',b,16,0,.6,-.1); s.mel('lead',b,16,-12,.42,.3); s.mel('lead',a,24,0,.55); s.mel('brass','E4:4 G4:4|B4:8|C5:4 G4:4|A4:8|E4:4 G4:4|B4:8|A4:4 E4:4|F#4:8',24,0,.45)
    s.drums({'k':'x.x..x..x.xx.x..','s':'..x...x.','h':'x.x.x.x.'},0,32,.6); [s.drums({'c':'x.......'},b,b+1,.55) for b in range(0,32,4)]; s.out('cinder',1.1,.25)
@track
def foundry():
    s=Song(126,16); c=s.chords('Cm|Cm|Ab|G|Cm|Cm|Fm|G|Ab|Bb|Cm|Cm|Fm|Ab|G|G'); s.pad('brass',c,48,.3); s.pad('choir',c[8:],55,.3); s.bass(c,'1 1 - 1 5 - 1 b7',28,.55); s.arp('pluck',c,[0,3,2,4,3,2,1,2],52,.35)
    s.mel('strings','G5:3 D#5:1 C5:4|G5:2 G#5:2 G5:2 F5:2|D#5:3 F5:1 G#5:4|G5:4 B4:4|C5:2 D#5:2 G5:2 C6:2|B5:3 C6:1 G5:4|G#5:2 F5:2 C6:2 G#5:2|G5:8|C6:3 A#5:1 G#5:2 D#5:2|D6:3 C6:1 A#5:2 F5:2|D#6:4 D6:2 C6:2|G5:8|F5:2 G#5:2 C6:3 D#6:1|D6:2 C6:2 G#5:4|B5:3 C6:1 D6:4|G5:8',0,0,.6); s.drums({'k':'x..x..x.','s':'....x...','g':'x.xox.xo','t':'......xo'},0,16,.55); s.out('foundry',1.8,.45)
@track
def frost():
    s=Song(118,24); A='Fm|Db|Ab|Eb|Fm|Db|Bbm|C'; B='Db|Eb|Cm|Fm|Db|Eb|Ab|C'; c=s.chords(A+'|'+A+'|'+B); s.pad('strings',c,53,.36); s.arp('bell',c,[0,2,4,3],65,.2,1,.6); s.arp('harp',c,[0,2,3,4,5,4,3,2],53,.36); s.bass(c,'1:3 1:1 5:2 8:2',29,.45)
    a='C6:4 G#5:3 F5:1|F5:2 G#5:2 C#6:4|C6:3 A#5:1 G#5:2 D#5:2|G5:8|G#5:3 A#5:1 C6:2 F6:2|F6:3 D#6:1 C#6:4|A#5:2 C#6:2 F5:2 C#6:2|C6:4 E5:4'
    b='F6:3 D#6:1 C#6:2 G#5:2|G6:3 F6:1 D#6:2 A#5:2|D#6:3 D6:1 C6:2 G5:2|G#5:3 G5:1 F5:4|C#6:2 D#6:2 F6:2 G#6:2|G6:3 F6:1 D#6:4|C6:2 D#6:2 G#6:3 G6:1|E6:4 G6:4'
    s.mel('violin',a,0,0,.58,0,.5); s.mel('flute',a,8,0,.5,-.2,.5); s.mel('violin',a,8,-12,.4,.3); s.mel('violin',b,16,0,.66,0,.5); s.mel('choir',b,16,-12,.35); s.drums({'k':'x.....x.','s':'....x...','a':'xoxoxoxo'},8,24,.45); s.drums({'a':'x.x.x.x.'},0,8,.5); s.out('frost',2.3,.6)
@track
def belfry():
    s=Song(72,16); c=s.chords('Bm|G|Em|F#|Bm|D|Em|F#|G|A|F#m|Bm|Em|G|F#|F#'); s.pad('choir',c,50,.42,.8); s.pad('strings',c,47,.35,.6); s.bass(c,'1:8',28,.42); s.arp('piano',c,[0,2,3,4,5,4,3,2],47,.34,1,.6)
    s.mel('bell','F#5:4 D5:4|B4:6 D5:2|E5:4 G5:4|F#5:8|F#5:4 B5:4|A5:6 F#5:2|G5:4 E5:4|A#5:8|B5:4 D6:4|C#6:6 A5:2|A5:4 F#5:4|D5:8|G5:4 B5:4|D6:4 B5:4|C#6:8|A#5:8',0,0,.6,0,.8); s.out('belfry',3.5,1)
@track
def palace():
    s=Song(138,32); A='Gm|Eb|Bb|F|Gm|Eb|Cm|D'; B='Eb|F|Dm|Gm|Cm|Eb|D|D'; c=s.chords('|'.join([A,A,B,B])); s.pad('choir',c,55,.34); s.pad('strings',c,50,.34); s.bass(c,'1 1 8 1 5 1 8 5',31,.5); s.arp('piano',c,[0,2,3,4,3,2,1,2],55,.3)
    a='D5:2 G5:1 A5:1 A#5:3 A5:1|G5:3 F5:1 D#5:4|D5:2 F5:1 G5:1 A#5:3 D6:1|C6:6 -:2|D6:3 C6:1 A#5:2 G5:2|D#6:3 D6:1 A#5:4|C6:2 D#6:2 G5:2 C6:2|A5:4 F#5:4'
    b='G6:3 F6:1 D#6:2 A#5:2|A5:2 C6:2 F6:4|F6:3 E6:1 D6:2 A5:2|A#5:3 A5:1 G5:4|D#6:2 D6:1 C6:1 G5:2 C6:2|A#5:2 D#6:2 G6:4|F#6:3 G6:1 A6:4|D6:8'
    s.mel('violin',a,0,0,.58); s.mel('brass',a,8,0,.5); s.mel('violin',a,8,0,.4); s.mel('violin',b,16,0,.62); s.mel('lead',b,24,0,.5); s.mel('violin',b,24,0,.45,-.3)
    for t,L,(r,q,bb) in c[16:]:
        m=40+((r-40)%12); [s.note('guitar',m,t+u,l*.85,.33,p,.1) for p in(-.6,.6) for u,l in((0,2),(2,1),(3,1),(4,2),(6,2))]
    s.drums({'k':'x...x...','s':'..x...x.','h':'xoxoxoxo'},8,32,.52); s.drums({'t':'x..x..x.'},0,8,.5); [s.drums({'c':'x.......'},b,b+1,.5) for b in(8,16,24)]; s.out('palace',1.9,.45)
@track
def boss():
    s=Song(172,32); A='Am|Am|F|G|Am|Am|Dm|E'; B='F|G|C|Am|Dm|E|Am|E'; c=s.chords('|'.join([A,A,B,A])); s.pad('strings',c,52,.3); s.bass(c,'1 1 8 1 1 8 1 b7',28,.52)
    for t,L,(r,q,b) in c:
        m=40+((r-40)%12); [s.note('guitar',m,t+u,l*.75,.42,p,.08) for p in(-.6,.6) for u,l in((0,1),(1,.5),(1.5,.5),(2,1),(3,1),(4,1),(5,.5),(5.5,.5),(6,1),(7,1))]
    a='A5:1 C6:1 E6:2 D6:1 C6:1 B5:2|C6:1 B5:1 A5:2 E5:4|F5:1 A5:1 C6:2 F6:2 E6:2|D6:3 B5:1 G5:4|A5:1 C6:1 E6:2 A6:2 G6:2|E6:3 D6:1 C6:4|F6:2 E6:1 D6:1 A5:2 D6:2|B5:4 G#5:4'
    b='A6:3 G6:1 F6:2 C6:2|B5:2 D6:2 G6:4|G6:3 F6:1 E6:2 C6:2|E6:3 D6:1 C6:2 A5:2|D6:1 E6:1 F6:2 A6:2 F6:2|E6:2 G#6:2 B6:4|A6:6 E6:2|G#6:8'
    s.mel('violin',a,0,0,.55); s.mel('lead',a,8,0,.55); s.mel('lead',b,16,0,.55); s.mel('violin',b,16,0,.45,-.3); s.mel('lead',a,24,0,.5); s.mel('violin',a,24,0,.45,-.3); s.mel('brass','A4:3 A4:1 E4:4|A4:4 C5:4|F4:3 F4:1 A4:4|G4:4 B4:4|A4:3 A4:1 E4:4|A4:4 C5:4|D5:4 A4:4|E4:4 G#4:4',0,0,.45)
    s.drums({'k':'x.x.x.xxx.x.x.x.','s':'..x...x.','h':'xxxxxxxx'},0,32,.58); [s.drums({'c':'x.......'},b,b+1,.5) for b in range(0,32,4)]; s.drums({'s':'....xxxx'},15,16,.4); s.drums({'s':'....xxxx'},31,32,.4); s.out('boss',1.0,.22)
@track
def final():
    s=Song(150,40); I='Dm|Dm|Bb|A|Dm|Dm|Gm|A'; A='Dm|Bb|F|C|Dm|Bb|Gm|A'; B='F|C|Dm|Bb|F|C|Gm|A'; c=s.chords('|'.join([I,A,A,B,I])); s.pad('choir',c,57,.42,.6); s.pad('strings',c,50,.34); s.bass(c,'1 1 8 1 1 1 8 b7',26,.55)
    for t,L,(r,q,b) in c:
        m=38+((r-38)%12); [s.note('guitar',m,t+u,l*.75,.42,p,.08) for p in(-.6,.6) for u,l in((0,1),(1,1),(2,.5),(2.5,.5),(3,1),(4,1),(5,1),(6,.5),(6.5,.5),(7,1))]
    a='D6:3 E6:1 F6:2 A6:2|G6:3 F6:1 D6:4|C6:3 F6:1 A6:2 G6:2|E6:6 C6:2|D6:3 E6:1 F6:2 A6:2|A#6:3 A6:1 F6:4|A#5:2 D6:2 G6:2 F6:2|E6:4 C#6:4'
    b='C6:4 A5:3 F5:1|G5:3 A5:1 C6:4|D6:3 C6:1 A5:2 F5:2|A#5:3 A5:1 G5:2 F5:2|A5:4 C6:3 F6:1|E6:3 D6:1 C6:4|A#5:2 D6:2 G6:2 D6:2|C#6:2 E6:2 A6:4'
    i='D5:1 D5:1 F5:1 D5:1 G#5:2 G5:2|F5:2 D5:2 A4:4|A#4:1 D5:1 F5:2 E5:2 D5:2|C#5:4 E5:4|D5:1 D5:1 F5:1 D5:1 G#5:2 A5:2|D6:2 C6:2 A5:4|G5:2 A#5:2 D6:2 G5:2|A5:8'
    s.mel('brass',i,0,0,.55); s.mel('strings',i,0,12,.4); s.mel('violin',a,8,0,.58); s.mel('lead',a,16,-12,.5); s.mel('violin',a,16,0,.5,-.3); s.mel('violin',b,24,0,.62); s.mel('choir',b,24,0,.45); s.mel('brass',i,32,0,.55); s.mel('violin',i,32,12,.45)
    for b_ in range(0,40,4): s.note('bell',50,b_*8,8,.8,0,.6)
    s.drums({'k':'x.xxx.x.x.xxx.xx','s':'..x...x.','h':'x.x.x.x.','t':'x......x'},0,40,.56); [s.drums({'c':'x.......'},b,b+1,.55) for b in range(0,40,4)]; s.out('final',1.5,.34)
@track
def ending():
    s=Song(80,24); A='D|A/C#|Bm|G|D|A/C#|G A|D'; B='G|A|F#m|Bm|G|A|Em7 A|D'; c=s.chords(A+'|'+A.replace('D|','D|',1)+'|'+B); s.arp('piano',c,[0,2,3,4,5,4,3,2],50,.42,1,.5); s.pad('strings',c[8:],54,.4); s.bass(c,'1:4 5:4',33,.38); s.pad('choir',c[16:],57,.3)
    a='F#5:3 G5:1 A5:2 D6:2|C#6:3 B5:1 A5:4|B5:3 A5:1 F#5:2 D5:2|G5:6 A5:2|F#5:3 G5:1 A5:2 D6:2|E6:3 D6:1 C#6:4|B5:2 D6:2 C#6:2 E6:2|D6:8'
    b='B5:4 D6:3 G6:1|F#6:3 E6:1 C#6:4|A5:2 C#6:2 F#6:3 E6:1|D6:6 B5:2|B5:2 D6:2 G6:3 A6:1|F#6:2 E6:2 C#6:4|E6:2 G5:2 C#6:2 E6:2|D6:8'
    s.mel('piano',a,0,0,.75,0,.5); s.mel('violin',a,8,0,.6,0,.5); s.mel('violin',b,16,0,.66,0,.5); s.mel('flute',b,16,0,.35,.3,.5); s.drums({'t':'x.......','a':'x.o.x.o.'},8,24,.35); s.note('bell',62,0,8,.6); s.out('ending',2.6,.7)
if __name__=='__main__':
    for n in (sys.argv[1:] or T): T[n]()
