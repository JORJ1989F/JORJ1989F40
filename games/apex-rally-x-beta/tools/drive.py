# drives whole stages with the game's own controls (steering, throttle, brake), start line to results page. drive.py <base> loc[:stage] ...
import sys, json, time, os
from playwright.sync_api import sync_playwright
ids='fin swe mon wal ken gre jap chl sar isl wva oh ri vt sd wy hi de dc gl aq nh wvi chs cln me ms mt ne pr mex por aus sco nor cro arg nzl mar can ita irl egy bra sui fra tha mtn usa ufl uaz uco uak uhi offr fan'.split(); base=sys.argv[1]
ARGS=os.environ.get('CHROME_ARGS','').split()+['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--mute-audio']
AP='''(max)=>{const A=__apex,w=A.world,I=A.input;let sim=window.__sim||0,stuck=window.__stuck||0,resets=window.__resets||0;const t0=performance.now();I.analog=true;if(window.__ci===undefined)window.__ci=w.startIdx;
 while(performance.now()-t0<max&&A.state!=='finished'&&A.state!=='results'&&sim<1500){const v=A.veh,i=window.__ci==null?w.globalNearest(v.pos.x,v.pos.z):w.nearestIdx(v.pos.x,v.pos.z,window.__ci,60);window.__ci=i;const sp=Math.abs(v.speed),L=Math.round(4+sp*.42);
  const j=Math.min(w.n-2,i+L),fx=v.fwdFlat.x,fz=v.fwdFlat.z,dx=w.X[j]-v.pos.x,dz=w.Z[j]-v.pos.z,d=Math.hypot(dx,dz)||1,cr=(fz*dx-fx*dz)/d,dt=(fx*dx+fz*dz)/d;let e=Math.atan2(cr,dt);
  let tgt=window.__cap||30;for(let k=i;k<Math.min(w.n-1,i+60);k+=2){let K=0;for(let m=-4;m<=4;m++)K+=w.K[Math.max(0,Math.min(w.n-1,k+m))];K=Math.abs(K/9);const vk=Math.sqrt((w.loc.mu||.8)*9.81*(window.__care||.42)/Math.max(.004,K));tgt=Math.min(tgt,Math.sqrt(vk*vk+2*2.6*Math.max(0,(k-i)*2-4)));}
  I.touch.slide=Math.max(-1,Math.min(1,e*2.6));I.touch.gas=sp<tgt;I.touch.brake=sp>tgt+2;A.advance(.05,false);sim+=.05;
  if(A.state==='race'&&sp<.8){stuck+=.05;if(stuck>5){A.resetCar(5);resets++;stuck=0;window.__ci=null}}else stuck=0;}
 window.__sim=sim;window.__stuck=stuck;window.__resets=resets;I.touch.slide=0;return [A.state,Math.round(sim),resets,window.__ci,w.finishIdx]}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),headless=True,args=ARGS); ok=0; n=0
    for a in sys.argv[2:]:
        l,_,stg=a.partition(':'); t0=time.time(); c=b.new_context(viewport={'width':480,'height':270}); st=dict(defv=3,weakSet=1,liteCars=False,renderer='webgl',car=0,stage=int(stg or 0),loc=ids.index(l),quality='low',gfxo={'px':.13},autoRes=False)
        c.add_init_script("try{localStorage.setItem('apexrallyxbeta.settings',JSON.stringify(%s));for(const k of['asked','noask'])localStorage.setItem('apexrallyxbeta.'+k,'true');localStorage.setItem('apexrallyxbeta.lastq','\"low\"')}catch(e){}"%json.dumps(st)); c.add_init_script("{window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),4000);}")
        g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' else None); g.on('response',lambda r:er.append('%d %s'%(r.status,r.url)) if r.status>=400 else None); n+=1
        try:
            g.goto(base,wait_until='commit'); g.wait_for_function('window.__apex&&__apex.state==="menu"',timeout=120000); g.evaluate('window.__cap=%s;window.__care=%s;'%(os.environ.get('CAP','30'),os.environ.get('CARE','.42'))+'__apex.titleGo();__apex.startRace();__apex.advance(3.3,false)'); r=None
            for k in range(60):
                r=g.evaluate(AP,4000)
                if r[0] in('finished','results') or r[1]>=1500 or time.time()-t0>240: break
            g.evaluate('__apex.input.touch.gas=__apex.input.touch.brake=false;__apex.advance(3,false)'); g.wait_for_timeout(3500); g.evaluate('__apex.advance(.1,false)'); res=g.evaluate("[!document.getElementById('results').hidden,document.getElementById('resTime').textContent,document.getElementById('resTitle').textContent,Object.keys(localStorage).filter(k=>/best/.test(k)).length]"); ok+=bool(res[0])
            print(a,'FINISHED' if res[0] else 'NOT FINISHED',r,res,'%.0fs'%(time.time()-t0),er[:3],flush=True)
        except Exception as e: print(a,'FAIL',str(e)[:200],er[:3],flush=True)
        c.close()
    print('finished %d of %d'%(ok,n)); b.close()
