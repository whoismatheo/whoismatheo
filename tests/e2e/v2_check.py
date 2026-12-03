"""Real-browser check for whoismatheo Return V2 (needs: pip install playwright && playwright install chromium).
All network is MOCKED (/api/*, Lanyard WebSocket, images, skinview3d CDN) so no real account or service is touched.
Run: python3 tests/e2e/v2_check.py [outdir]   (set CHROME_PATH to use a specific chromium binary)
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
    return {"name":"sxhq","uuid":"11111111-2222-3333-4444-555555555555","edition":"java","skin":None,"capes":[],"server":{"name":"Miami Practice","address":"miamiprac.com","icon":"","source":"favorite"}}
def page(p,srv,w,h,lang="en",theme=None,scheme="dark",entered=True,mobile=None,extra_init=""):
    b=p.chromium.launch(**({"executable_path":CHROME} if CHROME else {}),args=["--no-sandbox"])
    mobile=(w<700) if mobile is None else mobile
    ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=2 if mobile else 1,is_mobile=mobile,has_touch=mobile,color_scheme=scheme)
    pg=ctx.new_page(); errs=[]
    pg.on("console",lambda m: errs.append(m.type+": "+m.text) if m.type=="error" else None); pg.on("pageerror",lambda e: errs.append("pageerror: "+str(e)))
    init="localStorage.setItem('lang','%s');"%lang+("sessionStorage.setItem('entered','1');" if entered else "")+("localStorage.setItem('theme','%s');"%theme if theme else "")+extra_init
    pg.add_init_script(init)
    prof={"id":ID,"username":"matheo","displayName":"Matheo","avatar":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"avatarStatic":"https://cdn.discordapp.com/avatars/%s/x.png"%ID,"decoration":"","banner":{"url":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"staticUrl":"https://cdn.discordapp.com/banners/%s/b.png?size=1024"%ID,"animated":False},"accentColor":"","badges":["hypesquadBravery","activeDeveloper","earlySupporter","verifiedDeveloper"],"bio":"hola, esto es una biografía de prueba"}
    def route(r):
        u=r.request.url
        if "/api/profile" in u: r.fulfill(json=prof)
        elif "/api/recent" in u: r.fulfill(json={"items":items(),"live":True})
        elif "/api/minecraft" in u: r.fulfill(json=mc())
        elif "dedication.mp4" in u: r.fulfill(body=b"x",content_type="video/mp4")
        elif "banners" in u: r.fulfill(body=BANNER,content_type="image/png")
        elif "cdn.discordapp.com" in u or "scdn.co" in u: r.fulfill(body=SQ,content_type="image/png")
        elif u.startswith("http://127.0.0.1"): r.continue_()
        else: r.abort()
    pg.route("**/*",route)
    def ws(s):
        s.send(json.dumps({"op":1,"d":{"heartbeat_interval":3600000}}))
        def onm(m):
            now=int(time.time()*1000)
            d={"discord_user":{"id":ID,"username":"matheo","global_name":"Matheo","avatar":"x"},"discord_status":"online","activities":[{"type":4,"name":"Custom Status","state":"estado personalizado","emoji":{"name":"📚"}}],"kv":{},"listening_to_spotify":True,"spotify":{"track_id":"0VjIjW4GlUZAMYd2vXMi3b","song":"Una canción con un título bastante largo","artist":"Artista Uno; Artista Dos","album":"Álbum de prueba","album_art_url":"https://i.scdn.co/image/a","timestamps":{"start":now-60000,"end":now+140000}}}
            s.send(json.dumps({"op":0,"t":"INIT_STATE","d":d}))
        s.on_message(onm)
    pg.route_web_socket("wss://api.lanyard.rest/socket",ws)
    pg.goto("http://127.0.0.1:%d/index.html"%srv.server_address[1]); pg.wait_for_timeout(1800)
    return b,pg,errs
OVER="""()=>{const W=innerWidth;return {scrollW:document.documentElement.scrollWidth,W,over:[...document.querySelectorAll('body *')].filter(e=>{if(e.closest('svg,.hist,#bg,[hidden],dialog,#entry'))return false;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;const win=e.closest('.win');if(win&&getComputedStyle(win).display==='none')return false;return r.width>0&&(r.right>W+1||r.left<-1)&&!e.closest('.win[data-state=closed]')}).slice(0,6).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().left)+'..'+Math.round(e.getBoundingClientRect().right))}}"""
fails=[]
def check(name,ok,info=""):
    print(("  ok   " if ok else "  FAIL ")+name+(" — "+str(info) if (info and not ok) else "")); 
    if not ok: fails.append(name)
def main():
    srv=serve()
    with sync_playwright() as p:
        # --- desktop: dark default, windows, drag, close/reopen, theme switching ---
        b,pg,errs=page(p,srv,1440,900)
        check("desktop: dark is default",pg.evaluate("document.documentElement.dataset.theme")=="dark" and pg.evaluate("document.documentElement.dataset.themePref")=="dark")
        check("desktop: mode",pg.evaluate("document.documentElement.dataset.mode")=="desktop")
        st=pg.evaluate("[...document.querySelectorAll('.win')].map(w=>[w.id,getComputedStyle(w).display,Math.round(w.getBoundingClientRect().width),Math.round(w.getBoundingClientRect().height)])")
        check("desktop: 4 windows visible",all(s[1]=="flex" for s in st) and len(st)==4,st)
        pg.screenshot(path=OUT+"/desktop-dark.png")
        r=pg.evaluate(OVER); check("desktop: no horizontal overflow",r["scrollW"]<=r["W"] and not r["over"],r)
        box=pg.locator("#about .wbar").bounding_box(); x0=pg.locator("#about").bounding_box()["x"]
        pg.mouse.move(box["x"]+box["width"]/2,box["y"]+10); pg.mouse.down(); pg.mouse.move(box["x"]+box["width"]/2+120,box["y"]+90,steps=5); pg.mouse.up()
        x1=pg.locator("#about").bounding_box()["x"]; check("desktop: window drags by its title bar",abs((x1-x0)-120)<4,(x0,x1))
        pg.click("#about .l.close"); check("desktop: close hides window",pg.evaluate("document.getElementById('about').dataset.state")=="closed")
        pg.click(".mnav a[data-win-link=about]"); check("desktop: menu reopens window",pg.evaluate("document.getElementById('about').dataset.state")=="open")
        pg.click("#theme"); pg.click("[data-theme-set=light]"); check("theme: light",pg.evaluate("document.documentElement.dataset.theme")=="light" and pg.evaluate("localStorage.getItem('theme')")=="light")
        pg.wait_for_timeout(500); pg.screenshot(path=OUT+"/desktop-light.png")
        pg.click("#theme"); pg.click("[data-theme-set=system]"); check("theme: system (OS dark)",pg.evaluate("document.documentElement.dataset.theme")=="dark" and pg.evaluate("document.documentElement.dataset.themePref")=="system")
        pg.emulate_media(color_scheme="light"); pg.wait_for_timeout(700); check("theme: system follows OS change",pg.evaluate("document.documentElement.dataset.theme")=="light")
        pg.reload(); pg.wait_for_timeout(800); check("theme: saved preference survives reload",pg.evaluate("document.documentElement.dataset.themePref")=="system")
        pg.click("#lang"); pg.click("#lo-fr"); pg.wait_for_timeout(300)
        check("language switch (FR) retranslates windows",pg.evaluate("document.querySelector('#about .wtitle').textContent")=="à propos")
        n=pg.evaluate("document.querySelectorAll('#hist li time[datetime]').length"); check("music: 10 cards with date+time",n==10,n)
        check("music: cards link to individual tracks only",pg.evaluate("[...document.querySelectorAll('#hist a')].every(a=>/^https:\\/\\/open\\.spotify\\.com\\/track\\//.test(a.href))"))
        check("no forbidden links in DOM",pg.evaluate("![...document.querySelectorAll('a[href]')].some(a=>/github|instagram|tiktok/i.test(a.href))"))
        pg.screenshot(path=OUT+"/desktop-fr.png")
        check("desktop: no JS errors",not [e for e in errs if "Failed to load resource" not in e and "skinview3d" not in e],errs); b.close()
        # --- entry screen ---
        b,pg,errs=page(p,srv,1280,800,entered=False)
        check("entry: TAP TO ENTER visible, desktop locked",pg.is_visible(".entry-btn") and pg.evaluate("document.documentElement.dataset.entry")=="locked")
        pg.screenshot(path=OUT+"/entry-dark.png"); pg.click("#entry"); pg.wait_for_timeout(5500)
        check("entry: opens the desktop",pg.evaluate("document.documentElement.dataset.entry")=="open" and pg.evaluate("!document.getElementById('entry')"))
        check("entry: no JS errors",not [e for e in errs if "Failed to load resource" not in e],errs); b.close()
        # --- mobile: home list, full-screen panels, back ---
        for (w,h) in [(360,640),(390,844),(320,568)]:
            b,pg,errs=page(p,srv,w,h)
            check("mobile %dx%d: mode + home list"%(w,h),pg.evaluate("document.documentElement.dataset.mode")=="mobile" and pg.is_visible(".mlist"))
            check("mobile %dx%d: no panel open at start"%(w,h),pg.evaluate("[...document.querySelectorAll('.win')].every(w=>getComputedStyle(w).display==='none')"))
            r=pg.evaluate(OVER); check("mobile %dx%d: home no overflow"%(w,h),r["scrollW"]<=r["W"] and not r["over"],r)
            if w==390: pg.screenshot(path=OUT+"/mobile-home.png")
            for name in ["about","discord","music","minecraft"]:
                pg.click("#home [data-win-link=%s]"%name); pg.wait_for_timeout(450)
                geo=pg.evaluate("(()=>{const r=document.getElementById('%s').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),innerWidth,innerHeight]})()"%name)
                check("mobile %dx%d: %s panel is full screen"%(w,h,name),geo[0]==geo[2] and abs(geo[1]-geo[3])<=1,geo)
                r=pg.evaluate(OVER); check("mobile %dx%d: %s no horizontal overflow"%(w,h,name),r["scrollW"]<=r["W"] and not r["over"],r)
                if w==390: pg.screenshot(path=OUT+"/mobile-%s.png"%name)
                bk=pg.locator("#%s .wback"%name).bounding_box(); check("mobile: back button touch target >=44px (%s)"%name,bk["width"]>=44 and bk["height"]>=44,bk)
                pg.click("#%s .wback"%name); pg.wait_for_timeout(350)
                check("mobile: back returns to the list (%s)"%name,pg.evaluate("getComputedStyle(document.getElementById('%s')).display"%name)=="none")
            drag=pg.evaluate("document.querySelector('#about .wbar').style.cursor||getComputedStyle(document.querySelector('#about .wbar')).cursor")
            check("mobile %dx%d: no JS errors"%(w,h),not [e for e in errs if "Failed to load resource" not in e],errs); b.close()
        # --- mobile light + deep link ---
        b,pg,errs=page(p,srv,390,844,theme="light"); pg.goto("http://127.0.0.1:%d/index.html#music"%srv.server_address[1]); pg.wait_for_timeout(900)
        check("mobile: deep link #music opens the Music panel",pg.evaluate("document.getElementById('music').dataset.state")=="open")
        pg.screenshot(path=OUT+"/mobile-music-light.png"); b.close()
        # --- reduced motion ---
        b=p.chromium.launch(**({"executable_path":CHROME} if CHROME else {}),args=["--no-sandbox"]); ctx=b.new_context(viewport={"width":1280,"height":800},reduced_motion="reduce"); pg=ctx.new_page(); pg.add_init_script("sessionStorage.setItem('entered','1')")
        pg.route("**/*",lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort()); pg.goto("http://127.0.0.1:%d/index.html"%srv.server_address[1]); pg.wait_for_timeout(500)
        check("reduced motion: cursor/eq animations off",pg.evaluate("getComputedStyle(document.querySelector('.cur')).animationName")=="none"); b.close()
    print("\n%s"%("ALL OK" if not fails else "FAILED: %d"%len(fails))); sys.exit(1 if fails else 0)
main()
