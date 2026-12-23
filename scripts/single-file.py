"""Bundle the static export (out/) into ONE self-contained index.html.

usage: python3 single.py OUT_DIR DEST_HTML [music.mp3]
       HERO_PHOTOS=038,042 python3 single.py ...   (full-size photos to keep sharper)

- the first page (a golden gate, HTML and CSS only) comes first and is on the screen after the
  first few hundred KB: its picture is right there, its one font is in <head>, all others follow
- all JS inline at the end of <body>
- photos re-encoded to WebP and appended as two data maps, together with /art/* and /icons/*:
  first what the opening needs, then the rest; images are filled in as they arrive (no requests)
- Next's runtime preloads of already-inlined files are neutralised (no 404s)
- optional mp3 embedded as /music.mp3; without one, a music.mp3 next to the page is used
"""
import base64, io, json, os, re, sys
from PIL import Image

OUT, DEST = sys.argv[1], sys.argv[2]
MUSIC = sys.argv[3] if len(sys.argv) > 3 else None


def data_uri(raw, mime):
    return f"data:{mime};base64," + base64.b64encode(raw).decode()


def read(p, mode="rb"):
    with open(p, mode) as f:
        return f.read()


html = read(os.path.join(OUT, "index.html"), "r")
inlined = set()

# ── CSS (+ fonts) ────────────────────────────────────────────────
def css_inline(m):
    href = m.group(1)
    inlined.add(href.split("?")[0])
    p = os.path.join(OUT, href.lstrip("/"))
    css = read(p, "r")
    base = os.path.dirname(p)

    def font(u):
        fp = os.path.normpath(os.path.join(base, u.group(1)))
        inlined.add("/" + os.path.relpath(fp, OUT).replace(os.sep, "/"))
        return "url(" + data_uri(read(fp), "font/woff2") + ")"

    return "<style>" + re.sub(r"url\(([^)]+\.woff2)\)", font, css) + "</style>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*/>', css_inline, html)

# ── fonts: only the handwriting of the first page may hold it up ──
FACE = re.compile(r"@font-face\s*\{[^}]*\}")
soon, late = [], []

def face(m):
    f = m.group(0)
    if "data:font" not in f:  # a fallback made from a font the device already has
        return f
    latin = re.search(r"unicode-range:\s*U\+(\?\?|0000-00FF)", f, re.I) is not None
    if "Kalam" in f and latin and re.search(r"font-weight:\s*400", f):
        return f
    (soon if latin or "Jakarta" in f else late).append(f)
    return ""

html = re.sub(r"<style>.*?</style>", lambda m: FACE.sub(face, m.group(0)), html, flags=re.S)
for m in re.finditer(r'<link rel="preload" href="([^"]+)"', html):
    inlined.add(m.group(1).split("?")[0])
html = re.sub(r'<link rel="preload"[^>]*/>', "", html)

# ── favicon ─────────────────────────────────────────────────────
def icon(m):
    p = os.path.join(OUT, m.group(1).split("?")[0].lstrip("/"))
    mime = "image/svg+xml" if p.endswith(".svg") else "image/x-icon"
    return f'<link rel="icon" href="{data_uri(read(p), mime)}" type="{mime}"/>'

html = re.sub(r'<link rel="icon" href="([^"]+)"[^>]*/>', icon, html)

# ── JS: inline every script, move them to the end of <body> ─────
moved = []

def js_take(m):
    src = m.group(1)
    if m.group(2):  # legacy nomodule polyfill: not needed
        return ""
    inlined.add(src.split("?")[0])
    code = read(os.path.join(OUT, src.lstrip("/")), "r")
    code = code.replace("</script", "<\\/script").replace("document.currentScript", "window.__CS")
    fake = "window.__CS={src:new URL(%s,location.href).href,getAttribute:function(){return %s}};" % (json.dumps(src), json.dumps(src))
    moved.append("<script>" + fake + "</script><script>" + code + "</script>")
    return ""

head_end = html.index("</head>")
head, rest = html[:head_end], html[head_end:]
# scripts that live in <head> (external chunks + the bootstrap) move to the end of the body
def head_script(m):
    tag = m.group(0)
    s = re.match(r'<script src="([^"]+)"( noModule="")?[^>]*></script>', tag)
    if s:
        return js_take(s)
    moved.append(tag)
    return ""

head = re.sub(r"<script\b[^>]*>.*?</script>", head_script, head, flags=re.S)
rest = re.sub(r'<script src="([^"]+)"( noModule="")?[^>]*></script>', js_take, rest)
html = head + rest

# ── photos ──────────────────────────────────────────────────────
HERO = set(os.environ.get("HERO_PHOTOS", "").split(","))  # e.g. "038,042": kept sharper

def size_for(key):
    """longest side and WebP quality for one photo, by where the site uses it"""
    name = os.path.splitext(os.path.basename(key))[0]
    if "mosaic" in key:
        return 240, 72
    if "/thumbs/" in key:
        return 440, 72
    if "/full/" in key:
        return (1800, 80) if name in HERO else (1100, 74)
    return 1300, 80

assets = {}
pdir = os.path.join(OUT, "photos")
for root, _, files in os.walk(pdir):
    for fn in sorted(files):
        if not fn.lower().endswith(".jpg"):
            continue
        full = os.path.join(root, fn)
        key = "/" + os.path.relpath(full, OUT).replace(os.sep, "/")
        if "/depth/" in key:  # tiny already, and every grey in them counts
            assets[key] = data_uri(read(full), "image/jpeg")
            continue
        im = Image.open(full).convert("RGB")
        side, q = size_for(key)
        im.thumbnail((side, side), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        assets[key] = data_uri(buf.getvalue(), "image/webp")
# pictures that belong to the design stay exactly as they are
for folder, mime in (("art", "image/webp"), ("icons", "image/png")):
    top = os.path.join(OUT, folder)
    for d, _, files in os.walk(top):
        for fn in sorted(files):
            path = os.path.join(d, fn)
            assets["/" + os.path.relpath(path, OUT).replace(os.sep, "/")] = data_uri(read(path), mime)
if MUSIC:
    assets["/music.mp3"] = data_uri(read(MUSIC), "audio/mpeg")

# the gate of the first page is in the page itself; the drawing takes it from there, so it travels only once
GATE = "/art/heaven/gate.webp"
gate = GATE in assets and f' src="{GATE}"' in html
if gate:
    html = html.replace(f' src="{GATE}"', f' src="{assets.pop(GATE)}"', 1)

# keep the browser's preload scanner from requesting pictures before the map arrives
html = re.sub(r' src="(/(?:photos|art|icons)/)', r' data-psrc="\1', html)

# ── the shim: first thing in <head> ─────────────────────────────
SHIM = r"""<script>(function(){
var INL=new Set(%(inl)s),HAS_MUSIC=%(music)s,P={},DONE=false,WAIT={},pend=[],READY;
/* code that loads photos itself (WebGL textures) waits for this, then asks for the embedded copy */
window.__assetsReady=new Promise(function(r){READY=r;});
window.__asset=function(u){return P[u]||u;};
/* one picture: as soon as it is there */
window.__assetFor=function(u){return P[u]||DONE?Promise.resolve(P[u]||u):new Promise(function(r){(WAIT[u]=WAIT[u]||[]).push(r);});};
var RE=/url\((["']?)(\/(?:photos|art|icons)\/[^"')]+)\1\)/;
/* 1. Next re-requests files that are already inline in this page: answer them locally */
function neuter(n){if(!n||n.nodeType!==1)return;var t=n.tagName;if(t!=='LINK'&&t!=='SCRIPT')return;
var a=t==='LINK'?'href':'src',v=n.getAttribute(a);if(!v)return;var i=v.indexOf('/_next/static/');if(i<0)return;
var p=v.slice(i).split('?')[0];if(!INL.has(p))return;
if(t==='LINK'&&n.getAttribute('rel')==='preload'){setTimeout(function(){n.dispatchEvent(new Event('load'));},0);return 1;}
n.setAttribute(a,/\.css$/.test(p)?'data:text/css,':/\.js$/.test(p)?'data:text/javascript,':'data:,');}
['appendChild','insertBefore'].forEach(function(m){var o=Node.prototype[m];Node.prototype[m]=function(n){if(neuter(n)===1)return n;return o.apply(this,arguments);};});
var of=window.fetch;window.fetch=function(u){var s=typeof u==='string'?u:(u&&u.url)||String(u);
if(HAS_MUSIC&&/\/music\.mp3(\?|$)/.test(s))return Promise.resolve(new Response(null,{status:200,headers:{'content-type':'audio/mpeg'}}));
return of.apply(this,arguments);};
/* 2. photos (and the song) arrive as one map at the very end; fill them in when it lands */
function asset(v){return v&&(/^\/(photos|art|icons)\//.test(v)||(HAS_MUSIC&&v==='/music.mp3'));}
function fix(el){if(!el||el.nodeType!==1)return;
var s=el.getAttribute('src')||el.getAttribute('data-psrc');
if(asset(s)){if(P[s]||DONE){var d=P[s]||s;if(el.getAttribute('src')!==d)el.setAttribute('src',d);el.removeAttribute('data-psrc');}
else{if(el.hasAttribute('src'))el.removeAttribute('src');if(el.getAttribute('data-psrc')!==s)el.setAttribute('data-psrc',s);pend.push(el);}}
var k=el.getAttribute('data-pbg');var st=el.getAttribute('style');var m=st&&RE.exec(st);if(m)k=m[2];
if(k){if(P[k]||DONE){el.style.backgroundImage=P[k]?'url("'+P[k]+'")':'';el.removeAttribute('data-pbg');}
else if(m){el.setAttribute('data-pbg',k);el.style.backgroundImage='none';pend.push(el);}}}
function all(r){fix(r);if(r.querySelectorAll){var l=r.querySelectorAll('[src^="/photos/"],[src^="/art/"],[src^="/icons/"],[src="/music.mp3"],[data-psrc],[data-pbg],[style*="/photos/"]');for(var i=0;i<l.length;i++)fix(l[i]);}}
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var m=ms[i];if(m.type==='attributes')fix(m.target);else for(var j=0;j<m.addedNodes.length;j++)all(m.addedNodes[j]);}})
.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','style']});
window.__assets=function(map,more){for(var k in map)P[k]=map[k];DONE=!more;
for(var u in WAIT)if(P[u]||DONE){WAIT[u].forEach(function(r){r(P[u]||u);});delete WAIT[u];}
var l=pend;pend=[];for(var i=0;i<l.length;i++)fix(l[i]);all(document.documentElement);if(DONE)READY();};
})();</script>""" % {"inl": json.dumps(sorted(inlined)), "music": "true" if MUSIC else "false"}

html = re.sub(r"(<head[^>]*>)", lambda m: m.group(1) + SHIM, html, count=1)

# chunks first, runtime last: every chunk is registered before the runtime looks for it
moved.sort(key=lambda t: "turbopack-" in t[:200] or "/turbopack-" in t[:400])
FIRST = lambda k: k.startswith("/art/heaven/") or k == "/photos/full/014.jpg"
first = {k: v for k, v in assets.items() if FIRST(k)}
rest_ = {k: v for k, v in assets.items() if not FIRST(k)}
tail = "<style>" + "".join(soon) + "</style>" + "".join(moved)
here = f"{json.dumps(GATE)}:(document.querySelector('#dawn img')||{{}}).src" if gate else ""
tail += "<script>window.__assets(Object.assign({" + here + "}," + json.dumps(first) + "),1);</script>"
tail += "<script>window.__assets(" + json.dumps(rest_) + ");</script><style>" + "".join(late) + "</style>"
html = html.replace("</body>", tail + "</body>", 1)

with open(DEST, "w", encoding="utf-8") as f:
    f.write(html)

left = re.findall(r'(?:src|href)="/_next[^"]*"', html)
at = html.index("</p></div>", html.index('id="dawn"')) if 'id="dawn"' in html else html.index("<body")
print(f"first page after {at/1e3:.0f} KB · opening after {html.index('window.__assets(', at)/1e6:.2f} MB + {sum(map(len, first.values()))/1e6:.2f} MB")
print(f"written {DEST}: {os.path.getsize(DEST)/1e6:.2f} MB · assets {len(assets)} · inlined {len(inlined)} · leftover {left[:3]}")
