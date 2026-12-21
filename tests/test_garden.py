"""Real interface checks on the Pocket Garden, in an isolated browser profile."""
import argparse
import json
import struct
from pathlib import Path
from playwright.sync_api import sync_playwright
from run_tests import launch

ROOT=Path(__file__).resolve().parents[1]


def verify(browser,path,shots):
    page=browser.new_page(viewport={'width':1440,'height':900},locale='en',reduced_motion='reduce')
    page.set_default_timeout(35000)
    problems=[]
    page.on('pageerror',lambda exc:problems.append(str(exc)))
    page.on('request',lambda req:problems.append(req.url) if req.url.startswith(('http:','https:')) else None)
    def snap(name):
        if shots:
            shots.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=shots/(name+'.png'))
    def click(key):
        page.click('#grow-'+key)
    def journal():
        return page.evaluate("JSON.parse(localStorage.getItem('chromatica.garden.v1'))")
    def story():
        return page.evaluate('JSON.stringify(CH.Save.data)')

    page.goto(path.as_uri()+'?test&mute')
    page.wait_for_function('!!window.CH?.Garden && !!window.CH?.debug')
    page.click('#b-begin')
    page.evaluate('CH.debug.skipPrologue();CH.Save.data.tutorialSeen=true;CH.Save.settings.textSpeed=0;CH.Game.start(false)')
    page.wait_for_function("CH.Game.state==='explore'")
    page.evaluate("""() => {
        const site=CH.Waystars.sites.find(s=>s.r.id==='ember');
        CH.debug.teleport(site.x,site.z,site.r.angle);
    }""")
    page.wait_for_function("CH.Game.prompt?.text.includes('Waystar')")
    page.keyboard.press('e')
    page.click('#rf-answers [data-v="1"]')
    page.click('#rf-answers [data-v="garden"]')
    assert 'A quieter forge' in page.inner_text('#atlas-body')
    assert 'At the Waystar' in page.inner_text('#atlas-body')
    assert journal() is None
    snap('choice')
    old=story()
    click('path-5')
    click('cue-break')
    click('keep')
    assert journal()['plan']['cue']=='break'
    assert journal()['plan']['path']==5
    assert old==story()
    snap('seed')
    with page.expect_download() as dl:
        click('card')
    data=dl.value.path().read_bytes()
    assert struct.unpack('>II',data[16:24])==(1080,1350)
    if shots:
        (shots/'pocket.png').write_bytes(data)
    print('PASS from a Waystar to an optional pay-it-forward activity and a real PNG, no story edits.',flush=True)
    page.reload()
    page.click('#b-begin')
    page.click('#b-continue')
    page.wait_for_function("CH.Game.state==='explore'")
    page.keyboard.press('t')
    page.click('#atlas-garden')
    old=story()
    assert journal()['plan']['cue']=='break'
    assert page.text_content('.seed-eyebrow')=='At my next break'
    click('return')
    assert page.locator('#grow-plant').is_disabled()
    click('later')
    assert not journal()['log'] and journal()['plan']
    click('return')
    click('outcome-harder')
    click('barrier-energy')
    click('energy-low')
    snap('honest')
    click('plant')
    assert 'not a judgement' in page.inner_text('#atlas-body')
    assert old==story()
    assert journal()['log'][0]['outcome']=='harder'
    assert page.evaluate("CH.Garden.colours().join(',')==='ember'")
    with page.expect_download() as dl:
        click('idea')
    assert data==dl.value.path().read_bytes(), 'The shareable card must not expose the check-in'
    click('try-small')
    click('keep')
    assert journal()['plan']['path']==4
    click('return')
    click('outcome-rest')
    click('plant')
    assert page.evaluate('CH.Garden.colours().length===1')
    click('review')
    assert page.locator('.grow-entry').count()==2
    click('privacy')
    with page.expect_download() as dl:
        click('export')
    assert json.loads(dl.value.path().read_text(encoding='utf-8'))==journal()
    assert old==story()
    click('erase')
    click('cancel')
    assert len(journal()['log'])==2
    click('erase')
    click('confirm')
    assert journal() is None and old==story()
    assert page.evaluate('!CH.Harbours.towns[0].flowers')
    print('PASS private store, reload, defer, harder, smaller, rest, one bloom per colour, exact card privacy and export/erase.',flush=True)
    counts=page.evaluate("""() => {
        const selected=new Set();
        const assert=(ok,message)=>{if(!ok)throw Error(message)};
        const go=k=>document.getElementById('grow-'+k).click();
        for(const lang of ['en','id']){
            CH.Save.settings.lang=lang;
            CH.UI.applyText();
            for(const [i,r] of CH.REALMS.entries()) {
                document.getElementById('atlas-garden').click();
                go('palette');
                go('colour-'+r.id);
                for(const path of [1,2,5]) {
                    const action=CH.Garden.seeds[r.id][path][lang];
                    assert(document.getElementById('grow-path-'+path).textContent.includes(action),'activity '+r.id);
                    selected.add(action);
                }
                go('path-'+[1,2,5][i%3]);
                go('keep');
                go('return');
                go('outcome-'+['helped','same','rest','harder'][i%4]);
                go('plant');
            }
        }
        CH.Save.settings.lang='en';
        CH.UI.applyText();
        const flowers=CH.Harbours.towns[0].flowers;
        assert(flowers.geometry.attributes.position.array.every(Number.isFinite),'finite flower mesh');
        return [selected.size,CH.Garden.colours().length];
    }""")
    assert counts==[72,12],counts
    assert old==story()
    click('review')
    snap('week')
    assert page.locator('.grow-entry').count()==24
    page.click('#atlas-garden')
    click('palette')
    click('colour-rose')
    snap('rose')
    click('path-1')
    click('keep')
    click('return')
    click('outcome-helped')
    click('plant')
    assert page.locator('#grow-give').is_visible()
    click('visit')
    page.wait_for_function("CH.Game.state==='explore'")
    page.evaluate('CH.Game.tut=null;CH.UI.tutorial(null);CH.Quest.notes.length=0;CH.UI.toast(\'\',1)')
    page.wait_for_timeout(1300)
    snap('starwell')
    print('PASS 36 activities per language, 12 colours, four equally acknowledged outcomes, 3D flowers and return to the physical garden.',flush=True)
    page.keyboard.press('t')
    for width,height in [(320,568),(390,844),(844,390),(768,1024)]:
        page.set_viewport_size({'width':width,'height':height})
        for lang in ['en','id']:
            page.evaluate('v=>{CH.Save.settings.lang=v;CH.UI.applyText()}',lang)
            page.click('#atlas-garden')
            for destination in ['home','palette','colour-cerulean','path-5','cue-meal','keep','return','outcome-rest','plant','review','privacy']:
                if destination!='home':
                    click(destination)
                bad=page.evaluate("""()=>[...document.querySelectorAll('#s-atlas,.atlas-tabs,.atlas-window,#atlas-body,.grow-palette,.grow-options,.garden-action')].filter(el=>el.scrollWidth>el.clientWidth+3).map(el=>[el.id||el.className,el.scrollWidth,el.clientWidth])""")
                assert not bad,(width,lang,destination,bad)
                if width==390 and lang=='en' and destination in ['colour-cerulean','return']:
                    snap('phone-'+destination)
    print('PASS 88 layout states, EN/ID, portrait and landscape.',flush=True)
    page.evaluate("""()=>{
        const old=JSON.parse(localStorage.getItem('chromatica.garden.v1'));
        old.log[0].at=Date.now()-9*86400000;
        localStorage.setItem('chromatica.garden.v1',JSON.stringify(old));
        CH.Save.settings.lang='en';
        CH.Save.save();
    }""")
    page.reload()
    page.click('#b-begin')
    page.click('#b-atlas')
    page.click('#atlas-garden')
    click('review')
    assert page.locator('.grow-entry').count()==len(journal()['log'])-1
    click('dates')
    assert page.locator('.grow-entry').count()==len(journal()['log'])
    page.click('#atlas-back')
    page.evaluate('CH.Game.start(true)')
    page.wait_for_function("CH.UI.current==='s-reflect'")
    assert page.evaluate('CH.Garden.colours().length===12')
    assert not problems,problems[:2]
    print('PASS seven-day boundary, new game preserves garden, no outbound requests or page errors.',flush=True)
    page.close()


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--file',type=Path,default=ROOT/'Chromatica.html')
    ap.add_argument('--shots',type=Path)
    args=ap.parse_args()
    with sync_playwright() as p:
        browser=launch(p)
        verify(browser,args.file.resolve(),args.shots)
        browser.close()
