"""Tests for recovery, privacy and deletion. Only isolated, synthetic playtest profiles."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT=Path(__file__).resolve().parents[1]
KEY='chromatica.save.v2'
PREV=KEY+'.previous'
GARDEN='chromatica.garden.v1'


def run(browser,target,shots):
    page=browser.new_page(viewport={'width':1200,'height':760},locale='en',reduced_motion='reduce')
    page.set_default_timeout(25000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(target.as_uri()+'?mute')
    page.wait_for_function('!!window.CH?.Save && !!CH.R.renderer')

    def read_key(key):
        return page.evaluate('key=>localStorage.getItem(key)',key)

    def put(key,value):
        page.evaluate('([key,value])=>localStorage.setItem(key,value)',[key,value])

    def assert_recovered():
        page.reload()
        page.click('#b-begin')
        assert page.evaluate("CH.Save.notice==='recoveredJourney' && CH.Save.data.acts.length===3")
        assert page.locator('#save-warning').is_visible()
        assert page.locator('#b-continue').is_visible()
        assert page.evaluate("CH.Save.data.declared==='jade' && CH.Save.data.trust.bara===41")
        assert not errors,errors[:2]

    page.click('#b-begin')
    page.evaluate('CH.Save.settings.textSpeed=0')
    page.click('#b-new')
    page.locator('#rf-answers button').filter(has_text='Jade').click()
    for _ in range(3):
        page.locator('#rf-answers button').first.click()
    page.wait_for_function('CH.Game.state==="explore"')
    page.keyboard.press('Escape')
    page.evaluate("CH.Save.data.trust.bara=41;CH.Save.save(); CH.Save.data.trust.bara=42;CH.Save.save();CH.Save.save()")
    latest=read_key(KEY)
    previous=read_key(PREV)
    assert json.loads(latest)['trust']['bara']==42
    assert json.loads(previous)['trust']['bara']==41
    assert 'chromatica.garden' not in latest+previous
    print('PASS main save, distinct rolling checkpoint, repeated save does not evict previous data',flush=True)
    put(KEY,'{"v":2,"acts":')
    assert_recovered()
    if shots:
        shots.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=shots/'recovered.png')
    page.click('#b-continue')
    page.wait_for_function("CH.Game.state==='explore'")
    assert page.evaluate("CH.Save.data.acts.length===3 && CH.Atlas.earned()>=1")
    assert page.locator('#save-warning').is_hidden()
    assert json.loads(read_key(KEY))['trust']['bara']==41
    # A driver reset, or a phone short of memory, can take the 3D picture away in the middle of a walk.
    page.evaluate("""() => {
      window.picture=CH.R.renderer.getContext().getExtension('WEBGL_lose_context');
      CH.Player.place(0,52,0);
      picture.loseContext();
    }""")
    page.locator('#lost').wait_for(state='visible')
    assert page.evaluate("document.activeElement.id==='b-lost' && document.getElementById('ui').inert")
    assert page.inner_text('#lost-text')==page.evaluate("CH.t('pictureLost')")
    assert json.loads(read_key(KEY))['pos'][2]==52
    page.evaluate('picture.restoreContext()')
    page.locator('#lost').wait_for(state='hidden')
    assert page.evaluate("CH.Game.state==='explore' && !document.getElementById('ui').inert && CH.Player.pos.z===52")
    print('PASS a lost 3D picture saves the journey, says so in plain words and comes back by itself',flush=True)
    page.keyboard.press('Escape')
    put(PREV,previous)
    bad_values=[
        {'acts':[{'i':2,'k':400}]},
        {'acts':None},
        {'pos':['x',1,2]},
        {'pos':[5000,1,0]},
        {'motes':{'ember':17}},
        {'side':{'map':{'marks':'incomplete'}}},
        {'encSeen':{'rose':0}},
        {'aura':{'top':'missing','second':'ray'}},
        {'settings':None},
        {'declared':'unknown'},
    ]
    for bad in bad_values:
        data=json.loads(latest)
        data.update(bad)
        put(KEY,json.dumps(data))
        assert_recovered()
        assert previous==read_key(PREV)
    print('PASS interrupted write plus ten invalid record shapes restore a known prior journey and preserve its backup',flush=True)
    put(KEY,'damaged')
    put(PREV,'also damaged')
    page.reload()
    page.click('#b-begin')
    assert page.evaluate("CH.Save.notice==='damagedJourney' && !CH.Save.data.started")
    page.click('#b-new')
    assert page.locator('#s-confirm').is_visible()
    page.click('#cf-no')
    assert read_key(KEY)=='damaged' and read_key(PREV)=='also damaged'
    page.click('#b-new')
    page.click('#cf-yes')
    page.wait_for_function("CH.Game.state==='story'")
    assert json.loads(read_key(KEY))['started']
    assert read_key(PREV) is None or 'damaged' not in read_key(PREV)
    print('PASS damage to both slots never silently overwrites data, explicit start required',flush=True)
    put(KEY,latest)
    put(PREV,previous)
    put(GARDEN,json.dumps({'version':1,'plan':None,'log':[]}))
    put('chromatica.ferry.coda.v1',json.dumps({'completed':['bara0']}))
    page.reload()
    page.click('#b-begin')
    page.click('#b-settings')
    page.click('#b-reset')
    page.click('#cf-yes')
    page.locator('#b-begin').wait_for(state='visible')
    assert read_key(PREV) is None
    assert not json.loads(read_key(KEY))['started']
    assert read_key(GARDEN) is None and read_key('chromatica.ferry.coda.v1') is None
    print('PASS explicit full reset removes the previous journey, associated ferry progress and Garden',flush=True)
    assert not errors,errors[:3]
    page.close()

    page=browser.new_page(viewport={'width':980,'height':690},locale='id-ID')
    page.set_default_timeout(20000)
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Unavailable','SecurityError')}})")
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(target.as_uri()+'?mute')
    page.click('#b-begin')
    assert page.locator('#save-warning').is_visible()
    assert page.evaluate('!CH.Save.save()')
    assert 'tidak tersimpan' in page.inner_text('#save-warning')
    page.click('#b-atlas')
    page.click('#atlas-garden')
    assert not errors,errors[:3]
    print('PASS blocked storage: the world still opens and warns the player in their own language',flush=True)
    page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    parser.add_argument('--shots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as engine:
        browser=launch(engine)
        run(browser,args.file.resolve(),args.shots)
        browser.close()
