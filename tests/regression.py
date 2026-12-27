"""MINDMESH browser regression tests.

    pip install playwright && playwright install chromium
    python tests/regression.py

The project is served from a subdirectory, as GitHub Pages does. Output files go to a temporary folder.
"""
import json, os, pathlib, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
WORK = pathlib.Path(tempfile.mkdtemp(prefix='mindmesh-'))
shutil.copytree(ROOT, WORK/'site'/'MINDMESH', ignore=shutil.ignore_patterns('tests'))
os.chdir(WORK)
srv = subprocess.Popen([sys.executable,'-m','http.server','8765','-d',str(WORK/'site')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(1); URL='http://localhost:8765/MINDMESH/'
errors=[]; res=[]
def ok(name,cond,extra=''):
    res.append(cond); print(('PASS ' if cond else 'FAIL ')+name, extra)
def watch(p):
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m: m.type in('error','warning') and errors.append(m.text))
    p.on('response',lambda r: r.status>=400 and errors.append(f'{r.status} {r.url}'))
E=lambda s:p.evaluate(s)
count=lambda: E('[MM.state.data.notes.length, MM.state.data.connections.length]')
def pos(i): 
    b=p.locator('#network').bounding_box(); s=E(f'MM.network.screenOf("{i}")'); return b['x']+s[0], b['y']+s[1]
def wait(t=500): p.wait_for_timeout(t)
with sync_playwright() as pw:
    br=pw.chromium.launch(); ctx=br.new_context(viewport={'width':1440,'height':900},accept_downloads=True); p=ctx.new_page(); watch(p)
    p.goto(URL); wait(2900); p.screenshot(path='intro.png'); ok('startup shown',p.locator('#intro').is_visible())
    wait(1800); ok('startup ends',not p.locator('#intro').is_visible())
    ok('first launch demo',count()[0]>=25,count()); p.screenshot(path='main.png')
    p.reload(); wait(900); ok('intro remembered',not p.locator('#intro').is_visible())
    n0=count()
    p.keyboard.press('n'); wait(300); p.locator('dialog.editor button.primary').click(); ok('empty title rejected',p.locator('dialog .error').is_visible() and count()==n0)
    p.fill('[name=title]','Zeta <img src=x onerror=alert(1)>'); p.fill('[name=content]','**bold** <script>x()</script> [a](javascript:alert(1))')
    p.fill('#f-tag','web,browser'); p.keyboard.press('Enter'); p.locator('dialog .checks input[value=demo-html]').check(); p.locator('dialog.editor button.primary').click(); wait(1500)
    nid=E('MM.state.selected'); ok('create',count()==[n0[0]+1,n0[1]+1],count())
    ok('safe render',p.locator('#inspector img, #inspector script, #inspector a').count()==0)
    p.screenshot(path='inspector.png')
    p.locator('#inspector [data-action=edit]').click(); p.fill('[name=title]','Zeta'); p.locator('dialog.editor button.primary').click(); wait(400); ok('edit',E(f'MM.store.note("{nid}").title')=='Zeta')
    p.locator('#inspector [data-action=duplicate]').click(); wait(300); dup=E('MM.state.selected'); ok('duplicate',dup!=nid and count()[0]==n0[0]+2)
    p.locator('#inspector [data-action=delete]').click(); p.locator('dialog [data-ok]').click(); wait(500); ok('delete',count()==[n0[0]+1,n0[1]+1])
    p.keyboard.press('Control+z'); wait(200); ok('undo',count()[0]==n0[0]+2); p.keyboard.press('Control+Shift+Z'); wait(200); ok('redo',count()[0]==n0[0]+1)
    E('MM.app.select(null)'); p.keyboard.press('0'); wait(900)
    before=E('[MM.store.note("demo-html").x, MM.store.note("demo-html").y]'); x,y=pos('demo-html'); p.mouse.move(x,y); p.mouse.down(); p.mouse.move(x+60,y+40,steps=5); p.mouse.up(); wait(300)
    ok('drag',E('MM.store.note("demo-html").x')!=before[0])
    c0=count()[1]; a=pos('demo-git'); b=pos('demo-feyn'); p.keyboard.down('Shift'); p.mouse.move(*a); p.mouse.down(); p.mouse.move(*b,steps=8); p.mouse.up(); p.keyboard.up('Shift'); wait(300); ok('connect by drag',count()[1]==c0+1)
    E('MM.app.select("demo-git")'); wait(300); p.locator('[data-action=disconnect][data-b=demo-feyn]').click(); p.locator('dialog [data-ok]').click(); wait(400); ok('disconnect',count()[1]==c0)
    z=E('MM.network.camera.z'); p.keyboard.press('+'); wait(100); ok('zoom',E('MM.network.camera.z')>z)
    cx=E('MM.network.camera.x'); p.mouse.move(400,200); p.mouse.down(); p.mouse.move(500,260,steps=4); p.mouse.up(); ok('pan',E('MM.network.camera.x')!=cx)
    E('MM.app.select(null)'); p.keyboard.press('Control+k'); wait(200); p.keyboard.type('recurs'); wait(300); p.screenshot(path='search.png'); ok('search results',p.locator('#search-list mark').count()>0); p.keyboard.press('Enter'); wait(1200); ok('search opens',E('MM.state.selected')=='demo-rec')
    p.keyboard.press('f'); wait(900); ok('focus',p.locator('#focus-bar').is_visible()); p.screenshot(path='focus.png'); p.locator('[data-action=deep]').click(); wait(900); ok('deep focus',E('MM.state.focus')=='deep'); p.keyboard.press('Escape'); wait(500); ok('exit focus',E('MM.state.focus') is None)
    E('MM.app.select(null)')
    p.locator('[data-action=arrange]').click(); wait(1500); p.screenshot(path='arranged.png'); p.keyboard.press('Control+z'); wait(400)
    p.locator('#sidebar [data-view=paths]').click(); wait(300); p.locator('#path-demo-path-web [data-change=path-done]').first.check(); wait(300); ok('path progress',p.locator('#path-demo-path-web .row strong').first.inner_text()=='17%')
    p.locator('#path-demo-path-web [data-action=path-move][data-d="1"]').first.click(); wait(200); ok('path reorder',E('MM.state.data.paths.find(x=>x.id=="demo-path-web").items[0].noteId')=='demo-css')
    p.screenshot(path='paths.png'); p.locator('[data-action=new-path]').click(); p.fill('dialog [name=name]','Mine'); p.locator('dialog button.primary').click(); wait(400); ok('new path',E('MM.state.data.paths.length')==3)
    p.locator('#sidebar [data-view=analytics]').click(); wait(1200); ok('analytics live',p.locator('.stat strong').first.inner_text()==str(count()[0])); p.screenshot(path='analytics.png')
    p.locator('#sidebar [data-view=discover]').click(); wait(300); p.screenshot(path='discover.png'); c=count()[1]; p.locator('#page [data-action=connect]').first.click(); wait(300); ok('suggestion connect',count()[1]==c+1)
    p.locator('[data-action=surprise]').click(); wait(1500); ok('surprise',E('MM.state.view')=='universe' and E('!!MM.state.selected'))
    E('MM.app.select(null)'); p.locator('#sidebar [data-view=notes]').click(); wait(300); p.fill('#lib-q','zeta'); wait(400); ok('library search',p.locator('.card').count()==1); p.fill('#lib-q',''); p.select_option('[data-key=status]','Mastered'); wait(200); ok('filter',0<p.locator('.card').count()<count()[0]); p.select_option('[data-key=status]',''); p.locator('[data-action=lib-layout]').click(); wait(200); p.screenshot(path='notes.png')
    p.locator('[data-action=read]').first.click(); wait(300); p.keyboard.press('Escape'); wait(300); ok('reader closes',p.locator('dialog').count()==0)
    p.locator('#sidebar [data-action=new-collection]').click(); p.fill('dialog [name=name]','Ideas'); p.locator('dialog button.primary').click(); wait(400); ok('collection create+switch',E('MM.state.prefs.collection')!='all')
    p.locator('[data-action=collection][data-id=demo-col-cs]').click(); wait(300); ok('collection switch',p.locator('#view-sub').inner_text()=='Computer Science'); E('MM.app.setCollection("all")')
    snap=count(); theme=None
    p.locator('#sidebar [data-view=settings]').click(); wait(300)
    for t in ['electric','violet','light']:
        p.locator(f'[data-action=theme][data-id={t}]').click(); wait(150)
    p.screenshot(path='settings_light.png'); wait(600); p.reload(); wait(900)
    ok('refresh persistence',count()==snap,(count(),snap)); ok('theme persists',E('document.documentElement.dataset.theme')=='light')
    E('MM.app.go("universe")'); wait(500); p.screenshot(path='light.png')
    E('MM.app.go("settings")')
    p.locator('[data-action=theme][data-id=midnight]').click()
    for k in ['connectionAnim','particles','reducedMotion','labels']:
        p.locator(f'[data-key={k}]').click(); p.locator(f'[data-key={k}]').click()
    with p.expect_download() as d: p.locator('#page [data-action=export-all]').click()
    d.value.save_as('backup.json'); ok('export',len(json.load(open('backup.json'))['data']['notes'])==snap[0])
    p.locator('[data-action=empty-workspace]').click(); p.locator('dialog [data-ok]').click(); wait(900); ok('empty workspace',count()==[0,0]); p.screenshot(path='empty.png')
    for v in ['notes','paths','discover','analytics','settings','universe']: E(f'MM.app.go("{v}")'); wait(100)
    p.reload(); wait(900); ok('empty persists (no demo reload)',count()==[0,0])
    p.set_input_files('#import-file','backup.json'); wait(400); p.locator('dialog [data-mode=merge]').click(); wait(800); ok('import merge',count()==snap,count())
    p.set_input_files('#import-file','backup.json'); wait(400); p.locator('dialog [data-mode=replace]').click(); p.locator('dialog [data-ok]').click(); wait(800); ok('import replace',count()==snap)
    for i,bad in enumerate(['not json','{"a":1}','{"app":"mindmesh","data":{"notes":"x"}}']):
        open('bad.json','w').write(bad); p.set_input_files('#import-file','bad.json'); wait(300); ok(f'invalid import {i}',p.locator('dialog').count()==0 and count()==snap and p.locator('.toast.error').count()>0)
    E('MM.app.go("settings")'); p.locator('[data-action=clear-demo]').click(); p.locator('dialog [data-ok]').click(); wait(500); ok('clear demo keeps own',count()[0]==1,count())
    p.locator('#page [data-action=load-demo]').click(); wait(500); ok('load demo keeps own',count()[0]==snap[0] and E(f'!!MM.store.note("{nid}")'))
    E('MM.app.go("settings")'); p.locator('[data-action=replay-intro]').click(); wait(500); ok('replay intro',p.locator('#intro').is_visible()); p.locator('#skip-intro').click(); wait(800); ok('skip',not p.locator('#intro').is_visible())
    E('MM.app.go("universe")'); p.keyboard.press('?'); wait(300); ok('help',p.locator('dialog').count()==1); p.keyboard.press('Escape'); wait(300)
    # 100+ nodes
    E('MM.store.commit(d=>{for(let i=0;i<110;i++){d.notes.push({...d.notes[0],id:"bulk"+i,title:"Bulk "+i,x:(i%12)*120,y:Math.floor(i/12)*120,tags:[]})}})'); wait(500)
    fps=E('new Promise(r=>{let n=0,t=performance.now();(function f(){MM.network.request();n++; performance.now()-t<2000?requestAnimationFrame(f):r(n/2)})()})'); ok('140 nodes responsive',fps>30,f'{fps} fps headless')
    ctx.close()
    # mobile
    ctx=br.new_context(viewport={'width':375,'height':740},is_mobile=True,has_touch=True,reduced_motion='reduce'); p=ctx.new_page(); watch(p)
    p.goto(URL); wait(1200); ok('reduced motion skips intro',not p.locator('#intro').is_visible())
    over=lambda: E('[...document.querySelectorAll("#topbar>*, .view-controls")].filter(e=>e.offsetParent&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.outerHTML.slice(0,60))')
    ok('mobile no overflow',not over(),over()); p.screenshot(path='m_main.png')
    cdp=ctx.new_cdp_session(p); z=E('MM.network.camera.z')
    T=lambda t,pts: cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    T('touchStart',[(150,300),(220,300)]); T('touchMove',[(100,300),(270,300)]); T('touchEnd',[]); wait(300); ok('pinch zoom',E('MM.network.camera.z')>z)
    E('MM.network.fit()'); wait(300); p.touchscreen.tap(*pos('demo-js')); wait(500); ok('tap select',E('MM.state.selected')=='demo-js'); p.screenshot(path='m_sheet.png')
    p.locator('#inspector [data-action=edit]').tap(); wait(300); p.screenshot(path='m_editor.png'); p.locator('dialog [data-cancel]').first.tap(); wait(300)
    p.locator('.menu-btn').tap(); wait(300); p.screenshot(path='m_menu.png'); p.locator('#sidebar [data-view=analytics]').tap(); wait(500); ok('mobile nav',E('MM.state.view')=='analytics' and E('document.querySelector("#page").scrollWidth<=375'))
    ctx.close()
    # storage blocked
    ctx=br.new_context(); ctx.add_init_script('Object.defineProperty(window,"indexedDB",{get(){throw new Error("blocked")}})'); p=ctx.new_page(); 
    p.goto(URL); wait(5500); ok('no-IDB fallback warns',p.locator('#storage-warning').is_visible() and count()[0]>=25)
    # ---------- release checks ----------
    def fresh(**kw):
        c = br.new_context(viewport=kw.pop('viewport', {'width':1440,'height':900}), **kw); q = c.new_page(); watch(q)
        q.goto(URL); q.wait_for_timeout(500); q.keyboard.press('Escape'); q.evaluate('document.querySelector("#intro").hidden=true'); q.wait_for_timeout(300)
        return c, q
    ctx, p = fresh(); t0 = time.time(); p.evaluate('MM.app.intro(true)'); p.wait_for_selector('#intro', state='hidden', timeout=6000)
    took = time.time() - t0; ok('intro under 4.2 s including fade', took < 4.2, f'{took:.2f}s')

    E('MM.app.select("demo-html")'); E('MM.app.focus("demo-html","deep")'); wait(600)
    two = E('[...MM.links.hops("demo-html",2).keys()].length'); one = E('MM.links.neighbors("demo-html").length+1'); ok('deep focus reaches second hop', two > one, f'{one} -> {two}')
    p.locator('[data-action=depth][data-d="3"]').click(); wait(500); ok('deep focus depth control', E('MM.state.depth') == 3 and p.locator('.legend').is_visible())
    p.locator('[data-action=exit-focus]').click(); wait(500)

    p.locator('#inspector [data-action=link-mode]').click(); ok('inspector connect button', p.locator('#link-hint').is_visible()); p.keyboard.press('Escape')

    p.locator('#inspector [data-action=edit]').click(); wait(200); p.fill('[name=title]', 'Changed'); ok('unsaved marker', p.locator('.dirty').inner_text() == 'Unsaved changes')
    p.keyboard.press('Escape'); wait(300); ok('discard is confirmed', p.locator('dialog').count() == 2)
    p.locator('dialog [data-close]').last.click(); wait(300); ok('cancelled discard keeps text', p.input_value('[name=title]') == 'Changed')
    E('MM.store.commit(d=>{const n=d.notes.find(n=>n.id==="demo-html"); n.title="Elsewhere"; n.updatedAt=Date.now()+1})')
    p.locator('dialog.editor button.primary').click(); wait(300); ok('edit conflict is reported', 'Edit conflict' in p.locator('dialog').last.inner_text())
    p.locator('dialog [data-close]').last.click(); wait(300); p.locator('dialog.editor [data-cancel]').first.click(); p.locator('dialog [data-ok]').click(); wait(500)

    n = count()[0]; p.keyboard.press('n'); wait(200); p.fill('[name=title]', 'Once')
    p.keyboard.press('Enter'); p.keyboard.press('Enter'); wait(600); ok('double Enter creates one note', count()[0] == n + 1, count())
    p.reload(); wait(900); ok('reload straight after saving keeps note', count()[0] == n + 1)

    E('MM.app.go("settings")'); before = count(); p.locator('[data-action=empty-workspace]').click(); p.locator('dialog [data-ok]').click(); wait(700)
    p.reload(); wait(800); E('MM.app.go("settings")'); p.locator('[data-action=restore-safety]').click(); p.locator('dialog [data-ok]').click(); wait(800)
    ok('safety backup restores after reload', count() == before, (before, count()))

    open('col.json','w').write(json.dumps({'app':'mindmesh','version':1,'scope':'collection','data':{'notes':[{'id':'z1','title':'Z'}],'connections':[],'collections':[],'paths':[]}}))
    p.set_input_files('#import-file', 'col.json'); wait(300); ok('collection file warns before replace', 'single collection' in p.locator('dialog').inner_text()); p.locator('dialog [data-close]').click(); wait(300)
    for name, body in [('truncated', '{"app":"mindmesh","data":{"notes":[{"id":'), ('binary', '\x00\x01\x02'), ('newer', '{"app":"mindmesh","version":9,"data":{"notes":[]}}')]:
        open('bad.json','w').write(body); p.set_input_files('#import-file', 'bad.json'); wait(250); ok(f'rejects {name} file', p.locator('dialog').count() == 0 and count() == before)
    hostile = {'app':'mindmesh','version':1,'data':{'notes':[{'id':'h1','title':'<img src=x onerror="window.pwned=1">','content':'<script>window.pwned=1</script>','tags':['<b>'],'category':'"><img src=x onerror="window.pwned=1">','color':'red;}'},
        {'id':'h1','title':'duplicate id'}, {'id':'bad id!','title':'x'}, {'id':'h2'}],'connections':[{'id':'c1','a':'h1','b':'missing'}],'collections':[],'paths':[]}}
    open('hostile.json','w').write(json.dumps(hostile)); p.set_input_files('#import-file', 'hostile.json'); wait(300)
    p.locator('dialog [data-mode=merge]').click(); wait(600)
    for v in ['notes','discover','analytics','universe']: E(f'MM.app.go("{v}")'); wait(100)
    E('MM.app.openNote("h1")'); wait(500); ok('imported markup never executes', E('window.pwned===undefined') and count()[0] == before[0] + 1 and count()[1] == before[1])

    q = ctx.new_page(); watch(q); q.goto(URL); q.wait_for_timeout(900)
    E('MM.app.setCollection("demo-col-cs")'); m = q.evaluate('MM.state.data.notes.length')
    q.evaluate('MM.store.commit(d=>d.notes.push({...d.notes[0],id:"tab2",title:"From tab two",tags:[]}))'); wait(1200)
    ok('other tab changes arrive', E('!!MM.store.note("tab2")')); ok('other tab does not switch my collection', E('MM.state.prefs.collection') == 'demo-col-cs')
    E('MM.store.commit(d=>d.notes.push({...d.notes[0],id:"tab1",title:"From tab one",tags:[]}))'); wait(1200)
    ok('both tabs keep both notes', q.evaluate('!!MM.store.note("tab1") && !!MM.store.note("tab2") && MM.state.data.notes.length') == m + 2); q.close()

    E('MM.app.setCollection("all")'); E('MM.app.go("universe")'); wait(300); E('MM.app.select(null)')
    p.locator('#network').focus(); p.keyboard.press('ArrowRight'); wait(300); ok('arrow keys select a node', E('!!MM.state.selected'))
    a = E('MM.state.selected'); p.keyboard.press('ArrowRight'); p.keyboard.press('ArrowDown'); wait(300); ok('arrow keys move between nodes', E('MM.state.selected') != a)
    E('MM.app.go("settings")'); p.locator('[data-key=lowEffects]').click(); wait(500); p.reload(); wait(900)
    ok('low-effects persists and caps resolution', E('MM.state.prefs.lowEffects && document.querySelector("#network").width <= document.querySelector("#network").clientWidth + 1'))
    E('document.querySelector("[data-action=arrange]").click()'); p.wait_for_function('!MM.network.isArranging()'); wait(300)
    gap = E('(()=>{const n=MM.state.data.notes;let m=1e9;for(let i=0;i<n.length;i++)for(let j=i+1;j<n.length;j++)m=Math.min(m,Math.hypot(n[i].x-n[j].x,n[i].y-n[j].y));return m})()')
    ok('arrange leaves no overlapping nodes', gap > 80, f'closest pair {gap:.0f}px')
    ctx.close()

    # data survives a full browser restart
    profile = str(WORK/'profile')
    for round_ in (1, 2):
        c = pw.chromium.launch_persistent_context(profile); q = c.new_page(); q.goto(URL); q.wait_for_timeout(900)
        if round_ == 1: q.evaluate('MM.store.commit(d=>d.notes.push({...d.notes[0],id:"restart",title:"Restart",tags:[]}))'); q.wait_for_timeout(900)
        else: ok('survives browser restart', q.evaluate('!!MM.store.note("restart")'))
        c.close()

    ctx, p = fresh(viewport={'width':820,'height':1180}, has_touch=True)
    ok('tablet has no horizontal overflow', E('document.documentElement.scrollWidth<=820'))
    for v in ['notes','paths','discover','analytics','settings']:
        E(f'MM.app.go("{v}")'); wait(200); ok(f'tablet {v} fits', E('document.querySelector("#page").scrollWidth<=document.querySelector("#page").clientWidth'))
    ctx.close()
    ctx, p = fresh(viewport={'width':360,'height':700}, has_touch=True, is_mobile=True)
    for v in ['notes','paths','discover','analytics','settings']:
        E(f'MM.app.go("{v}")'); wait(200); ok(f'phone {v} fits', E('document.querySelector("#page").scrollWidth<=document.querySelector("#page").clientWidth'))
    E('MM.app.go("universe")'); wait(300); cdp = ctx.new_cdp_session(p)
    T = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type':t,'touchPoints':[{'x':x,'y':y} for x,y in pts]})
    cx0 = E('MM.network.camera.x'); T('touchStart',[(40,200)]); T('touchMove',[(120,240)]); T('touchEnd',[]); wait(200); ok('touch pan', E('MM.network.camera.x') != cx0)
    E('MM.network.fit()'); wait(900); before_xy = E('[MM.store.note("demo-git").x]'); x, y = pos('demo-git')
    T('touchStart',[(x,y)]); T('touchMove',[(x-30,y+30)]); T('touchEnd',[]); wait(300); ok('touch drag node', E('[MM.store.note("demo-git").x]') != before_xy)
    ctx.close()
    br.close()
srv.terminate()
shutil.rmtree(WORK, ignore_errors=True)
print(sum(res),'/',len(res),'passed'); print('console errors:', errors[:15])
sys.exit(0 if all(res) and not errors else 1)
