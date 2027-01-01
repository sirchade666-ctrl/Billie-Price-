"""Paints the sky panoramas and the carved Founders' disc. python3 tools/vista.py"""
import numpy as np, os, math
from PIL import Image, ImageDraw, ImageFilter
OUT=os.path.join(os.path.dirname(__file__),'../web/assets/tex'); W,HH=2048,600; rng=np.random.default_rng(21)
H=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float)
def fbm(w,h,beta,lo,hi,ax=1,ay=1,seed=0):
    r=np.random.default_rng(seed); f=np.fft.rfft2(r.standard_normal((h,w))); ky=np.fft.fftfreq(h)[:,None]*h*ay; kx=np.fft.rfftfreq(w)[None]*w*ax; k=np.hypot(kx,ky); m=np.zeros_like(k); ok=(k>=lo)&(k<=hi); m[ok]=k[ok]**(-beta/2); o=np.fft.irfft2(f*m,(h,w)); o-=o.min(); return o/o.max()
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def grad(stops,y):
    c=np.zeros(y.shape+(3,)); P=[p for p,_ in stops]
    for i in range(3): c[...,i]=np.interp(y,P,[H(q)[i] for _,q in stops])
    return c
Y,X=np.mgrid[0:HH,0:W].astype(float); up=1-Y/HH  # 0 at horizon, 1 at the top
def clouds(img,lit,mid,dark,n,seed,haze):
    r=np.random.default_rng(seed); wx=(fbm(W,HH,2,4,80,seed=seed+1)-.5)*46+(fbm(W,HH,1.4,20,300,seed=seed+4)-.5)*26; wy=(fbm(W,HH,2,4,80,seed=seed+2)-.5)*34+(fbm(W,HH,1.4,20,300,seed=seed+5)-.5)*20; det=fbm(W,HH,1.5,10,300,seed=seed+3)-.5
    L=sorted([(r.random()**1.25,r.random()) for _ in range(n)])
    for e,x in L:
        cy=HH*(1-.07-e*.92); cx=x*W; S=24+e*150; D=np.zeros((HH,W)); N=D.copy(); pad=int(S*3.2+40); x0,x1=max(0,int(cx-pad)),min(W,int(cx+pad)); y0,y1=max(0,int(cy-S*1.5-40)),min(HH,int(cy+S*.9+40))
        if x1-x0<4 or y1-y0<4: continue
        sx=X[y0:y1,x0:x1]+wx[y0:y1,x0:x1]*(.3+e); sy=Y[y0:y1,x0:x1]+wy[y0:y1,x0:x1]*(.3+e); A=np.zeros_like(sx); T=np.zeros_like(sx); m=int(26+e*40)
        for k in range(m):
            u=r.normal()*.55; u=max(-1.25,min(1.25,u)); env=max(.12,1-abs(u)**1.5*.75); R=S*(.16+.34*r.random())*env; bx=cx+u*S*2; by=cy-r.random()*S*.8*env+R*.15; d=np.hypot(sx-bx,(sy-by)*1.12)/R; a=np.clip((1-d)*3.2,0,1); sh=np.clip(.5+(-(sx-bx)*.45-(sy-by)*.9)/R*.55,0,1); T=T*(1-a)+sh*a; A=np.maximum(A,a)
        base=np.clip((sy-(cy-S*.55))/(S*.75),0,1); A=A*np.clip((cy+S*.16-sy)/(S*.2)+.5,0,1); T=np.clip(T*.75+.32-base*.5+det[y0:y1,x0:x1]*.5,0,1); c=np.where(T[...,None]>.5,mix(H(mid)*np.ones(T.shape+(3,)),H(lit)*np.ones(T.shape+(3,)),np.clip(T*2-1,0,1)),mix(H(dark)*np.ones(T.shape+(3,)),H(mid)*np.ones(T.shape+(3,)),np.clip(T*2,0,1))); c=mix(c,np.broadcast_to(H(haze),c.shape),np.full(T.shape,max(0,.55-e*1.3))); img[y0:y1,x0:x1]=mix(img[y0:y1,x0:x1],c,A*.96)
    return img
def ridge(img,base,amp,rough,cols,seed,peaks=(),haze=None,hz=.0,texture=1):
    prof=fbm(W,4,rough,2,500,seed=seed)[0]; h=base+amp*(prof-.25); sm=lambda a,k:np.convolve(np.pad(a,k,mode='wrap'),np.hanning(2*k+1)/np.hanning(2*k+1).sum(),'valid')
    for px,ph,pw,sp in peaks: h=np.maximum(h,ph*np.clip(1-np.abs(np.arange(W)/W-px)/pw,0,1)**sp*(1+.3*(fbm(W,4,2.4,8,400,seed=seed+9)[0]-.5)*2)+base*.5)
    h=sm(h,2)
    top=HH-h; d=(Y-top[None]); m=np.clip(d/1.5+.5,0,1)*(h[None]>0); n=fbm(W,HH,2.9,6,140,1,1,seed+2); rg=1-np.abs(n*2-1)*2.2; g=np.gradient(rg,axis=1)*17+np.gradient(rg,axis=0)*6; sl=sm(np.gradient(h),14)[None]*.55; t=np.clip(.5+(g+sl)*texture+(fbm(W,HH,1.3,20,400,seed=seed+3)-.5)*.3,0,1); c=mix(np.broadcast_to(H(cols[0]),(HH,W,3)),np.broadcast_to(H(cols[1]),(HH,W,3)),t)
    if haze: c=mix(c,np.broadcast_to(H(haze),(HH,W,3)),np.clip(hz+.5*(1-np.clip((HH-Y)/np.maximum(h[None],1),0,1)),0,1))
    return mix(img,c,m),h
def spires(img,cx,w,cols,haze,hz,seed):
    """Caldrith on the horizon: leaning towers around a colossal broken bell arch."""
    S=3; im=Image.new('L',(W,HH),0); d=ImageDraw.Draw(im); r=np.random.default_rng(seed); g=HH; c=cx*W; u=w
    d.polygon([(c-u*1.7,g),(c-u*1.25,g-u*.16),(c-u*.7,g-u*.26),(c,g-u*.33),(c+u*.8,g-u*.22),(c+u*1.3,g-u*.12),(c+u*1.8,g)],fill=255)
    bell=[(0,1.18),(.2,1.15),(.36,1.03),(.43,.8),(.47,.55),(.56,.36),(.7,.26)]; pts=[(c-x*u,g-y*u) for x,y in bell[::-1]]+[(c+x*u,g-y*u) for x,y in bell[1:]]; d.polygon(pts,fill=255)
    d.polygon([(c+u*.06,g-u*1.25),(c+u*.16,g-u*.95),(c+u*.08,g-u*.8),(c+u*.2,g-u*.62),(c+u*.3,g-u*.85),(c+u*.34,g-u*1.25)],fill=0); d.ellipse([c-u*.16,g-u*.68,c+u*.12,g-u*.32],fill=0)
    for k in range(17):
        x=c+(r.random()-.5)*u*2.5; hh=u*(.24+.55*r.random()*(1-abs(x-c)/(u*1.7))); ww=u*(.025+.035*r.random()); ln=(r.random()-.5)*u*.06; d.polygon([(x-ww,g),(x-ww*.7+ln,g-hh),(x+ln,g-hh-ww*3.4),(x+ww*.7+ln,g-hh),(x+ww,g)],fill=255)
    m=np.asarray(im.filter(ImageFilter.GaussianBlur(.8)))/255.; n=fbm(W,HH,2.9,10,160,1,.5,seed+1); rg=1-np.abs(n*2-1)*2.2; t=np.clip(.5+(np.roll(m,5,1)-np.roll(m,-5,1))*-.45+np.gradient(rg,axis=1)*5+.1*np.sin((X-c)/u*46)*np.clip((HH-Y)/u,0,1),0,1); col=mix(np.broadcast_to(H(cols[0]),(HH,W,3)),np.broadcast_to(H(cols[1]),(HH,W,3)),t); col=mix(col,np.broadcast_to(H(haze),col.shape),np.clip(hz+.55*np.exp(-(HH-Y)/(u*.22)),0,1)); return mix(img,col,m)
def cirrus(img,c,amt,seed):
    f=fbm(W,HH,2.3,6,300,5,1,seed); return mix(img,np.broadcast_to(H(c),img.shape),np.clip((f-.52)*3,0,1)*amt*np.clip(up*3,0,1))
def out(img,n):
    a=np.clip(img,0,255).astype(np.uint8); Image.fromarray(a).save(f'{OUT}/{n}.webp',quality=88,method=6)
s=grad([(0,'d6e6ea'),(.16,'a9cfe4'),(.45,'5d9fd2'),(1,'2f6fb4')],up); s=cirrus(s,'f4fafc',.5,31); s=clouds(s,'ffffff','dfe7ef','93a9c0',46,32,'d8e6ea'); s,_=ridge(s,26,58,2.3,('86a3b0','a9c0c6'),33,haze='c9dce2',hz=.35); s=spires(s,.43,190,('5f7f92','a5bcc4'),'c4d8df',.18,34); s,_=ridge(s,-26,74,2.2,('5b7a70','94a98c'),36,((.8,54,.1,.8),(.1,40,.09,.8)),haze='bcd2d4',hz=.15); out(s,'sky_sea')
s=grad([(0,'e8eef6'),(.2,'c0d6ee'),(.5,'7fa9da'),(1,'426fb2')],up); s=cirrus(s,'ffffff',.55,41); s=clouds(s,'ffffff','e6edf6','a9bad2',34,42,'e6eef6'); s,_=ridge(s,70,130,2.1,('8fa8cc','dfeaf6'),43,((.3,210,.14,1.1),(.62,260,.17,1.15),(.85,170,.12,1)),haze='dbe7f4',hz=.3,texture=1.6); s,_=ridge(s,20,110,2.0,('6b86b0','f4f9ff'),45,((.12,150,.12,1.1),(.48,120,.12,1)),haze='dbe7f4',hz=.05,texture=1.8); out(s,'sky_snow')
s=grad([(0,'f6c98a'),(.14,'e8935c'),(.42,'8f4a52'),(1,'35233e')],up); s=cirrus(s,'ffc890',.5,51); s=clouds(s,'ffd9a0','c47a62','5c3848',38,52,'e8a06c'); s,_=ridge(s,46,90,2.1,('6a3c44','9a5a50'),53,((.56,250,.2,1.35),),haze='d8845a',hz=.25,texture=1.3); s,_=ridge(s,0,80,2.0,('3a2530','6a3e3a'),55,((.2,110,.12,1),(.9,130,.13,1)),haze='c06a4c',hz=.05); gx=np.exp(-((X/W-.56)/.022)**2)*np.exp(-((Y-(HH-262))/34)**2); s+=gx[...,None]*np.array([190,90,20]); out(s,'sky_ash')
# ---- the Founders' disc: rings of tide, bell and wave carving
N=1024; y,x=np.mgrid[0:N,0:N]; X2=(x-N/2)/(N/2); Y2=(y-N/2)/(N/2); R=np.hypot(X2,Y2); A=np.arctan2(Y2,X2); h=np.zeros((N,N))
def line(r,w,d=1): return -d*np.exp(-((R-r)/w)**2)
for r,w in ((.965,.007),(.80,.007),(.775,.005),(.585,.006),(.56,.005),(.33,.006),(.18,.006)): h+=line(r,w)
blk=(R>.80)&(R<.965); q=np.abs(((A/(2*np.pi)*28)%1)-.5); h-=blk*np.exp(-((.5-q)/.03)**2); k=(np.floor(A/(2*np.pi)*28).astype(int)); u=((A/(2*np.pi)*28)%1)-.5; v=(R-.8825)/.055; glyph=np.where(k%4==0,np.abs(np.hypot(u*3.2,v)-.55),np.where(k%4==1,np.abs(np.abs(u*3.2)+np.abs(v)-.6),np.where(k%4==2,np.abs(v-.35*np.sin(u*14)),np.minimum(np.abs(u*3.4),np.abs(v+.2)+np.abs(u))))); h-=blk*.8*np.exp(-(glyph/.11)**2)
wv=(R>.59)&(R<.77); h-=wv*.75*np.exp(-(((R-.68)-.045*np.sin(A*12))/.009)**2); h-=wv*.6*np.exp(-(((R-.72)-.03*np.sin(A*12+1.2))/.006)**2); h-=wv*.6*np.exp(-(((R-.635)-.03*np.sin(A*12-1.2))/.006)**2)
mid=(R>.34)&(R<.555); a8=((A/(2*np.pi)*8)%1-.5)*2; bw=.28+.34*np.clip((R-.38)/.14,0,1)**2; h-=mid*.9*np.exp(-((np.abs(a8)-bw)/.045)**2)*(R>.38)*(R<.53); h-=mid*.9*np.exp(-((R-.53)/.006)**2)*(np.abs(a8)<.64); h-=mid*np.exp(-((R-.38)/.006)**2)*(np.abs(a8)<.3)
cen=R<.33; sp=(R/.33*3.2+A/(2*np.pi)*3)%1; h-=cen*(R>.185)*.8*np.exp(-((sp-.5)/.1)**2)
def bl(a,s):
    f=np.fft.fftfreq(N); g=np.exp(-2*(np.pi*s)**2*(f[:,None]**2+f[None]**2)); return np.real(np.fft.ifft2(np.fft.fft2(a)*g))
n1=fbm(N,N,1.9,2,120,seed=61); n2=fbm(N,N,1.1,20,400,seed=62); hh=bl(h,1.1)+n1*.8+n2*.25; e=(np.roll(hh,2,0)-np.roll(hh,-2,0)+np.roll(hh,2,1)-np.roll(hh,-2,1))*-58
c=mix(np.broadcast_to(H('8f8d74'),(N,N,3)),np.broadcast_to(H('c6c1a6'),(N,N,3)),np.clip(n1*1.3-.15,0,1)); c=c*(1+.0*R[...,None])+e[...,None]; c*=(1-.45*np.clip(-bl(h,2.2),0,1))[...,None]; ring=((R>.585)&(R<.80))*.16+((R<.33))*.1; c*=(1-ring)[...,None]; c=mix(c,np.broadcast_to(H('4f9a92'),c.shape),((R<.17)*.5)*(.6+.4*n2))
f=fbm(N,N,2.1,2,80,seed=63)*.65+n2*.35; t=np.quantile(f,.74); m=np.clip((f-t)/.07,0,1); c=mix(c,mix(np.broadcast_to(H('4f6a34'),c.shape),np.broadcast_to(H('94a35c'),c.shape),n2),m*.8); al=np.clip((1-R)*N/2/2,0,1)*255; Image.fromarray(np.uint8(np.clip(np.dstack([c,al]),0,255))).save(f'{OUT}/disc.webp',quality=88,method=6)
