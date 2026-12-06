import numpy as np, sys
from scipy import ndimage as ndi
from PIL import Image

def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fbm(h,w,base,oct=6,pers=.5,seed=0,ay=1.0,ax=1.0):
    r=np.random.default_rng(seed); out=np.zeros((h,w),np.float32); amp=1.0; tot=0
    for o in range(oct):
        fh=max(2,int(round(base*ay*2**o))); fw=max(2,int(round(base*ax*2**o)))
        n=r.standard_normal((fh,fw)).astype(np.float32)
        z=np.asarray(Image.fromarray(n,mode="F").resize((w,h),Image.BICUBIC))
        out+=z*amp; tot+=amp; amp*=pers
    out/=tot; return out/ (out.std()*3.0+1e-6)
def warp(f,wx,wy,amt):
    h,w=f.shape; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    return ndi.map_coordinates(f,[yy+wy*amt,xx+wx*amt],order=1,mode="reflect")
def ridge1d(w,base,oct,seed,sharp=1.0):
    r=np.random.default_rng(seed); out=np.zeros(w,np.float32); amp=1.0; tot=0
    for o in range(oct):
        n=r.standard_normal(int(base*2**o)+3).astype(np.float32)
        z=np.interp(np.linspace(0,len(n)-3,w),np.arange(len(n)),n)
        out+=np.clip(1-np.abs(z),0,1)**sharp*amp; tot+=amp; amp*=.5
    return out/tot

def scene(W,H,P,theme,seed=3):
    dark=theme=="dark"
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32); X=xx/W; Y=yy/H
    hz=P["horizon"]
    if dark: sky=0.018+0.075*smooth(0,1,Y/hz)**1.6
    else:    sky=0.80+0.13*smooth(0,1,Y/hz)**1.2
    img=sky.copy()
    cx,cy,R=P["moon"][0]*W,P["moon"][1]*H,P["moon"][2]*min(W,H*1.0 if P.get("portrait") else W)
    dx=(xx-cx)/R; dy=(yy-cy)/R; d=np.sqrt(dx*dx+dy*dy)
    nz=np.sqrt(np.clip(1-d*d,0,1)); L=np.array([.62,-.42,.66]); L/=np.linalg.norm(L)
    lam=np.clip(dx*L[0]+dy*L[1]+nz*L[2],0,1)
    rr=np.random.default_rng(seed+1); alb=0.66+0.16*fbm(H,W,2.4,6,.55,seed+5)
    alb-=0.30*smooth(.15,.85,fbm(H,W,1.3,4,.5,seed+9))
    box=(np.abs(xx-cx)<R*1.05)&(np.abs(yy-cy)<R*1.05)
    cr=np.zeros_like(img)
    for i in range(320):
        a_=rr.uniform(0,2*np.pi); rad=np.sqrt(rr.uniform(0,.92)); px,py=cx+np.cos(a_)*rad*R,cy+np.sin(a_)*rad*R
        r0=R*rr.uniform(.008,.05)*(1.0 if i>60 else 2.4)
        x0,x1,y0,y1=int(px-r0*2.4),int(px+r0*2.4),int(py-r0*2.4),int(py+r0*2.4)
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
        if x1<=x0 or y1<=y0: continue
        sx=xx[y0:y1,x0:x1]-px; sy=yy[y0:y1,x0:x1]-py; dd=np.sqrt(sx*sx+sy*sy)/r0
        side=(sx*L[0]+sy*L[1])/(r0*dd+1e-3)
        rim=np.exp(-((dd-1)/.30)**2)*(0.4+0.6*np.clip(-side,0,1))
        floor=np.exp(-dd**2*1.4)*(0.5+0.4*np.clip(side,0,1))
        cr[y0:y1,x0:x1]+=0.075*rim-0.095*floor
    alb=alb+cr*np.where(box,1,0)
    limb=0.55+0.45*nz**0.6
    mlum=alb*(0.06+1.05*lam**0.9)*limb
    medge=smooth(1.0,.985,d)
    if dark: moon=np.clip(mlum*.92,0,1)
    else: moon=np.clip(0.97-0.55*(1-mlum),0,1)
    halo=np.exp(-np.maximum(d-1,0)*2.2)*(0.085 if dark else 0.10)*smooth(0,1,1-d*0.15)
    img=img+halo*(1 if dark else .6)
    img=img*(1-medge)+moon*medge
    g=fbm(H,W,P["cloud_base"],8,.52,seed+11,ay=1.0,ax=1.0)
    wx=fbm(H,W,2.5,4,.5,seed+12); wy=fbm(H,W,2.5,4,.5,seed+13)
    g=warp(g,wx,wy,P["warp"]*W)
    band=np.zeros_like(img)
    for (bx,by,sx_,sy_,k) in P["cloud_blobs"]:
        band+=k*np.exp(-(((X-bx)/sx_)**2+((Y-by)/sy_)**2))
    band=np.clip(band,0,1.4)
    dens=smooth(P["thr"],P["thr"]+.42,g*.5+.5+band*P["bandgain"]+(band-.5)*.40)
    dens=dens*smooth(0.0,.08,Y)*(1-smooth(hz-.02,hz+.01,Y))
    ldx,ldy=(cx-xx)*0,(cy-yy)*0
    lit=np.zeros_like(dens)
    for s in (5,12,26):
        sh=np.roll(np.roll(dens,s,axis=1),s,axis=0)
        sh2=np.roll(np.roll(dens,-s,axis=1),-s//2,axis=0)
        lit+=np.clip(.5+(dens-sh)*3.2,0,1)*.6+np.clip(.5+(sh2-dens)*-1.4,0,1)*.4
    lit/=3
    detail=fbm(H,W,40,4,.55,seed+14)*.5+.5
    near=np.exp(-np.sqrt(((xx-cx)/W)**2+((yy-cy)/H)**2)/.42)
    if dark: clum=(0.03+0.82*(lit**1.15)*(0.35+0.65*detail)*(0.34+1.0*near)*(dens**.5)).clip(0,.92)
    else:    clum=(0.98-0.40*(1-lit**.9)*(0.55+0.45*detail)-0.05*(1-near)).clip(.45,1)
    a=np.clip(dens**.85*1.05,0,1)
    img=img*(1-a)+clum*a
    xs=np.arange(W)
    def hill_field(rseed,scale):
        e=np.clip(1-np.abs(fbm(H,W,scale,6,.55,rseed)),0,1)**1.6
        e=e+0.5*np.clip(1-np.abs(fbm(H,W,scale*3.1,4,.5,rseed+1)),0,1)**2
        e=ndi.gaussian_filter(e,.9); gy,gx=np.gradient(e)
        return e,gx,gy
    def land(img,base,amp,rseed,rbase,lumtop,lumbot,haze,shade=.10,sharp=1.1,tex=.05,xc=None,xw=None):
        if not dark and xc is not None: lumtop,lumbot=.30+lumtop*2.0,.22+lumbot*2.0
        rg=ridge1d(W,rbase,6 if xc is None else 5,rseed,sharp)
        rg=(rg-rg.min())/(rg.max()-rg.min())
        bump=np.ones(W,np.float32) if xc is None else np.exp(-(np.abs(xs/W-xc)/xw)**2.2).astype(np.float32)
        prof=(base-amp*rg*bump+(1-bump)*.5)*H
        below=np.clip((yy-prof[None,:])/(H*.16),0,1)
        e,gx,gy=hill_field(rseed+7,18)
        lx,ly=-.55,-.83
        dl=gx*lx+gy*ly
        hl=np.clip(.5-dl*9.0,0,1)
        slope=np.gradient(ndi.gaussian_filter1d(prof,1.5)); rim=np.clip(.5-slope*1.1,0,1)[None,:]
        face=np.clip(hl*.75+rim*.25*(1-below),0,1)
        if dark: lum=(lumtop+(lumbot-lumtop)*below**.7)*(0.55+0.95*face)*(0.80+0.40*e)+0.0
        else:    lum=(lumtop+(lumbot-lumtop)*below**.7)*(0.70+0.55*face)*(0.88+0.24*e)
        m=smooth(0,1.8,(yy-prof[None,:]))
        hz_=np.exp(-(yy-prof[None,:])/(H*.06))*haze*(yy>=prof[None,:])
        out=img*(1-m)+np.clip(lum,0,1)*m
        if dark: out=out+hz_*.06*m
        else: out=out*(1-hz_*.30*m)+hz_*.30*m*.98
        return out
    for L_ in P["land"]:
        img=land(img,*L_[:4],**L_[4])
    wmask=smooth(hz-.004,hz+.004,Y)
    src=np.clip(hz*H-(yy-hz*H)*1.30,0,H-1).astype(np.int32)
    ripple=fbm(H,W,3,5,.55,seed+21,ay=26,ax=1.0)
    ripple_f=ndi.gaussian_filter(ripple,(0,0))
    dxo=(ripple*(6+80*np.clip((Y-hz)/(1-hz),0,1)**1.2)).astype(np.float32)
    sxm=np.clip((xx+dxo).astype(np.int32),0,W-1)
    refl=img[src,sxm]
    refl=ndi.gaussian_filter(refl,(2.2,0.6))
    depth=((Y-hz)/(1-hz)).clip(0,1)
    if dark: wat=0.010+0.035*(1-depth)**1.4+refl*(0.78-.34*depth)
    else:    wat=0.70+0.07*(1-depth)+(refl-.86)*.55
    gx=cx; width=(0.015+0.055*depth)*W
    col=np.exp(-((xx-gx)/width)**2)
    brk=np.clip(ripple*1.6+.55,0,1)**1.6
    gl=(col*brk*(0.80 if dark else 0.34)+0.25*np.exp(-((xx-gx)/(width*3.2))**2)*(0.30 if dark else .1))*(1-depth*.50)*smooth(hz,hz+.01,Y)
    wat=wat+gl if dark else wat-gl*.9
    wat=wat+0.028*np.clip(fbm(H,W,4,5,.6,seed+22,ay=70,ax=1.0)*.8+.25,0,1)*(1-depth*.4)
    img=img*(1-wmask)+wat*wmask
    for (rb,ra,rs,lt,lb,xc,xw) in P["rocks"]:
        img=land(img,rb,ra,rs,P["rock_base"],lt,lb,0.0,shade=.12,sharp=1.0,tex=.09,xc=xc,xw=xw)
    vig=1-0.50*smooth(.35,1.25,np.sqrt(((X-.5)*1.15)**2+((Y-.5)*1.0)**2))
    if dark: img=img*vig
    else: img=1-(1-img)*(0.6+0.4*vig)
    rg=np.random.default_rng(seed+99); img=img+rg.normal(0,.010 if dark else .006,img.shape)
    img=np.clip(img,0,1)
    if dark: img=img**1.04
    return (img*255).astype(np.uint8)

LAND=dict(horizon=.665,moon=(.40,.275,.108),cloud_base=3.2,warp=.06,thr=.42,bandgain=.62,
  cloud_blobs=[(.66,.47,.26,.13,1.0),(.40,.60,.42,.07,.9),(.15,.52,.24,.10,.8),(.85,.40,.20,.14,.85),(.52,.40,.12,.07,.7),(.95,.62,.2,.07,.6)],
  rock_base=2.6,
  land=[(.585,.150,5,3.3,dict(lumtop=.15,lumbot=.070,haze=1.0,sharp=1.7)),
        (.640,.140,8,2.6,dict(lumtop=.095,lumbot=.035,haze=.5,sharp=1.5))],
  rocks=[(.99,.42,11,.040,.010,.06,.30),(1.0,.22,17,.040,.010,.98,.24),(.94,.08,23,.045,.012,.58,.09)])
PORT=dict(horizon=.70,moon=(.55,.22,.20),portrait=True,cloud_base=3.6,warp=.07,thr=.50,bandgain=.55,
  cloud_blobs=[(.52,.46,.42,.06,.9),(.14,.38,.22,.07,.8),(.90,.42,.22,.08,.8),(.5,.59,.5,.045,.8),(.3,.30,.3,.04,.5)],
  rock_base=2.2,
  land=[(.640,.110,5,2.6,dict(lumtop=.15,lumbot=.070,haze=1.0,sharp=1.7)),
        (.690,.100,8,2.4,dict(lumtop=.095,lumbot=.035,haze=.5,sharp=1.5))],
  rocks=[(.97,.20,11,.050,.012,.10,.38),(1.0,.14,17,.040,.010,.95,.30)])
if __name__=="__main__":
    out=sys.argv[1] if len(sys.argv)>1 else "assets"; which=sys.argv[2:]
    for t in ("dark","light"):
        for nm,(W,H,P) in {"":(1920,1080,LAND),"-portrait":(1080,1920,PORT)}.items():
            if which and (t+nm) not in which: continue
            a=scene(W,H,P,t); Image.fromarray(a,"L").save("%s/wall-%s%s.webp"%(out,t,nm),quality=72,method=6)
            print(t+nm)
