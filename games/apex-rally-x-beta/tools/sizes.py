# what each level downloads before the first stage can be driven: every response, text counted as gzip (GitHub Pages sends it so)
import sys, json, gzip, time, os
from playwright.sync_api import sync_playwright
U='http://localhost:8102/games/apex-rally-x-beta/index.html'; out={}; det={}
ARGS=os.environ.get('CHROME_ARGS','').split()+['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--mute-audio']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),headless=True,args=ARGS)
    for key,q in (sys.argv[1:] and [(a[0],a[2:]) for a in sys.argv[1:]]) or [('q','low'),('m','medium'),('h','high'),('u','ultra')]:
        t=time.time(); c=b.new_context(viewport={'width':480,'height':270}); st=dict(defv=3,weakSet=1,renderer='webgl',car=0,stage=0,loc=0,quality=q,liteCars=False,gfxo={'px':0.13,'aa':'off'} if q!='low' else {'px':0.13})
        c.add_init_script("try{localStorage.setItem('apexrallyxbeta.settings',JSON.stringify(%s));for(const k of['asked','noask'])localStorage.setItem('apexrallyxbeta.'+k,'true');localStorage.setItem('apexrallyxbeta.lastq',JSON.stringify('%s'))}catch(e){}"%(json.dumps(st),q)); c.add_init_script("{const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),4000);}")
        g=c.new_page(); seen={}
        def on(r):
            try:
                u=r.url.split('?')[0]
                if u in seen or r.status!=200: return
                n=int(r.headers.get('content-length') or 0); seen[u]=n
            except Exception as e: pass
        g.on('response',on); err=[]; g.on('pageerror',lambda e:err.append(str(e)[:200]))
        g.goto(U,wait_until='commit')
        try: g.wait_for_function('window.__apex && __apex.state==="menu"',timeout=170000)
        except Exception as e: print(q,'timeout',err)
        root='/home/claude/jorj1989f21/games/apex-rally-x-beta/'; tot=0; parts={}
        for u,n in seen.items():
            f=u.split('/games/')[1]; path='/home/claude/jorj1989f21/games/'+f; path=path+'index.html' if path.endswith('/') else path
            if path.rsplit('.',1)[-1] in('js','json','css','html','webmanifest','svg') and os.path.exists(path): n=len(gzip.compress(open(path,'rb').read(),6))
            elif os.path.exists(path): n=os.path.getsize(path)
            tot+=n; k=f.replace('apex-rally-x-beta/','').split('/')[0]; parts[k]=parts.get(k,0)+n
        out[key]=round(tot/1e6,1); det[q]={k:round(v/1e6,2) for k,v in parts.items()}; print(q,out[key],'MB',len(seen),'files',det[q],'boot %.0fs'%(time.time()-t),err[:2],flush=True); c.close()
    b.close()
print(json.dumps(out))
