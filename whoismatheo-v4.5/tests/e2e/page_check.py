"""Real-browser check for the whoismatheo page (cards layout, wallpaper, integrations UI) (needs: pip install playwright && playwright install chromium).
All network is MOCKED (/api/*, Lanyard WebSocket, images, skinview3d CDN) so no real account or service is touched.
Run: python3 tests/e2e/page_check.py [outdir]   (set CHROME_PATH to use a specific chromium binary)
Reports: JS errors, horizontal overflow, layout on desktop/tablet/phone, themes, languages, carousel de-duplication, states; writes screenshots."""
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
REQLOG=[]
def presence(now,song="Una canción con un título bastante largo"):
    return {"listening_to_spotify":True,"spotify":{"track_id":"0VjIjW4GlUZAMYd2vXMi3b","song":song,"artist":"Artista Uno; Artista Dos","album":"Álbum de prueba","album_art_url":"https://i.scdn.co/image/a","timestamps":{"start":now-60000,"end":now+140000}}}
def push(pg,spotify,song="Una canción con un título bastante largo"):
    now=int(time.time()*1000); d={"discord_user":{"id":ID,"username":"matheo","global_name":"Matheo","avatar":"x"},"discord_status":"online","activities":[{"type":4,"name":"Custom Status","state":"estado personalizado","emoji":{"name":"📚"}}],"kv":{}}
    if spotify: d.update(presence(now,song))
    pg.socks[-1].send(json.dumps({"op":0,"t":"PRESENCE_UPDATE","d":d})); pg.wait_for_timeout(700)
def page(p,srv,w,h,lang="en",theme=None,scheme="dark",entered=True,mobile=None,extra_init="",spotify=True,banner=True,recent=None,profile_banner=True,delay_recent=0):
    b=p.chromium.launch(**({"executable_path":CHROME} if CHROME else {}),args=["--no-sandbox"])
    mobile=(w<700) if mobile is None else mobile
    ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,color_scheme=scheme)
    pg=ctx.new_page(); errs=[]
    pg.on("console",lambda m: errs.append(m.type+": "+m.text) if m.type=="error" and "Failed to load resource" not in m.text else None); pg.on("pageerror",lambda e: errs.append("pageerror: "+str(e)))
    init="localStorage.setItem('lang','%s');"%lang+("sessionStorage.setItem('entered','1');" if entered else "")+("localStorage.setItem('theme','%s');"%theme if theme else "")+extra_init
    pg.add_init_script(init)
    prof={"id":ID,"username":"matheo","displayName":"Matheo","avatar":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"avatarStatic":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"decoration":"","banner":({"url":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"staticUrl":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"animated":False} if profile_banner else None),"accentColor":"","badges":["hypesquadBravery","activeDeveloper","earlySupporter","verifiedDeveloper"],"bio":"hola, esto es una biografía de prueba"}
    def route(r):
        u=r.request.url
        if "/api/profile" in u: r.fulfill(json=prof)
        elif "/api/recent" in u:
            REQLOG.append(time.time())
            if delay_recent: time.sleep(delay_recent)
            rc=recent() if callable(recent) else recent
            if rc is None: r.fulfill(json={"items":items(),"live":True,"ok":True})
            elif isinstance(rc,int): r.fulfill(status=rc,json={"error":"unavailable"})
            else: r.fulfill(json=rc)
        elif "/api/minecraft" in u: r.fulfill(json=mc())
        elif "skinview3d" in u: r.fulfill(body=STUB,content_type="application/javascript")
        elif "dedication.mp4" in u: r.fulfill(body=b"x",content_type="video/mp4")
        elif "banners" in u: (r.fulfill(body=BANNER,content_type="image/png") if banner else r.abort())
        elif "cdn.discordapp.com" in u or "scdn.co" in u or "mzstatic.com" in u: r.fulfill(body=SQ,content_type="image/png")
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
OVER="""()=>{const W=innerWidth;return {scrollW:document.documentElement.scrollWidth,bodyW:document.body.scrollWidth,W,over:[...document.querySelectorAll('body *')].filter(e=>{if(e.closest('svg,#bg,[hidden],dialog,#entry,.dd,.hist'))return false;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+1||r.left<-1)}).slice(0,6).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right))}}"""
import re
fails=[]
def check(name,ok,info=""):
    print(("  ok   " if ok else "  FAIL ")+name+(" — "+str(info) if (info and not ok) else ""))
    if not ok: fails.append(name)
def box(pg,sel): return pg.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height,r:r.right,b:r.bottom+scrollY}}",sel)
def cards(pg): return {n:box(pg,"#"+n) for n in ("home","discord","about","music","minecraft")}
def overlap(a,b): return not (a["r"]<=b["x"]+0.5 or b["r"]<=a["x"]+0.5 or a["b"]<=b["y"]+0.5 or b["b"]<=a["y"]+0.5)
def no_overlap(c): ks=list(c); return not any(overlap(c[ks[i]],c[ks[j]]) for i in range(len(ks)) for j in range(i+1,len(ks)))
def titles(pg): return pg.evaluate("[...document.querySelectorAll('#hist li strong')].map(e=>e.textContent)")
def mcsize(pg): return pg.evaluate("()=>{const c=document.getElementById('mc-canvas'),v=c.parentElement.getBoundingClientRect();return [c.width,c.height,Math.round(v.width*100)/100,Math.round(v.height*100)/100]}")
def tap(cdp,x,y):
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x,"y":y}]}); cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
def swipe(cdp,x0,y,x1,steps=6):
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x0,"y":y}]})
    for i in range(1,steps+1): cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x0+(x1-x0)*i/steps,"y":y}]})
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
def lum(path,box_):
    from PIL import Image
    im=Image.open(path).convert("L").crop(box_); px=list(im.getdata()); return sum(px)/len(px)
CUR="0VjIjW4GlUZAMYd2vXMi3b"
def rec(extra=None,now=None):
    base=items(); 
    if extra: base=extra
    return {"items":base,"live":True,"ok":True,"now":now}
def it(id_,title,artists="Art",i=0): return {"id":id_,"title":title,"artists":artists,"album":"Alb","cover":"https://i.scdn.co/image/%d"%i,"url":"https://open.spotify.com/track/"+id_ if id_ else "","playedAt":"2026-10-29T0%d:10:00Z"%(9-i),"durationMs":200000}
def layout_checks(p,srv,w,h,tag,shots=True):
    b,pg,errs=page(p,srv,w,h); tag="%s %dx%d"%(tag,w,h); c=cards(pg)
    check(tag+": normal page - no floating windows, all five sections present",pg.locator(".win,.wbar,.lights").count()==0 and all(v["w"]>0 for v in c.values()))
    r=pg.evaluate(OVER); check(tag+": no horizontal overflow",r["scrollW"]<=r["W"] and r["bodyW"]<=r["W"] and not r["over"],r)
    check(tag+": the page scrolls vertically (not a fixed desktop)",pg.evaluate("document.documentElement.scrollHeight>innerHeight+50"))
    check(tag+": cards do not overlap and stay inside the viewport",no_overlap({k:v for k,v in c.items()}) and all(v["x"]>=-0.5 and v["r"]<=w+0.5 for v in c.values()),c)
    return b,pg,errs,c
def main():
    srv=serve()
    with sync_playwright() as p:
        # ---------------- desktop / laptop
        for (w,h) in ((1440,900),(1366,768),(1280,800)):
            b,pg,errs,c=layout_checks(p,srv,w,h,"desktop")
            tag="desktop %dx%d"%(w,h)
            check(tag+": three-column composition like the reference (hero + Discord top; About | Music | Minecraft below)",c["about"]["x"]<c["music"]["x"]<c["minecraft"]["x"] and abs(c["discord"]["x"]-c["minecraft"]["x"])<2 and c["discord"]["y"]<c["minecraft"]["y"] and c["home"]["r"]<=c["discord"]["x"]+1,c)
            check(tag+": left rail + top bar + centred nav visible",pg.is_visible(".rail") and pg.is_visible(".topbar") and pg.is_visible(".tnav") and box(pg,".rail")["w"]<=80)
            check(tag+": dark by default",pg.evaluate("document.documentElement.dataset.theme")=="dark")
            pg.screenshot(path=OUT+"/desktop-dark-%dx%d.png"%(w,h))
            if (w,h)==(1440,900):
                mean=lum(OUT+"/desktop-dark-1440x900.png",(80,70,700,420)); check(tag+": dark wallpaper is dark behind the hero (mean luma %.0f<90)"%mean,mean<90)
                pg.screenshot(path=OUT+"/desktop-dark-full.png",full_page=True)
            check(tag+": no console errors",not errs,errs[:3]); b.close()
        # ---------------- tablet
        b,pg,errs,c=layout_checks(p,srv,820,1180,"tablet",True); tag="tablet 820x1180"
        check(tag+": two-column grid, bottom navigation",c["discord"]["x"]<c["about"]["x"] and c["music"]["x"]<c["minecraft"]["x"] and pg.evaluate("getComputedStyle(document.querySelector('.rail')).position")=="fixed" and box(pg,".rail")["h"]<80,c)
        pg.screenshot(path=OUT+"/tablet-dark.png"); b.close()
        # ---------------- phones
        for (w,h) in ((320,640),(360,740),(390,844),(430,932)):
            b,pg,errs,c=layout_checks(p,srv,w,h,"phone"); tag="phone %dx%d"%(w,h)
            order=[c[k]["y"] for k in ("home","discord","about","music","minecraft")]
            check(tag+": single column in order hero > Discord > About > Music > Minecraft",order==sorted(order) and all(abs(v["w"]-c["discord"]["w"])<2 for k,v in c.items() if k!="home"),c)
            check(tag+": cards are not squeezed (>= %d%% of the width)"%88,c["discord"]["w"]>=w*0.88,c["discord"])
            check(tag+": bottom navigation bar fixed and visible",pg.is_visible(".rail") and box(pg,".rail")["h"]<80 and pg.evaluate("getComputedStyle(document.querySelector('.rail')).position")=="fixed")
            for _ in range(3): pg.evaluate("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})"); pg.wait_for_timeout(300)
            fy=pg.evaluate("document.querySelector('.foot').getBoundingClientRect().bottom"); ny=pg.evaluate("document.querySelector('.rail').getBoundingClientRect().top")
            check(tag+": the last content is not hidden behind the navigation bar",fy<=ny+1,(fy,ny))
            pg.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            mc_=box(pg,"#minecraft .mc-view"); check(tag+": Minecraft viewer keeps its 3:4 frame",abs(mc_["w"]/mc_["h"]-.75)<.02 and mc_["x"]>=0 and mc_["r"]<=w,mc_)
            if w==390:
                pg.screenshot(path=OUT+"/mobile-390-dark.png"); pg.screenshot(path=OUT+"/mobile-390-dark-full.png",full_page=True)
                mean=lum(OUT+"/mobile-390-dark.png",(0,0,780,300)); check(tag+": phone wallpaper is a real dark scene (mean luma %.0f<110)"%mean,mean<110)
            check(tag+": no console errors",not errs,errs[:3]); b.close()
        # ---------------- landscape phone
        b,pg,errs,c=layout_checks(p,srv,844,390,"landscape phone"); pg.screenshot(path=OUT+"/mobile-landscape-dark.png"); check("landscape phone: no console errors",not errs,errs[:3]); b.close()
        # ---------------- navigation, hero mirror, Discord
        b,pg,errs=page(p,srv,1440,900)
        check("hero: shows the username, the existing bio and live status chips (nothing invented)",pg.inner_text("#hero-name")=="whoismatheo" and "biografía de prueba" in pg.inner_text("#hero-bio") and pg.is_visible("#chip-st") and "online" in pg.inner_text("#chip-st") and "estado personalizado" in pg.inner_text("#chip-custom") and pg.is_visible("#hero-av"))
        check("hero: avatar is the Discord avatar",pg.get_attribute("#hero-av","src")==pg.get_attribute("#av","src") and "discordapp.com/avatars" in pg.get_attribute("#hero-av","src"))
        check("discord: card with the real banner, avatar, name, status dot and activity",pg.get_attribute("#banner","data-has")=="1" and pg.is_visible("#banner-img") and "/banners/" in pg.get_attribute("#banner-img","src") and pg.inner_text("#name")=="Matheo" and pg.get_attribute("#st-dot","data-s")=="online" and not pg.is_visible("#act-music") and "no current activity" in pg.inner_text("#activity"))
        bn=box(pg,"#banner"); check("discord: banner is an important part of the card (>=110px tall, >=60% of the card width)",bn["h"]>=110 and bn["w"]>=0.6*box(pg,"#discord")["w"],bn)
        pg.click(".tnav a[data-nav=minecraft]"); pg.wait_for_timeout(900)
        check("nav: clicking Minecraft scrolls to it and marks it current",pg.evaluate("scrollY")>200 and pg.get_attribute(".tnav a[data-nav=minecraft]","aria-current")=="true" and pg.get_attribute(".tnav a[data-nav=home]","aria-current") is None)
        pg.click(".rail a[data-nav=home]"); pg.wait_for_timeout(900); check("nav: rail icon returns to the top",pg.evaluate("scrollY")<40 and pg.get_attribute(".tnav a[data-nav=home]","aria-current")=="true")
        check("nav: at the top the Home link is the current one",pg.get_attribute(".tnav a[data-nav=home]","aria-current")=="true")
        check("hero: the lang / theme / heart controls exist",pg.is_visible("#lang") and pg.is_visible("#theme") and pg.is_visible("#secret"))
        pg.click("#secret"); pg.wait_for_timeout(600); check("letter: heart opens the dedication dialog, close button closes it",pg.evaluate("document.getElementById('letter').open")); pg.click("#close"); pg.wait_for_timeout(600); check("letter: closed again",not pg.evaluate("document.getElementById('letter').open"))
        links=pg.evaluate("[...document.querySelectorAll('a[href],link[href]')].map(a=>a.href)"); txt=pg.evaluate("document.body.innerText")
        check("privacy: no GitHub/Instagram/TikTok/Spotify-profile links, no Discord server invites",not any(re.search(r"github|instagram|tiktok|open\.spotify\.com/(user|artist|playlist)|discord\.gg|discord\.com/invite",l,re.I) for l in links) and "github" not in txt.lower(),links)
        check("privacy: track links stay",any("open.spotify.com/track/" in l for l in links))
        check("nav/discord: no console errors",not errs,errs[:3]); b.close()
        # ---------------- Discord banner fallback: not a black rectangle
        b,pg,errs=page(p,srv,1440,900,profile_banner=False)
        bg=pg.evaluate("(()=>{const b=document.getElementById('banner'),cs=getComputedStyle(b);return [b.dataset.has,cs.backgroundImage,cs.backgroundColor,b.getBoundingClientRect().height]})()")
        check("discord: no banner -> clean pattern placeholder (not a black/empty box), nothing invented",bg[0]=="0" and "gradient" in bg[1] and bg[3]>=60,bg); b.close()
        b,pg,errs=page(p,srv,1440,900,banner=False); pg.wait_for_timeout(500)
        check("discord: banner image fails to load -> placeholder instead of a broken image",pg.get_attribute("#banner","data-has") in ("0","1") and not pg.evaluate("(()=>{const i=document.getElementById('banner-img');return !i.hidden&&i.complete&&i.naturalWidth===0})()"),pg.get_attribute("#banner","data-has")); b.close()
        # ---------------- music: playing, idle, de-duplication, states
        b,pg,errs=page(p,srv,1440,900)
        check("spotify playing (Lanyard): cover, title, artist, album, progress and 'listening' badge",pg.get_attribute("#spotify","data-s")=="playing" and pg.is_visible("#sp-art") and pg.inner_text("#sp-song").startswith("Una canci") and "Artista Uno, Artista Dos" in pg.inner_text("#sp-artist") and "bum de prueba" in pg.inner_text("#sp-album") and pg.is_visible(".sp-prog") and "listening" in pg.inner_text("#sp-label").lower())
        check("spotify playing: song links to its track page, never a profile",re.match(r"https://open\.spotify\.com/track/",pg.get_attribute("#sp-song","href") or "") is not None)
        check("carousel: 10 recent songs, cover + title + artist each, navigation buttons enabled",len(titles(pg))==10 and pg.is_enabled("#car-next") and pg.locator("#hist li .cv img").count()==10)
        t0=pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent"); pg.click("#car-next"); pg.wait_for_timeout(700); t1=pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent")
        check("carousel: next button moves to the following song, prev returns",t0!=t1); pg.click("#car-prev"); pg.wait_for_timeout(700); check("carousel: prev returns",pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent")==t0)
        hb=box(pg,"#history"); check("carousel: compact (section under 330px tall)",hb["h"]<330,hb)
        check("music: no console errors",not errs,errs[:3]); b.close()
        rep=[it("A"*22,"Song A","Art",1),it("B"*22,"Song B","Art",2),it("A"*22,"Song A","Art",3),it("",  "Héllo  World!","Adele, X",4),it("","hello world","ADELE",5),it("D"*22,"Song A","Art",6),it("B"*22,"Song B","Art",7),it(CUR,"Una canción con un título bastante largo","Artista Uno",8),it("F"*22,"Song F","Art",9)]
        b,pg,errs=page(p,srv,1440,900,recent=rec(rep)); tt=titles(pg)
        check("carousel de-duplication: repeated songs shown once (A, B, Hello World, other-id Song A, F)",tt==["Song A","Song B","Héllo  World!","Song A","Song F"],tt)
        check("carousel: the song playing now is NOT in the carousel (it is the current song)",all("Una canción" not in x for x in tt) and pg.inner_text("#sp-song").startswith("Una canci"))
        pg.evaluate("loadHistory()"); pg.wait_for_timeout(600); pg.evaluate("loadHistory()"); pg.wait_for_timeout(600); check("carousel: refreshing with the same data creates no duplicates",titles(pg)==tt and pg.locator("#car-dots button").count()==len(tt))
        push(pg,False); check("live update: when playback stops the previous current song returns to the carousel (once)",pg.get_attribute("#spotify","data-s")=="idle" and sum("Una canción" in x for x in titles(pg))==1,titles(pg))
        push(pg,True,"Una canción con un título bastante largo"); check("live update: the same song playing again is excluded from the carousel again",all("Una canción" not in x for x in titles(pg)) and pg.get_attribute("#spotify","data-s")=="playing",titles(pg))
        check("dedupe: no console errors",not errs,errs[:3]); b.close()
        b,pg,errs=page(p,srv,1440,900,spotify=False)
        check("spotify idle (Discord shares no Spotify activity): nothing invented, idle label, no cover/progress",pg.get_attribute("#spotify","data-s")=="idle" and not pg.is_visible("#sp-song") and not pg.is_visible(".sp-prog") and "nothing" in pg.inner_text("#sp-label").lower() and not pg.is_visible("#act-music"),pg.inner_text("#sp-label")); b.close()
        b,pg,errs=page(p,srv,1440,900,recent=lambda:{"items":[],"live":True,"ok":True,"now":None})
        check("carousel empty state: friendly message, no list",pg.get_attribute("#history","data-s")=="empty" and pg.is_visible("#hist-msg") and not pg.is_visible("#hist")); b.close()
        b,pg,errs=page(p,srv,1440,900,recent=503)
        check("carousel error state: message only; the current song and the rest of the page keep working",pg.get_attribute("#history","data-s")=="error" and pg.is_visible("#hist-msg") and pg.get_attribute("#spotify","data-s")=="playing" and pg.is_visible("#minecraft")); b.close()
        b,pg,errs=page(p,srv,1440,900,recent={"items":[],"live":True,"ok":False,"now":None})
        check("carousel degraded storage (ok:false): error message, no fake songs",pg.get_attribute("#history","data-s")=="error" and not pg.is_visible("#hist")); b.close()
        b,pg,errs=page(p,srv,1440,900,recent=lambda:{"items":items(),"live":True,"ok":True,"now":None},delay_recent=3)
        check("carousel loading state shows while /api/recent is slow, then the songs appear",pg.get_attribute("#history","data-s") in ("loading","ok")); pg.wait_for_timeout(3500); check("carousel loaded after the delay",pg.get_attribute("#history","data-s")=="ok" and len(titles(pg))==10); b.close()
        # ---------------- stats.fm style fallback: API-only current song without id
        b,pg,errs=page(p,srv,1440,900,spotify=False,recent={"items":[it("","Landline","Binki",1)]+items()[:3],"live":True,"ok":True,"now":{"source":"statsfm","id":"","title":"landline","artists":"BINKI","album":"","cover":"","url":"","durationMs":219724,"progressMs":100000}})
        check("stats.fm only (Discord shares no Spotify): its song is the current one and is not repeated in the carousel",pg.get_attribute("#spotify","data-s")=="playing" and "andline" in pg.inner_text("#sp-song") and not any("andline" in x for x in titles(pg)),titles(pg)); b.close()
        sfnow={"source":"statsfm","id":"","title":"Landline","artists":"Binki","album":"","cover":"","url":"","durationMs":219724,"progressMs":100000}
        b,pg,errs=page(p,srv,1440,900,recent={"items":[it("","Landline","Binki",1)]+items()[:3],"live":True,"ok":True,"now":sfnow})
        check("priority: Discord is playing a different song but stats.fm wins on screen, and the Discord song is not shown as current",pg.get_attribute("#spotify","data-s")=="playing" and "Landline" in pg.inner_text("#sp-song") and "Una canci" not in pg.inner_text("#sp-song"),pg.inner_text("#sp-song"))
        check("stats.fm progress: bar visible, starts around 1:40, total 3:39",pg.is_visible(".sp-prog") and pg.inner_text("#sp-dur").strip()=="3:39" and re.match(r"1:(4\d|5\d)",pg.inner_text("#sp-cur").strip()) is not None,pg.inner_text("#sp-cur"))
        check("priority: the stats.fm song is not repeated in the carousel",not any("Landline" in x for x in titles(pg)),titles(pg))
        push(pg,True,"Another Discord Song"); pg.wait_for_timeout(600); check("priority: a Discord song change does not overwrite the stats.fm song",pg.get_attribute("#spotify","data-s")=="playing" and "Landline" in pg.inner_text("#sp-song"),pg.inner_text("#sp-song"))
        check("priority: no console errors",not errs,errs[:3]); b.close()
        b,pg,errs=page(p,srv,1440,900,recent={"items":items()[:3],"live":True,"ok":True,"now":None})
        check("fallback: stats.fm reports nothing playing -> the Discord song is the current one",pg.get_attribute("#spotify","data-s")=="playing" and "Una canci" in pg.inner_text("#sp-song")); push(pg,False); check("nothing playing anywhere -> idle, no song invented",pg.get_attribute("#spotify","data-s")=="idle" and not pg.is_visible("#sp-song")); b.close()
        b,pg,errs=page(p,srv,1440,900,spotify=False,recent=503)
        check("both unavailable (recent API down, Discord idle): idle state, error message for the carousel only, page still works",pg.get_attribute("#spotify","data-s")=="idle" and pg.get_attribute("#history","data-s")=="error" and pg.is_visible("#minecraft") and not errs,errs[:2]); b.close()
        full={"source":"statsfm","id":"1kuGVB7EU95pJObxwvfwKS","title":"vampire","artists":"Olivia Rodrigo","album":"GUTS","cover":"https://is1-ssl.mzstatic.com/a.jpg","url":"https://open.spotify.com/track/1kuGVB7EU95pJObxwvfwKS","durationMs":219724,"progressMs":1000}
        b,pg,errs=page(p,srv,1440,900,spotify=False,recent={"items":items()[:3],"live":True,"ok":True,"now":full}); pg.wait_for_timeout(300)
        check("discord card: stats.fm song shown INSIDE the card although Lanyard detects no Spotify (label, cover, title, artist, album)",pg.is_visible("#act-music") and pg.inner_text("#am-label").strip()=="Listening to Spotify" and pg.inner_text("#am-song")=="vampire" and pg.inner_text("#am-artist")=="Olivia Rodrigo" and pg.inner_text("#am-album")=="GUTS" and pg.get_attribute("#am-art","src").endswith("/a.jpg") and not pg.is_visible("#activity"),pg.inner_text("#discord .pf-main"))
        check("discord card: status still comes from Lanyard (online) while the music comes from stats.fm",pg.get_attribute("#st-dot","data-s")=="online" and pg.inner_text("#name")=="Matheo")
        r=pg.evaluate(OVER); check("discord card: music block does not overflow (desktop)",r["scrollW"]<=r["W"] and not r["over"],r)
        pg.screenshot(path=OUT+"/discord-music-activity.png",clip={"x":box(pg,"#discord")["x"],"y":max(0,box(pg,"#discord")["y"]),"width":box(pg,"#discord")["w"],"height":min(box(pg,"#discord")["h"],820)})
        lw=pg.evaluate("(()=>{const l=document.getElementById('am-song').getBoundingClientRect(),c=document.getElementById('discord').getBoundingClientRect();return l.right<=c.right+0.5&&l.left>=c.left-0.5})()"); check("discord card: song text stays inside the card",lw)
        for lg,wd in {"es":"Escuchando Spotify","ru":"Слушает Spotify","fr":"Écoute Spotify","de":"Hört Spotify"}.items():
            pg.click("#lang"); pg.click("#lang-menu [data-lang=%s]"%lg); pg.wait_for_timeout(250); check("discord card: label translated (%s)"%lg,pg.inner_text("#am-label").strip()==wd,pg.inner_text("#am-label"))
        check("discord card music: no console errors",not errs,errs[:3]); b.close()
        b,pg,errs=page(p,srv,390,844,spotify=False,recent={"items":items()[:3],"live":True,"ok":True,"now":full}); pg.wait_for_timeout(300)
        r=pg.evaluate(OVER); ab=box(pg,"#act-music"); check("discord card music on a 390px phone: visible, inside the card, no horizontal overflow",pg.is_visible("#act-music") and r["scrollW"]<=390 and not r["over"] and ab["r"]<=box(pg,"#discord")["r"]+0.5,r); b.close()
        b,pg,errs=page(p,srv,320,640,spotify=False,recent={"items":items()[:3],"live":True,"ok":True,"now":dict(full,title="Una canción con un título muy pero muy largo que no cabe",artists="Artista Uno, Artista Dos, Artista Tres, Artista Cuatro",album="Álbum con un nombre larguísimo de prueba")}); pg.wait_for_timeout(300)
        r=pg.evaluate(OVER); check("discord card music with very long text on 320px: no overflow",r["scrollW"]<=320 and not r["over"],r); b.close()
        b,pg,errs=page(p,srv,1440,900,spotify=False,recent={"items":items()[:3],"live":True,"ok":True,"now":None})
        check("discord card: nothing from stats.fm -> 'no current activity', no music block",not pg.is_visible("#act-music") and "no current activity" in pg.inner_text("#activity")); b.close()
        b,pg,errs=page(p,srv,1440,900,spotify=True,recent={"items":items()[:3],"live":True,"ok":True,"now":None})
        check("discord card: Lanyard detects Spotify but stats.fm does not -> the Discord card shows no music activity (sources are separate); the main card still falls back to Discord",not pg.is_visible("#act-music") and "no current activity" in pg.inner_text("#activity") and pg.get_attribute("#spotify","data-s")=="playing"); b.close()
        # ---------------- latency: real timers in Chromium, MOCKED stats.fm / Lanyard (measures our pipeline, not stats.fm's own delay)
        ST={"now":None}
        b,pg,errs=page(p,srv,1440,900,spotify=False,recent=lambda:{"items":items()[:3],"live":True,"ok":True,"now":ST["now"]}); pg.wait_for_timeout(300)
        REQLOG.clear(); pg.wait_for_timeout(11500); ts=list(REQLOG)
        check("polling (real timers): one /api/recent request every ~5 s while visible (2-3 in 11.5 s, gaps 4.4-6 s)",2<=len(ts)<=3 and all(4.4<=ts[i+1]-ts[i]<=6.0 for i in range(len(ts)-1)),[round(x-ts[0],2) for x in ts])
        pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(300); REQLOG.clear(); pg.wait_for_timeout(7000)
        check("hidden tab: polling paused - zero requests in 7 s",len(REQLOG)==0,len(REQLOG))
        pg.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(700)
        check("visible again: immediate refresh, exactly one request",len(REQLOG)==1,len(REQLOG)); pg.wait_for_timeout(5500); check("visible again: 5 s polling resumes",len(REQLOG)==2,len(REQLOG))
        gaps=[REQLOG[i+1]-REQLOG[i] for i in range(len(REQLOG)-1)]; check("no overlapping/duplicate requests (every gap >= 0.3 s)",all(g>=0.3 for g in gaps),gaps)
        pg.evaluate("window.__want='';window.__t=0;new MutationObserver(()=>{if(!window.__t&&document.getElementById('am-song').textContent===window.__want)window.__t=performance.timeOrigin+performance.now()}).observe(document.getElementById('am-song'),{childList:true,characterData:true,subtree:true})")
        def sfn(title): return {"source":"statsfm","id":"","title":title,"artists":"A","album":"B","cover":"","url":"","durationMs":200000,"progressMs":1000}
        def trial(title,lanyard):
            pg.evaluate("t=>{window.__want=t;window.__t=0}",title); t0=time.time()*1000; ST["now"]=sfn(title)
            if lanyard: pg.socks[-1].send(json.dumps({"op":0,"t":"PRESENCE_UPDATE","d":{"discord_user":{"id":ID,"username":"matheo","global_name":"Matheo","avatar":"x"},"discord_status":"online","activities":[],"kv":{},**presence(int(time.time()*1000),"Lanyard "+title)}}))
            pg.wait_for_function("window.__t>0",timeout=15000,polling=20); return (pg.evaluate("window.__t")-t0)/1000
        poll=[trial("Poll One",False)]; pg.wait_for_timeout(1700); poll.append(trial("Poll Two",False)); lan=[]
        pg.wait_for_timeout(3500); lan.append(trial("Lanyard One",True)); pg.wait_for_timeout(3500); lan.append(trial("Lanyard Two",True))
        print("  measured (mocked services, real timers): change -> UI  polling only: %s s   with Lanyard trigger: %s s"%([round(x,2) for x in poll],[round(x,2) for x in lan]))
        check("latency, polling only: song change reaches the Discord card within one poll interval (<= 5.8 s)",all(x<=5.8 for x in poll),poll)
        check("latency, Lanyard trigger: change reaches the card in <= 1.5 s (0.4 s debounce + request + render)",all(x<=1.5 for x in lan),lan)
        check("latency: no console errors",not errs,errs[:3]); b.close()
        apt={"source":"statsfm","id":"5vNRhkKd0yEAg8suGBpjeY","title":"APT.","artists":"ROSÉ, Bruno Mars","album":"APT.","cover":"https://is1-ssl.mzstatic.com/a.jpg","url":"https://open.spotify.com/track/5vNRhkKd0yEAg8suGBpjeY","durationMs":169917,"progressMs":100000}
        b,pg,errs=page(p,srv,1440,900,recent={"items":items()[:3],"live":True,"ok":True,"now":apt}); pg.wait_for_timeout(300)
        check("REGRESSION (production payload): APT. / ROSÉ, Bruno Mars shows in the Discord card and the main Spotify card, with progress",pg.inner_text("#am-song")=="APT." and pg.inner_text("#am-artist")=="ROSÉ, Bruno Mars" and pg.inner_text("#sp-song")=="APT." and pg.is_visible(".sp-prog") and re.match(r"1:(4\d|5\d)",pg.inner_text("#sp-cur").strip()) is not None,pg.inner_text("#sp-cur")); b.close()
        # ---------------- minecraft: cape changes never change the viewer
        for (w,h) in ((1440,900),(390,844)):
            b,pg,errs=page(p,srv,w,h); pg.evaluate("document.getElementById('minecraft').scrollIntoView()"); pg.wait_for_timeout(400)
            a=mcsize(pg); caps=pg.locator("#mc-capes .mc-cape"); n=caps.count(); check("minecraft %d: cape buttons, 4 skin previews beside the viewer"%w,n>=3 and pg.locator("#mc-prev .mc-shot").count()==4 and box(pg,"#mc-prev")["x"]>box(pg,"#minecraft .mc-view")["x"],n)
            sizes=[a]
            for i in (2,0,1,0,2): caps.nth(i).evaluate("e=>e.click()"); pg.wait_for_timeout(200); sizes.append(mcsize(pg))
            check("minecraft %d: canvas + frame size identical after every cape change (stub viewer)"%w,all(s==a for s in sizes),sizes)
            pg.screenshot(path=OUT+"/minecraft-%d-after-cape.png"%w); check("minecraft %d: no console errors"%w,not errs,errs[:3]); b.close()
        # ---------------- themes
        b,pg,errs=page(p,srv,1440,900); bgi=lambda: pg.evaluate("getComputedStyle(document.getElementById('bg')).backgroundImage")
        check("wallpaper: dark = local wall-dark.webp (no external URL)","wall-dark.webp" in bgi() and bgi().count("://")==bgi().count("//127.0.0.1"),bgi())
        ok=pg.evaluate("fetch('assets/wall-dark.webp').then(r=>r.ok&&r.headers.get('content-type'))"); check("wallpaper: asset served as an image",bool(ok) and "webp" in str(ok),ok)
        pg.click("#theme"); pg.click("[data-theme-set=light]"); pg.wait_for_timeout(500)
        check("theme: light applied and saved; light wallpaper",pg.evaluate("document.documentElement.dataset.theme")=="light" and pg.evaluate("localStorage.getItem('theme')")=="light" and "wall-light.webp" in bgi())
        pg.screenshot(path=OUT+"/desktop-light-1440x900.png"); mean=lum(OUT+"/desktop-light-1440x900.png",(80,70,700,420)); check("theme: light page is light (mean luma %.0f>120)"%mean,mean>120)
        pg.click("#theme"); pg.click("[data-theme-set=system]"); check("theme: system follows OS (dark)",pg.evaluate("document.documentElement.dataset.theme")=="dark")
        pg.emulate_media(color_scheme="light"); pg.wait_for_timeout(700); check("theme: system reacts live to the OS change",pg.evaluate("document.documentElement.dataset.theme")=="light"); pg.emulate_media(color_scheme="dark")
        pg.set_viewport_size({"width":390,"height":844}); pg.wait_for_timeout(500); pg.click("#theme"); pg.click("[data-theme-set=dark]"); pg.wait_for_timeout(500)
        check("wallpaper: portrait crop on phones",("wall-dark-portrait.webp" in bgi()),bgi()); b.close()
        b,pg,errs=page(p,srv,390,844,theme="light"); pg.screenshot(path=OUT+"/mobile-390-light.png"); check("theme: light on phone, no overflow",pg.evaluate(OVER)["scrollW"]<=390 and not errs,errs[:2]); b.close()
        # ---------------- languages
        b,pg,errs=page(p,srv,1440,900); W_={"en":"listening","es":"escuchando","ru":"слушает","fr":"écoute","de":"hört"}
        for lg,wd in W_.items():
            pg.click("#lang"); pg.click("#lang-menu [data-lang=%s]"%lg); pg.wait_for_timeout(300)
            check("language %s: html lang, nav, Spotify badge"%lg,pg.evaluate("document.documentElement.lang")==lg and wd in pg.inner_text("#sp-label").lower() and len(pg.inner_text(".tnav").strip())>8,pg.inner_text("#sp-label"))
            r=pg.evaluate(OVER); check("language %s: no horizontal overflow (desktop)"%lg,r["scrollW"]<=r["W"] and not r["over"],r)
        pg.set_viewport_size({"width":320,"height":640}); pg.wait_for_timeout(400)
        for lg in W_:
            pg.evaluate("l=>{localStorage.setItem('lang',l);}",lg); pg.click("#lang"); pg.click("#lang-menu [data-lang=%s]"%lg); pg.wait_for_timeout(250); r=pg.evaluate(OVER); check("language %s: no horizontal overflow at 320px"%lg,r["scrollW"]<=320 and not r["over"],r)
        check("languages: no console errors",not errs,errs[:3]); b.close()
        # ---------------- touch: carousel swipe on a phone
        b,pg,errs=page(p,srv,390,844); cdp=pg.context.new_cdp_session(pg); pg.evaluate("document.getElementById('history').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500)
        t0=pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent"); hb=box(pg,"#hist"); vy=pg.evaluate("document.getElementById('hist').getBoundingClientRect().top+90")
        swipe(cdp,260,vy,90); pg.wait_for_timeout(700); t1=pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent"); check("carousel: swipe left on a phone goes to the next song",t0!=t1,(t0,t1))
        swipe(cdp,90,vy,260); pg.wait_for_timeout(700); check("carousel: swipe right returns",pg.evaluate("document.querySelector('#hist li[data-o=\"0\"] strong').textContent")==t0); b.close()
        # ---------------- intro screen
        b,pg,errs=page(p,srv,1440,900,entered=False); pg.wait_for_timeout(500)
        check("intro: TAP TO ENTER screen shows first, over the page",pg.is_visible("#entry") and pg.is_visible(".entry-btn") and "tap to enter" in pg.inner_text(".entry-btn").lower()); pg.screenshot(path=OUT+"/intro.png")
        pg.click(".entry-btn"); pg.wait_for_timeout(6000); check("intro: entering reveals the page",not pg.is_visible("#entry") and pg.is_visible("#home"),errs[:2]); b.close()
        # ---------------- reduced motion
        b,pg,errs=page(p,srv,1440,900); pg.emulate_media(reduced_motion="reduce"); pg.wait_for_timeout(200)
        check("reduced motion: smooth scrolling and animations are disabled",pg.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=="auto" and pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.hist li')).transitionDuration)")<0.01); b.close()
    print("\n%s"%("ALL PASSED" if not fails else "FAILED: %d"%len(fails))); sys.exit(1 if fails else 0)
main()
