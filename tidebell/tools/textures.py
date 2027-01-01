"""Paints every tileable terrain/prop texture from scratch. python3 tools/textures.py"""
import numpy as np, os, math, random
from PIL import Image, ImageDraw, ImageFilter
N=512; OUT=os.path.join(os.path.dirname(__file__),'../web/assets/tex'); rng=np.random.default_rng(7); random.seed(7)
def noise(beta=2.0,lo=1,hi=256,seed=None,aspect=(1,1)):
    r=np.random.default_rng(seed) if seed is not None else rng
    f=np.fft.fft2(r.standard_normal((N,N))); ky=np.fft.fftfreq(N)[:,None]*N*aspect[0]; kx=np.fft.fftfreq(N)[None]*N*aspect[1]; k=np.hypot(kx,ky); m=np.zeros_like(k); ok=(k>=lo)&(k<=hi); m[ok]=k[ok]**(-beta/2)
    o=np.real(np.fft.ifft2(f*m)); o-=o.min(); return o/o.max()
def blur(a,s):
    k=np.fft.fftfreq(N); g=np.exp(-2*(np.pi*s)**2*(k[:,None]**2+k[None]**2)); 
    if a.ndim==3: return np.stack([blur(a[...,i],s) for i in range(3)],-1)
    return np.real(np.fft.ifft2(np.fft.fft2(a)*g))
def ramp(t,cols):
    t=np.clip(t,0,1)*(len(cols)-1); i=np.minimum(t.astype(int),len(cols)-2); f=(t-i)[...,None]; c=np.array(cols,float); return c[i]*(1-f)+c[i+1]*f
H=lambda s:tuple(int(s[i:i+2],16) for i in (0,2,4))
def voronoi(n,jit=.9,sx=1,sy=1,seed=1):
    r=np.random.default_rng(seed); nx,ny=int(n*sx),int(n*sy); px=(np.arange(nx)[None]+.5+(r.random((ny,nx))-.5)*jit)/nx*N; py=(np.arange(ny)[:,None]+.5+(r.random((ny,nx))-.5)*jit)/ny*N
    X,Y=np.meshgrid(np.arange(N),np.arange(N)); d1=np.full((N,N),1e9); d2=d1.copy(); idx=np.zeros((N,N),int)
    for k,(x,y) in enumerate(zip(px.ravel(),py.ravel())):
        dx=np.abs(X-x); dx=np.minimum(dx,N-dx)*sx; dy=np.abs(Y-y); dy=np.minimum(dy,N-dy)*sy; d=np.hypot(dx,dy); c=d<d1; d2=np.where(c,d1,np.minimum(d2,d)); d1=np.where(c,d,d1); idx=np.where(c,k,idx)
    return d1,d2,idx
def emboss(h,s=3):
    return (np.roll(h,1,0)-np.roll(h,-1,0)+np.roll(h,1,1)-np.roll(h,-1,1))*-s
def save(a,name,q=86):
    a=np.clip(a,0,255).astype(np.uint8); Image.fromarray(a).save(f'{OUT}/{name}.webp',quality=q,method=6)
def mossy(c,amt,seed,cols=('3f5a2a','5f7a38','8a9a50')):
    f=noise(2.1,2,60,seed+50)*.6+noise(1.2,6,200,seed+51)*.4; f=(f-f.min())/(f.max()-f.min()); t=np.quantile(f,1-amt); m=np.clip((f-t)/.09,0,1); g=ramp(noise(1.1,8,220,seed+52),[H(x) for x in cols])+emboss(blur(m,1.5),26)[...,None]; return c*(1-m[...,None]*.88)+g*m[...,None]*.88
def strokes(base,n,L,cols,w=2,ang=(-1.9,-1.2),curve=.3):
    im=Image.fromarray(np.clip(base,0,255).astype(np.uint8)); big=Image.new('RGB',(N*3,N*3)); 
    for i in range(3):
        for j in range(3): big.paste(im,(i*N,j*N))
    d=ImageDraw.Draw(big)
    pts=sorted(((random.random()*N,random.random()*N) for _ in range(n)),key=lambda p:p[1])
    for x,y in pts:
        a=random.uniform(*ang); l=random.uniform(*L); c=random.choice(cols); j=random.uniform(-10,10); c=tuple(int(max(0,min(255,v+j))) for v in c); b=random.uniform(-curve,curve); p=[(x,y),(x+math.cos(a)*l*.5,y+math.sin(a)*l*.5),(x+math.cos(a+b)*l,y+math.sin(a+b)*l)]
        for ox in (0,N,2*N):
            for oy in (0,N,2*N):
                if -60<x+ox-N<N+60 and -60<y+oy-N<N+60: d.line([(u+ox,v+oy) for u,v in p],fill=c,width=w)
    return np.asarray(big.crop((N,N,2*N,2*N))).astype(float)
def grass(name,cols,hi,n=9000):
    b=ramp(noise(2.6,1,30)*.75+noise(1.2,10,200)*.25,[H(c) for c in cols]); s=strokes(b,n,(4,11),[H(c) for c in cols+hi],1,(-2.3,-.8)); s=s*.8+b*.2; s+=(noise(.8,30,256)[...,None]-.5)*60; save(s+(noise(2.4,2,14)[...,None]-.5)*34,name)
def stony(name,n,cols,gap,jit=.8,sx=1,sy=1,seed=1,rough=18,bevel=9,gw=5,moss=0):
    d1,d2,i=voronoi(n,jit,sx,sy,seed); e=d2-d1+ (noise(1.6,4,60,seed)-.5)*7; r=np.random.default_rng(seed); cv=r.random(i.max()+1)[i]; c=ramp(cv*.75+noise(1.8,2,80,seed+3)*.25,[H(x) for x in cols]); h=np.clip(e/bevel,0,1); h=blur(h,1.2); c+=emboss(h,26)[...,None]+(noise(1.0,10,200,seed+5)[...,None]-.5)*rough*2; m=np.clip((e-gw*.4)/gw,0,1)[...,None]; c=c*m+np.array(H(gap))*(1-m); save(mossy(c,moss,seed) if moss else c,name); return e
def soil(name,cols,peb=0,pc='888070',rough=22,sub=1.9,seed=3):
    c=ramp(noise(sub,2,120,seed),[H(x) for x in cols]); h=noise(1.5,6,200,seed+1); c+=emboss(h,rough*6)[...,None]*.6
    if peb:
        d1,d2,i=voronoi(peb,1,1,1,seed); r=np.random.default_rng(seed); R=r.random(i.max()+1)[i]*14-3; m=np.clip((R-d1)/2,0,1); sh=np.clip(1-d1/np.maximum(R,1),0,1); c=c*(1-m[...,None])+(np.array(H(pc))*(.75+.4*blur(sh,1))[...,None]+emboss(blur(m,1.5),40)[...,None])*m[...,None]
    save(c,name)
def cliff(name,cols,crack,seed=11,moss=0):
    Y=np.arange(N)[:,None]/N; w=noise(2.2,1,20,seed,(1,1)); st=(np.sin((Y*5+w*2.2)*2*np.pi)+1)/2; d1,d2,i=voronoi(7,.95,1,1.0,seed); e=d2-d1; r=np.random.default_rng(seed); cv=r.random(i.max()+1)[i]
    c=ramp(.45*cv+.3*st+.25*noise(1.6,3,90,seed+2),[H(x) for x in cols]); h=blur(np.clip(e/22,0,1),2)*.8+noise(1.7,3,120,seed+4)*.8; c+=emboss(h,38)[...,None]; m=np.clip(e/5,0,1)[...,None]*.75+.25; c=c*m+np.array(H(crack))*(1-m); save(mossy(c,moss,seed) if moss else c,name)
def bricks(name,cols,gap,rows=8,per=4,seed=5,rough=16,orn=None,moss=0):
    bh=N//rows; bw=N//per; Y,X=np.mgrid[0:N,0:N]; row=Y//bh; xs=(X+(row%2)*(bw//2))%N; col=xs//bw; u=xs%bw; v=Y%bh; wob=(noise(1.6,3,60,seed)-.5)*6; e=np.minimum(np.minimum(u,bw-u),np.minimum(v,bh-v))+wob; r=np.random.default_rng(seed); cv=r.random((rows,per))[row,col]; c=ramp(cv*.7+noise(1.8,2,80,seed+1)*.3,[H(x) for x in cols]); h=blur(np.clip(e/7,0,1),1); c+=emboss(h,34)[...,None]+(noise(1.1,8,200,seed+2)[...,None]-.5)*rough*2; m=np.clip((e-1.5)/3,0,1)[...,None]; c=c*m+np.array(H(gap))*(1-m)
    save(mossy(c,moss,seed) if moss else c,name)
def tiles(name,cols,gap,n=4,seed=8,orn=None,moss=0):
    s=N//n; Y,X=np.mgrid[0:N,0:N]; u=X%s; v=Y%s; e=np.minimum(np.minimum(u,s-u),np.minimum(v,s-v))+(noise(1.6,3,60,seed)-.5)*4; r=np.random.default_rng(seed); cv=r.random((n,n))[Y//s,X//s]; c=ramp(cv*.5+noise(1.9,2,90,seed+1)*.5,[H(x) for x in cols]); h=blur(np.clip(e/8,0,1),1)
    d=np.hypot(u-s/2,v-s/2); ch=(X//s+Y//s)%2==0
    if orn=='ring': g=np.exp(-((d-s*.3)/3)**2)*ch; c=c*(1-g[...,None]*.5)+np.array(H('e0b860'))*g[...,None]*.5; h=h-g*.2
    if orn=='dia': q=np.abs(np.abs(u-s/2)+np.abs(v-s/2)-s*.36); g=np.exp(-(q/3)**2); h=h-g*.35
    c+=emboss(h,30)[...,None]+(noise(1.0,8,200,seed+2)[...,None]-.5)*26
    cr=noise(1.5,2,40,seed+9); cr=np.exp(-(np.abs(cr-.5)/.006)**2)*(noise(2,1,8,seed+4)>.55); c*=1-.45*cr[...,None]; m=np.clip((e-1)/3,0,1)[...,None]; c=c*m+np.array(H(gap))*(1-m); save(mossy(c,moss,seed) if moss else c,name)
def planks(name,cols,gap,n=6,seed=2,horiz=True):
    Y,X=np.mgrid[0:N,0:N]; s=N//n if N%n==0 else N/n; row=(Y/s).astype(int); v=Y-row*s; g=noise(1.3,2,200,seed,(1,9)); r=np.random.default_rng(seed); cv=r.random(n)[row]; off=(r.random(n)*N).astype(int)[row]; ux=(X+off)%N; e=np.minimum(np.minimum(v,s-v),np.minimum(ux,N-ux)); c=ramp(.45*cv+.55*g,[H(x) for x in cols]); c+=emboss(blur(np.clip(e/6,0,1),1),30)[...,None]; m=np.clip(e/3,0,1)[...,None]; c=c*m+np.array(H(gap))*(1-m); save(c if horiz else c.transpose(1,0,2),name)
def shingles(name,cols,gap):
    rows,per=8,8; s=N//rows; Y,X=np.mgrid[0:N,0:N]; c=np.zeros((N,N,3)); best=np.full((N,N),-1.0); r=np.random.default_rng(4); n=noise(1.6,3,90,5)
    for k in range(-1,rows+1):
        for j in range(per):
            cx=(j+.5+(k%2)*.5)*s%N; dx=np.abs(X-cx); dx=np.minimum(dx,N-dx); y=(Y-k*s); y=np.where(y<-s,y+N,y); ins=(dx<s*.5)&(y>=0)&(y<s*1.35-np.maximum(0,dx-s*.1)**2/(s*.5)); pr=-k%rows+0.0; t=y/(s*1.35); cc=ramp(np.full((N,N),r.random()*.6)+n*.4,[H(x) for x in cols])*(.72+.42*t)[...,None]; edge=(dx>s*.46); cc[edge]*=.6; upd=ins&((rows-k)>best); c[upd]=cc[upd]; best[upd]=rows-k
    save(c,name)
def alpha(name,draw,size=256,ss=3):
    im=Image.new('RGBA',(size*ss,size*ss),(0,0,0,0)); draw(ImageDraw.Draw(im),size*ss); im=im.resize((size,size),Image.LANCZOS); a=np.asarray(im).astype(float); rgb=a[...,:3]; al=a[...,3:]; # bleed colour into transparent area
    m=al/255; f=rgb*m; w=m.copy()
    for s in (2,6,20): 
        g=Image.fromarray(np.uint8(np.clip(f,0,255))).filter(ImageFilter.GaussianBlur(s)); gw=Image.fromarray(np.uint8(m[...,0]*255)).filter(ImageFilter.GaussianBlur(s)); gw=np.asarray(gw)[...,None]/255.; fill=np.asarray(g)/np.maximum(gw,.004); rgb=np.where(w>.02,rgb,fill); w=np.maximum(w,gw)
    Image.fromarray(np.uint8(np.clip(np.concatenate([rgb,al],-1),0,255))).save(f'{OUT}/{name}.webp',quality=88,method=6,exact=True)
def leafcl(cols,shape='leaf',n=150):
    C=[H(c) for c in cols]
    def d(g,S):
        L=[]
        for _ in range(n):
            a=random.random()*6.283; r=math.sqrt(random.random())*.40*S; L.append((S/2+math.cos(a)*r,S/2+math.sin(a)*r,a))
        L.sort(key=lambda p:p[1]*-.0+ p[1]-p[0]*.2,reverse=True)
        for k,(x,y,a) in enumerate(L):
            t=k/n; q=min(len(C)-1,int((t*.7+random.random()*.3)*len(C))); c=C[q]; l=S*random.uniform(.07,.11)*(150/n)**.38; an=a+random.uniform(-.7,.7); w=l*.42 if shape=='leaf' else l*.13; 
            if shape!='leaf': l*=1.7
            p=[(x+math.cos(an)*l,y+math.sin(an)*l)]; 
            for s in (1,-1):
                o=[(x+math.cos(an)*l*f+math.cos(an+1.57*s)*w*m,y+math.sin(an)*l*f+math.sin(an+1.57*s)*w*m) for f,m in ((.5,.9),(.1,1),(-.5,.6))]; p=p+o if s==1 else p+[(x-math.cos(an)*l*.9,y-math.sin(an)*l*.9)]+o[::-1]
            g.polygon(p,fill=c+(255,)); g.line([(x-math.cos(an)*l*.9,y-math.sin(an)*l*.9),(x+math.cos(an)*l*.9,y+math.sin(an)*l*.9)],fill=tuple(int(v*.8) for v in c)+(255,),width=2)
    return d
def blades(cols,n=26,tip=None,wide=.018):
    C=[H(c) for c in cols]
    def d(g,S):
        for k in range(n):
            x=S*(.5+random.uniform(-.34,.34)); lean=(x/S-.5)*.7+random.uniform(-.14,.14); h=S*random.uniform(.45,.95)*(1-abs(x/S-.5)*.8); c=C[min(len(C)-1,int(k/n*len(C)))]; w=S*wide; pts=[];
            for s in (1,-1):
                q=[(x+lean*h*(t**1.6)+s*w*(1-t),S-h*t) for t in (0,.25,.5,.75,1)]; pts+=q if s==1 else q[::-1]
            g.polygon(pts,fill=c+(255,))
            if tip and k%3==0:
                tx,ty=x+lean*h,S-h; R=S*.055; T=H(random.choice(tip)); 
                for a in range(5): g.ellipse([tx+math.cos(a*1.257)*R-R*.75,ty+R+math.sin(a*1.257)*R-R*.75,tx+math.cos(a*1.257)*R+R*.75,ty+R+math.sin(a*1.257)*R+R*.75],fill=T+(255,))
                g.ellipse([tx-R*.5,ty+R*.5,tx+R*.5,ty+R*1.5],fill=(255,226,110,255))
    return d
def fringe(cols):
    C=[H(c) for c in cols]
    def d(g,S):
        for lay,c in enumerate(C):
            for k in range(46):
                x=(k+random.random())/46*S; h=S*random.uniform(.35,.95)*(1-lay*.22); w=S*.03
                for o in (-S,0,S): g.polygon([(x-w+o,0),(x+w+o,0),(x+random.uniform(-.3,.3)*w+o,h)],fill=c+(255,))
            g.rectangle([0,0,S,S*.1],fill=c+(255,))
    return d
os.makedirs(OUT,exist_ok=True)
grass('grass',['4c6428','637b33','7b8f40','97a452'],['a9b25c','55702c','879a48'])
grass('moss',['2c4a30','40603a','567444','6c8650'],['7f9858','34543a','8a9c5c'])
soil('dirt',['7c6848','94805a','aa976e'],20,'a89c80'); soil('sand',['cdbb8c','dccb9e','eadcb6'],9,'efe4c8',12); soil('mud',['4a4234','5d523e','70644c'],16,'7f785f'); soil('ash',['4a4650','5b555e','6e666c'],20,'857c80'); soil('snow',['c4d6ec','dce9f6','f0f7ff','ffffff'],0,rough=10,sub=2.6)
stony('cobble',7,['98947e','b0ab92','c6c0a6'],'5a5a42',bevel=16,rough=26,moss=.27); stony('basalt',7,['403c44','524c54','645c62'],'26222a',bevel=16,seed=6)
cliff('cliff',['756c56','8e8468','a89c7e','bfb496'],'3c382c',moss=.34); cliff('darkcliff',['403e3a','55524a','6a665a','7e7a6a'],'22221e',12,moss=.36); cliff('icecliff',['6484ac','8caad0','b8d0ea','e4f2fc'],'3f5a84',13)
bricks('brick',['858778','9b9c8a','b0b09c'],'4c5042',moss=.22,rough=24); bricks('palbrick',['4f7672','6a908a','86a8a0'],'243f40',4,2,9,moss=.2,rough=24); bricks('forgebrick',['67504a','7c645a','937a6c'],'342a28',8,4,15,rough=24)
tiles('tile',['8e9082','a5a694','bbb9a4'],'555844',4,8,'dia',moss=.16); tiles('marble',['62837c','7f9f94','a0b8a8'],'2c4a48',4,18,'ring',moss=.15); tiles('forgetile',['665a56','7a6c64','8d7f74'],'352c2c',4,28,'dia'); tiles('icetile',['94b6d4','b2cee6','d4e8f6'],'6488ac',4,38,'dia')
# lichen-covered carved stone for pillars, steps and reliefs
c=ramp(noise(1.9,2,90,90),[H('97957c'),H('b3b096'),H('cdc8ae')]); cr=noise(1.6,2,40,92); c+=emboss(noise(1.5,6,200,91),90)[...,None]; c*=1-.5*np.exp(-(np.abs(cr-.5)/.007)**2)[...,None]; save(mossy(c,.3,90,('57703a','7d9150','a3ad70')),'oldstone')
c=ramp(noise(2.2,1,30,50),[H('86c0ea'),H('a8d8f5'),H('d0f0ff')]); v=noise(1.6,2,40,51); c+=np.exp(-(np.abs(v-.5)/.008)**2)[...,None]*60; v=noise(1.8,1,20,52); c+=np.exp(-(np.abs(v-.45)/.006)**2)[...,None]*50; save(c,'ice')
v=noise(1.9,2,40,60); d1,d2,i=voronoi(6,1,seed=61); e=np.clip((d2-d1)/24+(v-.5)*.9,0,1); save(ramp(1-e,[H('5a1a1c'),H('a8301c'),H('f0701e'),H('ffc24a'),H('fff0a0')]),'lava')
planks('wood',['7a5233','936741','ab7d52'],'3c2618'); planks('bark',['4f3a2c','66503c','7f674c'],'2c1e18',7,3,False); shingles('roof',['a8482e','c05a38','d67a4a'],'5a2018'); shingles('roofblue',['2f5f86','3f78a0','5b94b8'],'1a3048')
c=ramp(noise(2,2,60,70),[H('dccfb0'),H('eadfc4'),H('f6eed8')]); save(c+emboss(noise(1.5,8,200,71),60)[...,None]*.5,'plaster')
a=noise(1.5,2,120,80,(1,3.2)); b=noise(1.3,4,160,81,(1,4)); c=ramp(a*.6+b*.4,[H('10344a'),H('2c6484'),H('7fb4c8'),H('f0fbff')]); save(c,'water')
alpha('leaves',leafcl(['24421f','35602a','4a7a34','668f40','8fac56'],n=330)); alpha('leavespink',leafcl(['b05a86','d0789f','eb9dbb','ffc6d8'],n=300)); alpha('leavesdark',leafcl(['18382c','264e38','386644','507c50','7c9c60'],n=330)); alpha('leavesdead',leafcl(['5a3030','7f4434','a8603a','cf8244'])); alpha('pine',leafcl(['1f4a48','2c6058','3f7a68','5f9880'],'needle',210)); alpha('pinesnow',leafcl(['2c5a68','5a8a9a','b8d8ea','eefaff','ffffff'],'needle',230))
alpha('tuft',blades(['40602a','587834','76923f','9fae58'])); alpha('tuftdark',blades(['28482e','3c6038','587a46','8a9f5c'])); alpha('reeds',blades(['6a7a3a','8a9a4a','b0b060','d0c878'],20,None,.012)); alpha('flowers',blades(['40602a','5d7d38','7f9a4a'],22,['e8dff0','f6f0e4','e8c860','a898d8'])); alpha('fern',blades(['2a5234','42703e','6a9048'],16,None,.04)); alpha('dead',blades(['5a4a44','7a6458','a08470'],14,None,.01)); alpha('frosttuft',blades(['6a9ac0','9ac4e0','d4ecfa'],18,None,.014))
alpha('fringe',fringe(['33501f','4f6c2c','7b8f40']),256); alpha('fringemoss',fringe(['22402a','365638','567444']),256); alpha('fringesnow',fringe(['a8c8e8','dce9f6','ffffff']),128)
