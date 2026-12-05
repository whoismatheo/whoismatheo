"""Real-browser check for whoismatheo Return V3 (needs: pip install playwright && playwright install chromium).
All network is MOCKED (/api/*, Lanyard WebSocket, images, skinview3d CDN) so no real account or service is touched.
Run: python3 tests/e2e/v3_check.py [outdir]   (set CHROME_PATH to use a specific chromium binary)
Reports: JS errors, horizontal overflow, theme resolution, desktop windows / mobile panels behaviour; writes screenshots."""
import json, sys, os, threading, http.server, socketserver, functools, time
from playwright.sync_api import sync_playwright
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),"..",".."))
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(HERE,"out")
os.makedirs(OUT,exist_ok=True)
CHROME=os.environ.get("CHROME_PATH")
ID="1356268956398387423"
BANNER=open(os.path.join(HERE,"fixtures","banner.png"),"rb").read(); SQ=open(os.path.join(HERE,"fixtures","square.png"),"rb").read()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def serve():
    h=functools.partial(Q,directory=ROOT); s=socketserver.ThreadingTCPServer(("127.0.0.1",0),h); s.allow_reuse_address=True
    threading.Thread(target=s.serve_forever,daemon=True).start(); return s
TITLES=[("Blinding Lights","The Weeknd"),("Очень длинное название песни которое не помещается","Исполнитель Один, Исполнитель Два"),("Une chanson avec un titre vraiment très très long","Artiste Numéro Un"),("Song 4","A"),("Song 5","B"),("Song 6","C"),("Song 7","D"),("Song 8","E"),("Song 9","F"),("Song 10","G")]
def items():
    return [{"id":"%022d"%i,"title":t,"artists":a,"album":"Álbum %d con un nombre bastante largo"%i,"cover":"https://i.scdn.co/image/%d"%i,"url":"https://open.spotify.com/track/%022d"%i,"playedAt":"2026-10-29T0%d:10:00Z"%(9-i),"durationMs":180000+i*7000} for i,(t,a) in enumerate(TITLES)]
def mc():
    import base64
    png="data:image/png;base64,"+base64.b64encode(SQ).decode()
    return {"name":"sxhq","uuid":"11111111-2222-3333-4444-555555555555","edition":"java","skin":{"data":png,"model":"classic"},"capes":[{"label":"equipped","active":True,"data":png},{"label":"pan","active":False,"data":png},{"label":"common","active":False,"data":png}],"server":{"name":"Miami Practice","address":"miamiprac.com","icon":"","source":"favorite"}}
def presence(now,song="Una canción con un título bastante largo"):
    return {"listening_to_spotify":True,"spotify":{"track_id":"0VjIjW4GlUZAMYd2vXMi3b","song":song,"artist":"Artista Uno; Artista Dos","album":"Álbum de prueba","album_art_url":"https://i.scdn.co/image/a","timestamps":{"start":now-60000,"end":now+140000}}}
def push(pg,spotify,song="Una canción con un título bastante largo"):
    now=int(time.time()*1000); d={"discord_user":{"id":ID,"username":"matheo","global_name":"Matheo","avatar":"x"},"discord_status":"online","activities":[{"type":4,"name":"Custom Status","state":"estado personalizado","emoji":{"name":"📚"}}],"kv":{}}
    if spotify: d.update(presence(now,song))
    pg.socks[-1].send(json.dumps({"op":0,"t":"PRESENCE_UPDATE","d":d})); pg.wait_for_timeout(700)
def page(p,srv,w,h,lang="en",theme=None,scheme="dark",entered=True,mobile=None,extra_init="",spotify=True,banner=True):
    b=p.chromium.launch(**({"executable_path":CHROME} if CHROME else {}),args=["--no-sandbox"])
    mobile=(w<700) if mobile is None else mobile
    ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,color_scheme=scheme)
    pg=ctx.new_page(); errs=[]
    pg.on("console",lambda m: errs.append(m.type+": "+m.text) if m.type=="error" and "Failed to load resource" not in m.text else None); pg.on("pageerror",lambda e: errs.append("pageerror: "+str(e)))
    init="localStorage.setItem('lang','%s');"%lang+("sessionStorage.setItem('entered','1');" if entered else "")+("localStorage.setItem('theme','%s');"%theme if theme else "")+extra_init
    pg.add_init_script(init)
    prof={"id":ID,"username":"matheo","displayName":"Matheo","avatar":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"avatarStatic":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"decoration":"","banner":{"url":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"staticUrl":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"animated":False},"accentColor":"","badges":["hypesquadBravery","activeDeveloper","earlySupporter","verifiedDeveloper"],"bio":"hola, esto es una biografía de prueba"}
    def route(r):
        u=r.request.url
        if "/api/profile" in u: r.fulfill(json=prof)
        elif "/api/recent" in u: r.fulfill(json={"items":items(),"live":True})
        elif "/api/minecraft" in u: r.fulfill(json=mc())
        elif "skinview3d" in u: r.fulfill(body=STUB,content_type="application/javascript")
        elif "dedication.mp4" in u: r.fulfill(body=b"x",content_type="video/mp4")
        elif "banners" in u: (r.fulfill(body=BANNER,content_type="image/png") if banner else r.abort())
        elif "cdn.discordapp.com" in u or "scdn.co" in u: r.fulfill(body=SQ,content_type="image/png")
        elif u.startswith("http://127.0.0.1"): r.continue_()
        else: r.abort()
    pg.route("**/*",route)
    socks=[]
    def ws(s):
        socks.append(s); s.send(json.dumps({"op":1,"d":{"heartbeat_interval":3600000}}))
        def onm(m):
            now=int(time.time()*1000)
            d={"discord_user":{"id":ID,"username":"matheo","global_name":"Matheo","avatar":"x"},"discord_status":"online","activities":[{"type":4,"name":"Custom Status","state":"estado personalizado","emoji":{"name":"📚"}}],"kv":{}}
            if spotify: d.update(presence(now))
            s.send(json.dumps({"op":0,"t":"INIT_STATE","d":d}))
        s.on_message(onm)
    pg.route_web_socket("wss://api.lanyard.rest/socket",ws)
    pg.goto("http://127.0.0.1:%d/index.html"%srv.server_address[1]); pg.wait_for_timeout(1800)
    pg.socks=socks
    return b,pg,errs
STUB=b"""window.skinview3d={IdleAnimation:function(){},SkinViewer:function(o){var s=this,c=o.canvas,x=c.getContext('2d'),cape=false;s.canvas=c;s.autoRotate=false;s.renderPaused=false;s.controls={};s.camera={fov:38,position:{x:0,y:0,z:1,set:function(a,b,c){this.x=a;this.y=b;this.z=c}},updateProjectionMatrix:function(){}};s.playerWrapper={rotation:{y:0}};
function draw(){x.clearRect(0,0,c.width,c.height);var H=c.height,h=H*o.zoom*.9,w=h*.42,cx=c.width/2,top=(H-h)/2;x.fillStyle='#888';if(cape){x.fillStyle='#555';x.fillRect(cx-w*.5,top+h*.2,w,h*.5)}x.fillStyle='#bbb';x.fillRect(cx-w*.35,top+h*.22,w*.7,h*.38);x.fillRect(cx-w*.3,top,w*.6,h*.2);x.fillRect(cx-w*.35,top+h*.6,w*.7,h*.4);x.fillStyle='#777';x.font='10px monospace';x.fillText('stub viewer (not real skinview3d)',6,12)}
s.setSize=function(w,h){c.width=w;c.height=h;draw()};s.render=draw;s.dispose=function(){};
s.loadSkin=function(){c.width=o.width;c.height=o.height;draw();return Promise.resolve()};s.loadCape=function(){cape=true;draw();return Promise.resolve()};s.resetCape=function(){cape=false;draw();return Promise.resolve()}}};"""
OVER="""()=>{const W=innerWidth;return {scrollW:document.documentElement.scrollWidth,bodyW:document.body.scrollWidth,W,over:[...document.querySelectorAll('body *')].filter(e=>{if(e.closest('svg,.hist,#bg,[hidden],dialog,#entry,.dd'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;const win=e.closest('.win');if(win&&getComputedStyle(win).display==='none')return false;const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+1||r.left<-1)}).slice(0,6).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right))}}"""
fails=[]
def check(name,ok,info=""):
    print(("  ok   " if ok else "  FAIL ")+name+(" — "+str(info) if (info and not ok) else ""))
    if not ok: fails.append(name)
def box(pg,sel): return pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}",sel)
def wins(pg): return pg.evaluate("[...document.querySelectorAll('.win')].filter(w=>getComputedStyle(w).display!=='none').map(w=>{const r=w.getBoundingClientRect();return [w.id,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})")
def inside(pg,W,H): return all(x>=-0.5 and y>=38 and x+w<=W+0.5 and y+h<=H+0.5 for _,x,y,w,h in wins(pg)) and len(wins(pg))>0
def overlaps(pg):
    s=wins(pg); return any(not (a[1]+a[3]<=c[1] or c[1]+c[3]<=a[1] or a[2]+a[4]<=c[2] or c[2]+c[4]<=a[2]) for i,a in enumerate(s) for c in s[i+1:])
def tap(cdp,x,y):
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]}); cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
def touch_drag(cdp,x0,y0,x1,y1,steps=8):
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x0,"y":y0}]})
    for i in range(1,steps+1): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x0+(x1-x0)*i/steps,"y":y0+(y1-y0)*i/steps}]})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
def raise_win(pg,n):
    pt=pg.evaluate("n=>{const w=document.getElementById(n),b=w.querySelector('.wtitle').getBoundingClientRect(),r=w.querySelector('.wbar').getBoundingClientRect();for(let x=r.right-12;x>r.left+60;x-=8){const e=document.elementFromPoint(x,b.y+b.height/2);if(e&&w.contains(e)&&e.closest('.wbar'))return [x,b.y+b.height/2]}return null}",n)
    assert pt,"title bar of %s fully covered"%n
    pg.mouse.click(pt[0],pt[1])
def raise_touch(pg,cdp,n):
    pt=pg.evaluate("n=>{const w=document.getElementById(n),r=w.getBoundingClientRect(),b=w.querySelector('.wbar').getBoundingClientRect();const pts=[];for(let x=b.right-40;x>b.left+50;x-=6)pts.push([x,b.top+b.height/2]);for(let y=b.bottom+20;y<r.bottom-20;y+=14)for(let x=r.left+24;x<r.right-24;x+=14)pts.push([x,y]);for(const [x,y] of pts){const e=document.elementFromPoint(x,y);if(e&&w.contains(e)&&!e.closest('.wr,.wres'))return [x,y]}return null}",n)
    assert pt,"window %s completely covered"%n
    tap(cdp,pt[0],pt[1]); pg.wait_for_timeout(80)
def state(pg,n): return pg.evaluate("n=>document.getElementById(n).dataset.state",n)
def zi(pg,n): return pg.evaluate("n=>+getComputedStyle(document.getElementById(n)).zIndex",n)
def mcsize(pg): return pg.evaluate("()=>{const c=document.getElementById('mc-canvas'),h=c.parentElement.getBoundingClientRect();return [c.width,c.height,Math.round(h.width*100)/100,Math.round(h.height*100)/100]}")
def desktop(p,srv,w,h):
    b,pg,errs=page(p,srv,w,h)
    tag="%dx%d"%(w,h)
    check(tag+": dark default, desktop mode",pg.evaluate("document.documentElement.dataset.theme")=="dark" and pg.evaluate("document.documentElement.dataset.mode")=="desktop")
    st=pg.evaluate("[...document.querySelectorAll('.win')].map(w=>{const r=w.getBoundingClientRect();return [w.id,getComputedStyle(w).display,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})")
    check(tag+": four windows open at start",len(st)==4 and all(s[1]=="flex" for s in st),st)
    check(tag+": windows inside viewport",all(s[2]>=0 and s[3]>=0 and s[2]+s[4]<=w and s[3]+s[5]<=h for s in st),st)
    check(tag+": windows have different sizes",len({(s[4],s[5]) for s in st})==4,st)
    def inter(a,c): return not (a[2]+a[4]<=c[2] or c[2]+c[4]<=a[2] or a[3]+a[5]<=c[3] or c[3]+c[5]<=a[3])
    check(tag+": composition overlaps (not a grid)",any(inter(st[i],st[j]) for i in range(4) for j in range(i+1,4)),st)
    r=pg.evaluate(OVER); check(tag+": no horizontal overflow",r["scrollW"]<=r["W"] and not r["over"],r)
    pg.screenshot(path=OUT+"/desktop-dark-%s.png"%tag)
    return b,pg,errs
def main():
    srv=serve()
    with sync_playwright() as p:
        b,pg,errs=desktop(p,srv,1440,900)
        # focus / z-index
        z0=zi(pg,"about"); raise_win(pg,"about"); z1=zi(pg,"about")
        check("focus: clicking a window raises it above the others",all(z1>zi(pg,n) for n in ("discord","minecraft","music")) and z1>=z0)
        raise_win(pg,"music"); check("focus: z-index follows the last window clicked",zi(pg,"music")>zi(pg,"about") and pg.evaluate("document.getElementById('music').classList.contains('focus')") and not pg.evaluate("document.getElementById('about').classList.contains('focus')"))
        # drag
        bx=box(pg,"#about .wbar"); x0=box(pg,"#about")["x"]
        pg.mouse.move(bx["x"]+bx["w"]/2,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["w"]/2+120,bx["y"]+90,steps=5); pg.mouse.up()
        check("drag: window moves by its title bar",abs(box(pg,"#about")["x"]-x0-120)<4)
        bx=box(pg,"#about .wbar"); pg.mouse.move(bx["x"]+bx["w"]/2,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["w"]/2-120,bx["y"]-80,steps=5); pg.mouse.up()
        sel=pg.evaluate("(()=>{const w=document.getElementById('about');const t=w.querySelector('p');return t?1:0})()")
        bx=box(pg,"#about .wbar"); pg.mouse.move(bx["x"]+bx["w"]/2,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["w"]/2+60,bx["y"]+60,steps=4)
        check("drag: no text selection while dragging",pg.evaluate("getSelection().toString()")=="" and pg.evaluate("document.documentElement.classList.contains('dragging')"))
        pg.mouse.up(); check("drag: dragging class cleared",not pg.evaluate("document.documentElement.classList.contains('dragging')"))
        bx=box(pg,"#about .wbar"); pg.mouse.move(bx["x"]+bx["w"]/2,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["w"]/2-60,bx["y"]-60,steps=4); pg.mouse.up()
        # edge / corner resize
        raise_win(pg,"minecraft"); e0=box(pg,"#minecraft"); pg.mouse.move(e0["x"]+e0["w"]-2,e0["y"]+e0["h"]/2); pg.mouse.down(); pg.mouse.move(e0["x"]+e0["w"]-62,e0["y"]+e0["h"]/2,steps=4); pg.mouse.up(); e1=box(pg,"#minecraft")
        check("resize: right edge",abs((e0["w"]-e1["w"])-60)<4 and abs(e1["x"]-e0["x"])<2,(e0,e1))
        pg.mouse.move(e1["x"]+2,e1["y"]+e1["h"]/2); pg.mouse.down(); pg.mouse.move(e1["x"]+42,e1["y"]+e1["h"]/2,steps=4); pg.mouse.up(); e2=box(pg,"#minecraft")
        check("resize: left edge moves x and shrinks w",abs((e1["w"]-e2["w"])-40)<4 and abs((e2["x"]-e1["x"])-40)<4,(e1,e2))
        pg.mouse.move(e2["x"]+e2["w"]/2,e2["y"]+2); pg.mouse.down(); pg.mouse.move(e2["x"]+e2["w"]/2,e2["y"]+32,steps=4); pg.mouse.up(); e3=box(pg,"#minecraft")
        check("resize: top edge",abs((e2["h"]-e3["h"])-30)<4 and abs((e3["y"]-e2["y"])-30)<4,(e2,e3))
        pg.mouse.move(e3["x"]+7,e3["y"]+e3["h"]-7); pg.mouse.down(); pg.mouse.move(e3["x"]-23,e3["y"]+e3["h"]-7+20,steps=4); pg.mouse.up(); e4=box(pg,"#minecraft")
        check("resize: bottom-left corner",e4["w"]>e3["w"]+20 and e4["h"]>e3["h"]+8,(e3,e4))
        # windows never leave the work area permanently
        raise_win(pg,"about"); bx=box(pg,"#about .wbar"); pg.mouse.move(bx["x"]+bx["w"]/2,bx["y"]+10); pg.mouse.down(); pg.mouse.move(-400,-400,steps=6); pg.mouse.up(); ab=box(pg,"#about")
        check("bounds: title bar stays reachable (top/left)",ab["y"]>=38 and ab["x"]+ab["w"]>=100,ab)
        pg.mouse.move(ab["x"]+ab["w"]-30,ab["y"]+10); pg.mouse.down(); pg.mouse.move(2000,2000,steps=6); pg.mouse.up(); ab=box(pg,"#about")
        check("bounds: title bar stays reachable (bottom/right)",ab["y"]<=900-40 and ab["x"]<=1440-100,ab)
        pg.reload(); pg.wait_for_timeout(1500); ab=box(pg,"#about"); check("bounds: stored layout still reachable after reload",ab["y"]<=860 and ab["x"]<=1340 and ab["x"]+ab["w"]>=100,ab)
        # resize
        raise_win(pg,"music"); r0=box(pg,"#music"); rb=box(pg,"#music .wres"); pg.mouse.move(rb["x"]+10,rb["y"]+10); pg.mouse.down(); pg.mouse.move(rb["x"]+50,rb["y"]+40,steps=5); pg.mouse.up(); r1=box(pg,"#music")
        check("resize: bottom-right handle resizes (within limits)",abs((r1["w"]-r0["w"])-40)<4 and 8<=r1["h"]-r0["h"]<=34,(r0,r1))
        # close / restore
        raise_win(pg,"about"); pg.click("#about .l.close"); pg.wait_for_timeout(300); check("close: window hidden",state(pg,"about")=="closed" and pg.evaluate("getComputedStyle(document.getElementById('about')).display")=="none")
        check("close: menu item shows closed",pg.get_attribute(".mnav a[data-win-link=about]","data-st")=="closed")
        pg.click(".mnav a[data-win-link=about]"); pg.wait_for_timeout(300); check("restore: menu reopens a closed window",state(pg,"about")=="open")
        raise_win(pg,"music")
        check("controls: only the red close button exists",all(pg.locator("#%s .lights .l"%n).count()==1 and pg.locator("#%s .l.close"%n).count()==1 for n in ("about","discord","minecraft","music")) and pg.locator(".l.min,.l.zoom,[data-act=min],[data-act=zoom]").count()==0)
        raise_win(pg,"minecraft"); b0=box(pg,"#minecraft"); bb=box(pg,"#minecraft .wbar"); pg.mouse.dblclick(bb["x"]+bb["w"]/2,bb["y"]+bb["h"]/2); pg.wait_for_timeout(250); b1=box(pg,"#minecraft")
        check("controls: double-clicking the title bar no longer maximizes",abs(b0["w"]-b1["w"])<2 and abs(b0["h"]-b1["h"])<2,(b0,b1))
        check("controls: no dock / minimized state anywhere",pg.locator("#dock").count()==0 and not pg.evaluate("[...document.querySelectorAll('.win')].some(w=>['min','max'].includes(w.dataset.state)||w.classList.contains('max'))"))
        # every window: content survives close + reopen, integrations untouched
        mc0=mcsize(pg); nm=pg.inner_text("#name")
        for n in ("about","discord","minecraft","music"):
            raise_win(pg,n); pg.click("#%s .l.close"%n); pg.wait_for_timeout(300)
            check("close/reopen %s: hidden and marked closed in the menu"%n,state(pg,n)=="closed" and pg.get_attribute(".mnav a[data-win-link=%s]"%n,"data-st")=="closed" and not pg.is_visible("#"+n))
            pg.click(".mnav a[data-win-link=%s]"%n); pg.wait_for_timeout(300)
            check("close/reopen %s: reopens in front with focus"%n,state(pg,n)=="open" and pg.evaluate("n=>document.getElementById(n).classList.contains('focus')",n) and pg.get_attribute(".mnav a[data-win-link=%s]"%n,"data-st")=="open")
        check("close/reopen: Discord and Minecraft content intact",pg.inner_text("#name")==nm and mcsize(pg)==mc0 and pg.is_visible("#dsp"),(mc0,mcsize(pg)))
        check("identity: centred profile shown from the Discord data",pg.is_visible("#deskid") and pg.inner_text("#deskid-name").strip()=="Matheo")
        # strict per-window limits (mouse): grow far, shrink far
        LIM={"about":((300,190),(480,460)),"discord":((330,340),(440,860)),"minecraft":((400,420),(680,800)),"music":((380,380),(620,720))}
        for n,(mn,mx) in LIM.items():
            raise_win(pg,n); r=box(pg,"#%s .wres"%n); pg.mouse.move(r["x"]+10,r["y"]+10); pg.mouse.down(); pg.mouse.move(r["x"]+10+1500,r["y"]+10+1500,steps=6); pg.mouse.up(); big=box(pg,"#"+n)
            check("limits %s: growing stops at the maximum (<=%dx%d, not the whole desktop)"%(n,mx[0],mx[1]),big["w"]<=mx[0]+1 and big["h"]<=mx[1]+1 and not (big["w"]>1300 and big["h"]>780),big)
            check("limits %s: window still inside the viewport after growing"%n,big["x"]>=-0.5 and big["y"]>=38 and big["x"]+big["w"]<=1440.5 and big["y"]+big["h"]<=900.5,big)
            r=box(pg,"#%s .wres"%n); pg.mouse.move(r["x"]+10,r["y"]+10); pg.mouse.down(); pg.mouse.move(r["x"]+10-1500,r["y"]+10-1500,steps=6); pg.mouse.up(); sm=box(pg,"#"+n)
            check("limits %s: shrinking stops at the minimum (>=%dx%d)"%(n,mn[0],mn[1]),sm["w"]>=mn[0]-1 and sm["h"]>=mn[1]-1 and sm["w"]<=mn[0]+2 and sm["h"]<=mn[1]+2,sm)
        check("limits: content can still be reached (windows scroll instead of growing)",pg.evaluate("[...document.querySelectorAll('.win .wbody')].every(b=>getComputedStyle(b).overflowY==='auto')"))
        for n in ("about","discord","minecraft","music"):
            raise_win(pg,n); r=box(pg,"#%s .wres"%n); pg.mouse.move(r["x"]+10,r["y"]+10); pg.mouse.down(); pg.mouse.move(r["x"]+10+120,r["y"]+10+60,steps=5); pg.mouse.up()
        # minecraft: cape changes must not alter size/framing
        a=mcsize(pg); pg.screenshot(path=OUT+"/minecraft-before-cape.png",clip={"x":box(pg,"#minecraft")["x"],"y":box(pg,"#minecraft")["y"],"width":box(pg,"#minecraft")["w"],"height":box(pg,"#minecraft")["h"]})
        caps=pg.locator("#mc-capes .mc-cape"); n=caps.count(); check("minecraft: cape buttons rendered",n>=3,n)
        sizes=[a]
        for i in (2,0,1,0,2):
            caps.nth(i).click(); pg.wait_for_timeout(200); sizes.append(mcsize(pg))
        check("minecraft: canvas + frame size identical after every cape change",all(s==a for s in sizes),sizes)
        pg.screenshot(path=OUT+"/minecraft-after-cape.png",clip={"x":box(pg,"#minecraft")["x"],"y":box(pg,"#minecraft")["y"],"width":box(pg,"#minecraft")["w"],"height":box(pg,"#minecraft")["h"]})
        # language
        pg.click("#lang"); pg.click("#lang-menu [data-lang=ru]"); pg.wait_for_timeout(300)
        check("language: switches to Russian",pg.evaluate("document.documentElement.lang")=="ru" and "обо" in pg.inner_text(".mnav").lower(),pg.inner_text(".mnav"))
        pg.click("#lang"); pg.click("#lang-menu [data-lang=fr]"); pg.wait_for_timeout(200); check("language: switches to French",pg.evaluate("document.documentElement.lang")=="fr")
        pg.click("#lang"); pg.click("#lang-menu [data-lang=en]")
        # themes
        pg.click("#theme"); pg.click("[data-theme-set=light]"); pg.wait_for_timeout(500)
        check("theme: light + saved",pg.evaluate("document.documentElement.dataset.theme")=="light" and pg.evaluate("localStorage.getItem('theme')")=="light")
        pg.screenshot(path=OUT+"/desktop-light-1440x900.png")
        pg.click("#theme"); pg.click("[data-theme-set=system]"); check("theme: system follows OS (dark)",pg.evaluate("document.documentElement.dataset.theme")=="dark" and pg.evaluate("localStorage.getItem('theme')")=="system")
        pg.emulate_media(color_scheme="light"); pg.wait_for_timeout(700); check("theme: system reacts to OS change",pg.evaluate("document.documentElement.dataset.theme")=="light")
        pg.screenshot(path=OUT+"/desktop-system-light.png")
        # privacy
        links=pg.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.href)"); txt=pg.evaluate("document.body.innerText")
        check("privacy: no GitHub/Instagram/TikTok/Spotify-profile links",not any(__import__('re').search(r"github|instagram|tiktok|open\.spotify\.com/(user|artist|playlist)",l,__import__('re').I) for l in links) and "github" not in txt.lower(),links)
        check("privacy: track links stay",any("open.spotify.com/track/" in l for l in links))
        check("desktop: no JS errors",not errs,errs[:4]); b.close()
        b,pg,errs=desktop(p,srv,1280,800)
        pg.click("#theme"); pg.click("[data-theme-set=light]"); pg.wait_for_timeout(500); pg.screenshot(path=OUT+"/desktop-light-1280x800.png"); b.close()
        # discord: dynamic limits driven by the real Spotify state (mock Lanyard socket; the production code is not simulated)
        b,pg,errs=page(p,srv,1440,900,spotify=False)
        check("spotify off: no card, normal limits (data-sp=0)",not pg.is_visible("#dsp") and pg.get_attribute("#discord","data-sp")=="0")
        raise_win(pg,"discord"); r=box(pg,"#discord .wres"); pg.mouse.move(r["x"]+10,r["y"]+10); pg.mouse.down(); pg.mouse.move(r["x"]+10+900,r["y"]+10+900,steps=6); pg.mouse.up(); off=box(pg,"#discord")
        check("spotify off: Discord cannot exceed its normal maximum (660px) nor its content",off["h"]<=661,off)
        top=off["y"]; push(pg,True); on=box(pg,"#discord")
        check("spotify on: card shows artwork, title, artist and listening label",pg.is_visible("#dsp") and pg.is_visible("#dsp-art") and pg.inner_text("#dsp-song").startswith("Una canci") and "Artista Uno, Artista Dos" in pg.inner_text("#dsp-artist") and "listening" in pg.inner_text("#dsp-label").lower())
        check("spotify on: window grows to fit the card (content no longer fit) within the raised maximum",on["h"]>off["h"]+20 and on["h"]<=861 and not pg.evaluate("(()=>{const b=document.querySelector('#discord .wbody');return b.scrollHeight>b.clientHeight+1})()"),(off,on))
        check("spotify on: position preserved and window inside the viewport",abs(on["x"]-off["x"])<2 and on["y"]>=38 and on["y"]+on["h"]<=900.5,(off,on))
        pg.screenshot(path=OUT+"/discord-spotify-on.png")
        r=box(pg,"#discord .wres"); pg.mouse.move(r["x"]+10,r["y"]+10); pg.mouse.down(); pg.mouse.move(r["x"]+10+900,r["y"]+10+900,steps=6); pg.mouse.up(); mx=box(pg,"#discord")
        check("spotify on: user can resize up to the raised maximum (>660, <=860)",mx["h"]>660 and mx["h"]<=861,mx)
        push(pg,True,"Otra canción"); same=box(pg,"#discord"); check("spotify on: a new song does not resize the window",abs(same["h"]-mx["h"])<1 and "Otra" in pg.inner_text("#dsp-song"),(mx,same))
        push(pg,False); pg.wait_for_timeout(500); gone=box(pg,"#discord")
        check("spotify off again: card hidden, normal maximum restored smoothly",not pg.is_visible("#dsp") and gone["h"]<=661 and pg.get_attribute("#discord","data-sp")=="0",gone)
        check("spotify off again: position kept and window still reachable",abs(gone["x"]-mx["x"])<2 and gone["y"]>=38 and gone["y"]+gone["h"]<=900.5,(mx,gone))
        check("spotify: no JS errors",not errs,errs[:3]); b.close()
        # languages: every language, titles + new card text
        b,pg,errs=page(p,srv,1440,900)
        WORD={"en":"listening","es":"escuchando","ru":"слушает","fr":"écoute","de":"hört"}
        for lg,w in WORD.items():
            pg.click("#lang"); pg.click("#lang-menu [data-lang=%s]"%lg); pg.wait_for_timeout(300)
            check("language %s: html lang, menu and Spotify card text"%lg,pg.evaluate("document.documentElement.lang")==lg and w in pg.inner_text("#dsp-label").lower() and len(pg.inner_text(".mnav").strip())>5,pg.inner_text("#dsp-label"))
            r=pg.evaluate(OVER); check("language %s: no horizontal overflow"%lg,r["scrollW"]<=r["W"] and not r["over"],r)
        check("languages: no JS errors",not errs,errs[:3]); b.close()
        # wallpaper: local optimized SVGs, themed, portrait crop on phones
        sizes=[os.path.getsize(os.path.join(ROOT,"assets",n)) for n in ("wall-dark.svg","wall-light.svg","wall-dark-portrait.svg","wall-light-portrait.svg")]
        check("wallpaper: four local SVG files, each under 30 KB",all(s<30000 for s in sizes),sizes)
        b,pg,errs=page(p,srv,1440,900); bg=lambda: pg.evaluate("getComputedStyle(document.getElementById('bg')).backgroundImage")
        check("wallpaper: dark desktop uses the local wall-dark.svg (no external URL)","wall-dark.svg" in bg() and bg().count("://")==bg().count("//127.0.0.1"),bg())
        ok=pg.evaluate("fetch('assets/wall-dark.svg').then(r=>r.ok&&r.headers.get('content-type'))"); check("wallpaper: asset is served",bool(ok),ok)
        pg.click("#theme"); pg.click("[data-theme-set=light]"); pg.wait_for_timeout(400); check("wallpaper: light theme switches asset",("wall-light.svg" in bg()),bg())
        pg.screenshot(path=OUT+"/desktop-light-1440x900.png")
        pg.set_viewport_size({"width":390,"height":844}); pg.wait_for_timeout(500); check("wallpaper: portrait crop on phones",("wall-light-portrait.svg" in bg()),bg())
        pg.set_viewport_size({"width":1440,"height":900}); pg.wait_for_timeout(300); pg.evaluate("localStorage.setItem('theme','dark')"); b.close()
        # orientation keeps window positions where reasonable (touch-moved window)
        b,pg,errs=page(p,srv,390,844); cdp=pg.context.new_cdp_session(pg)
        bw=box(pg,"#about .wbar"); tap(cdp,bw["x"]+bw["w"]-30,bw["y"]+bw["h"]/2); touch_drag(cdp,bw["x"]+bw["w"]/2,bw["y"]+bw["h"]/2,bw["x"]+bw["w"]/2+20,bw["y"]+bw["h"]/2+120)
        pa=box(pg,"#about"); fx,fy=pa["x"]/390,(pa["y"]-pg.evaluate("document.querySelector('.menubar').offsetHeight"))/(844-pg.evaluate("document.querySelector('.menubar').offsetHeight"))
        pg.set_viewport_size({"width":844,"height":390}); pg.wait_for_timeout(500); pl=box(pg,"#about"); mb=pg.evaluate("document.querySelector('.menubar').offsetHeight")
        check("orientation: a moved window keeps its relative position in landscape",abs(pl["x"]/844-fx)<0.06 and abs((pl["y"]-mb)/(390-mb)-fy)<0.12,(fx,fy,pl))
        check("orientation: every window remains inside the landscape viewport",inside(pg,844,390),wins(pg)); b.close()
        # laptop
        b,pg,errs=desktop(p,srv,1366,768); r=pg.evaluate(OVER); check("1366x768: no console errors",not errs,errs[:3]); b.close()
        # mobile: the same floating desktop, scaled
        for W,H in ((320,640),(360,740),(390,844),(430,932)):
            b,pg,errs=page(p,srv,W,H); tag="mobile %dx%d"%(W,H)
            check(tag+": mobile layout, all four windows floating and open",pg.evaluate("document.documentElement.dataset.mode")=="mobile" and pg.evaluate("[...document.querySelectorAll('.win')].every(w=>getComputedStyle(w).display==='flex'&&getComputedStyle(w).position==='fixed')"))
            check(tag+": windows overlap (not stacked sections)",overlaps(pg))
            check(tag+": every window inside the viewport",inside(pg,W,H),wins(pg))
            r=pg.evaluate(OVER); check(tag+": no horizontal overflow",r["scrollW"]<=r["W"] and r["bodyW"]<=r["W"] and not r["over"],r)
            check(tag+": page itself does not scroll",pg.evaluate("document.documentElement.scrollHeight<=innerHeight+1"))
            pg.screenshot(path=OUT+"/mobile-%d-dark.png"%W)
            if W in (360,390):
                cdp=pg.context.new_cdp_session(pg)
                top=pg.evaluate("document.querySelector('.win.focus').id"); check(tag+": last window is focused/on top at start",top=="music",top)
                # tap raises
                bt=box(pg,"#about .wbar"); tap(cdp,bt["x"]+bt["w"]-30,bt["y"]+bt["h"]/2); pg.wait_for_timeout(100)
                check(tag+": tapping a window brings it to front",zi(pg,"about")>max(zi(pg,n) for n in ("discord","minecraft","music")) and pg.evaluate("document.getElementById('about').classList.contains('focus')"))
                # touch drag
                a0=box(pg,"#about"); bt=box(pg,"#about .wbar"); touch_drag(cdp,bt["x"]+bt["w"]/2,bt["y"]+bt["h"]/2,bt["x"]+bt["w"]/2+40,bt["y"]+bt["h"]/2+60); a1=box(pg,"#about")
                check(tag+": touch drag moves a window",abs((a1["x"]-a0["x"])-40)<6 or a1["x"]+a1["w"]>=W-1,(a0,a1)); check(tag+": ...and it stays in the viewport",inside(pg,W,H),wins(pg))
                check(tag+": no text selected by dragging",pg.evaluate("getSelection().toString()")=="")
                touch_drag(cdp,a1["x"]+a1["w"]/2,a1["y"]+19,-300,-300); a2=box(pg,"#about"); check(tag+": dragging past the edge is clamped",a2["x"]>=-0.5 and a2["y"]>=38,a2)
                # touch resize from the corner grip
                a2=box(pg,"#about"); touch_drag(cdp,a2["x"]+a2["w"]-8,a2["y"]+a2["h"]-8,a2["x"]+a2["w"]-8+30,a2["y"]+a2["h"]-8+30); a3=box(pg,"#about")
                check(tag+": touch resize via corner grip",a3["w"]>a2["w"]+10 or a3["x"]+a3["w"]>=W-1,(a2,a3)); 
                touch_drag(cdp,a3["x"]+a3["w"]-8,a3["y"]+a3["h"]-8,a3["x"]-400,a3["y"]-400); a4=box(pg,"#about")
                check(tag+": window cannot shrink below a usable size",a4["w"]>=230 and a4["h"]>=145,a4)
                # controls: only the red one; closed windows come back from the reopen bar
                check(tag+": only the red button exists on every window",pg.locator(".lights .l").count()==4 and pg.locator(".l.min,.l.zoom").count()==0)
                raise_touch(pg,cdp,"about"); l=box(pg,"#about .l.close"); tap(cdp,l["x"]+l["w"]/2,l["y"]+l["h"]/2); pg.wait_for_timeout(350)
                check(tag+": red closes the window and the reopen bar offers it",state(pg,"about")=="closed" and pg.is_visible("#reopen [data-win-link=about]") and not pg.is_visible("#reopen [data-win-link=discord]"))
                d=box(pg,"#reopen [data-win-link=about]"); tap(cdp,d["x"]+d["w"]/2,d["y"]+d["h"]/2); pg.wait_for_timeout(350)
                check(tag+": reopen restores it in front and the bar hides",state(pg,"about")=="open" and pg.evaluate("document.getElementById('about').classList.contains('focus')") and not pg.is_visible("#reopen"))
                for n,(mnw,mnh) in {"about":(240,150),"discord":(250,220),"minecraft":(260,280),"music":(250,260)}.items():
                    raise_touch(pg,cdp,n)
                    r=box(pg,"#%s .wres"%n); touch_drag(cdp,r["x"]+r["w"]/2,r["y"]+r["h"]/2,-600,-900); s=box(pg,"#"+n)
                    check(tag+": %s minimum size respected by touch (>=%dx%d)"%(n,mnw,mnh),s["w"]>=mnw-1 and s["h"]>=mnh-1,s)
                    r=box(pg,"#%s .wres"%n); touch_drag(cdp,r["x"]+r["w"]/2,r["y"]+r["h"]/2,W+600,H+900); s=box(pg,"#"+n)
                    check(tag+": %s stays in the viewport at maximum growth"%n,s["x"]>=-0.5 and s["x"]+s["w"]<=W+0.5 and s["y"]>=38 and s["y"]+s["h"]<=H+0.5,s)
                    r=box(pg,"#%s .wres"%n); touch_drag(cdp,r["x"]+r["w"]/2,r["y"]+r["h"]/2,-600,-900)
                # minecraft cape: size must not change
                a_=mcsize(pg); caps=pg.locator("#mc-capes .mc-cape"); 
                for i in (2,0,1): caps.nth(i).evaluate("e=>e.click()"); pg.wait_for_timeout(150)
                check(tag+": cape change keeps the viewer size",mcsize(pg)==a_,(a_,mcsize(pg)))
                pg.click("#theme"); pg.click("[data-theme-set=light]"); pg.wait_for_timeout(500); pg.screenshot(path=OUT+"/mobile-%d-light.png"%W)
            check(tag+": no JS errors",not errs,errs[:4]); b.close()
        # orientation change keeps everything reachable
        b,pg,errs=page(p,srv,390,844); pg.set_viewport_size({"width":844,"height":390}); pg.wait_for_timeout(500)
        check("orientation: landscape phone keeps all windows inside the viewport",inside(pg,844,390) and pg.evaluate("document.documentElement.dataset.layout")=="l",wins(pg)); pg.screenshot(path=OUT+"/mobile-landscape-dark.png")
        r=pg.evaluate(OVER); check("orientation: no horizontal overflow (landscape)",r["scrollW"]<=r["W"] and not r["over"],r)
        pg.set_viewport_size({"width":390,"height":844}); pg.wait_for_timeout(500); check("orientation: back to portrait inside the viewport",inside(pg,390,844)); b.close()
        # resizing a desktop browser down to phone size and back
        b,pg,errs=page(p,srv,1440,900); pg.set_viewport_size({"width":360,"height":740}); pg.wait_for_timeout(500); check("viewport resize: desktop -> phone keeps windows inside",inside(pg,360,740) and pg.evaluate("document.documentElement.dataset.mode")=="mobile",wins(pg))
        pg.set_viewport_size({"width":1440,"height":900}); pg.wait_for_timeout(500); check("viewport resize: phone -> desktop restores desktop layout",inside(pg,1440,900) and pg.evaluate("document.documentElement.dataset.mode")=="desktop"); b.close()
        # reduced motion
        b,pg,errs=page(p,srv,1440,900); b.close()
    print("\n%s"%("ALL PASSED" if not fails else "FAILED: %d"%len(fails))); sys.exit(1 if fails else 0)
main()
