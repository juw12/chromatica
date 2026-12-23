// Windows game controls. Injected only in the packaged player, before the local game loads.
(() => {
  'use strict';
  if (window.top !== window || location.origin !== 'https://chromatica.invalid') return;
  const host = window.chrome.webview;
  const el = id => document.getElementById(id);
  const tr = (en,id) => window.CH?.lang?.()==='id' ? id : en;
  let note, unstick, active=false;
  function toast(text) {
    if (!note) return;
    note.hidden=false;
    note.textContent=text;
    clearTimeout(unstick);
    unstick=setTimeout(()=>note.hidden=true,2900);
  }
  function checkpoint(show) {
    if (!active || !window.CH?.Save || !CH.Save.data.started) {
      if (show) toast(tr('Start a journey first.','Mulai perjalanan dulu.'));
      return true;
    }
    try {
      if (CH.Game.state==='explore') CH.Game.saveNow();
      else CH.Save.save();
      const exact=localStorage.getItem('chromatica.save.v2')===JSON.stringify(CH.Save.data);
      if (show || !exact) toast(exact ? tr('Journey saved on this PC','Perjalanan tersimpan di PC ini') : tr('Could not save. Check disk space.','Gagal menyimpan. Periksa ruang penyimpanan.'));
      return exact;
    } catch {
      toast(tr('Could not save on this PC.','Gagal menyimpan di PC ini.'));
      return false;
    }
  }
  function pause() {
    if (!active) return;
    window.dispatchEvent(new Event('blur'));
    if (CH.Game.state==='explore') CH.Game.pause();
    if (CH.Player) {
      CH.Player.touchMove=null;
      CH.Player.touchJump=false;
    }
  }
  function command(e) {
    const code=e.code;
    const full=code==='F11' || (e.altKey && code==='Enter');
    const save=code==='F5' || (e.ctrlKey && code==='KeyS');
    if (!full && !save && !(e.ctrlKey && code==='KeyR')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (full) host.postMessage('fullscreen');
    if (save) checkpoint(true);
  }
  window.addEventListener('keydown',command,true);
  window.addEventListener('pagehide',()=>checkpoint(false));
  window.addEventListener('load',()=>{
    active=Boolean(window.CH?.Game && window.CH?.R?.renderer);
    const style=document.createElement('style');
    style.textContent=`
      .pc-options {display:flex;flex-wrap:wrap;align-items:center;gap:8px;max-width:440px}
      .pc-options button {min-height:40px;padding:7px 12px;color:#ffda9a;background:#0b162bcc;border:1px solid #496084;font:600 14px Figtree,sans-serif;cursor:pointer}
      .pc-options button:hover,.pc-options button:focus-visible {outline:2px solid #ffda9a;outline-offset:2px}
      #pc-note {position:fixed;left:50%;transform:translateX(-50%);top:12%;background:#101d37f5;color:#ffdda6;padding:13px 24px;border:1px solid #ffdda6;z-index:9999;pointer-events:none;font:600 17px Figtree,sans-serif;max-width:86vw;text-align:center}
      #pc-help {font:500 14px/1.4 Figtree,sans-serif;color:#cad7ee;margin-top:14px}
      #s-title {padding-block:clamp(14px,4vh,42px);align-items:safe center;overflow:auto}
      #s-title .title-col {width:min(85vw,640px);max-width:100%;padding-block:6px;gap:clamp(12px,2.6vh,24px)}
      #s-title .logo {margin:0;font-size:clamp(30px,5.2vw,62px);line-height:1.16;letter-spacing:0;white-space:nowrap}
      #s-title .logo-word {letter-spacing:-.023em}
      #s-title .foot {min-height:28px}
      #s-title .pc-options button {min-height:44px}
      #s-title .title-col .menu {width:min(370px,100%)}
      #s-title .title-col .menu .btn {min-height:48px}
      @media(max-height:730px){
        #s-title .title-col {gap:9px}
        #s-title .title-col .menu {gap:6px}
        #s-title .title-col .menu .btn {min-height:44px;padding-block:6px}
        #s-title .logo {font-size:clamp(30px,5.1vw,48px)}
        #s-title .foot button {min-height:36px}
      }
      @media(max-height:600px){
        #s-title .title-col .menu {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:min(534px,100%)}
        #s-title .title-col .menu .btn {min-width:0;padding-inline:12px;font-size:12px}
        #s-title .title-col .menu .btn small {letter-spacing:0;font-size:12px}
        #s-title .title-col .menu #b-sail small {display:none}
        #s-title .title-col .menu #b-continue small {flex-shrink:1}
        #s-title .tagline {display:none}
      }
    `;
    document.head.append(style);
    note=document.createElement('div');
    note.id='pc-note';
    note.setAttribute('role','status');
    note.hidden=true;
    document.body.append(note);
    if (!active) return;
    const shortcuts=document.createElement('div');
    shortcuts.className='pc-options';
    const make=(id,action)=>{
      const b=document.createElement('button');
      b.id=id;
      b.type='button';
      b.onclick=()=>host.postMessage(action);
      shortcuts.append(b);
      return b;
    };
    const full=make('pc-full','fullscreen');
    const exit=make('pc-exit','exit');
    const help=document.createElement('p');
    help.id='pc-help';
    document.querySelector('#s-pause .panel').append(help);
    document.querySelector('#s-title .menu').after(shortcuts);
    function refresh() {
      full.textContent=tr('Toggle fullscreen  ·  F11','Layar penuh  ·  F11');
      exit.textContent=tr('Quit to desktop','Keluar ke desktop');
      help.textContent=tr('F5  Save now     /     F11  Fullscreen     /     Alt + F4  Save and exit', 'F5  Simpan     /     F11  Layar penuh     /     Alt + F4  Simpan dan keluar');
    }
    refresh();
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  });
  window.ChromaticaPC=Object.freeze({pause,checkpoint});
})();
