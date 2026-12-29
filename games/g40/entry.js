// A new document can lose the user activation of the game card on iOS.
// Keep the gesture's audio context in the same tab. The instrument and
// storage still belong to the ordinary, independently navigable game URL.
(() => {
  'use strict';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || (!navigator.maxTouchPoints && !matchMedia('(pointer: coarse)').matches) || top !== window || location.protocol === 'file:') return;
  const game = new URL('./', document.currentScript.src);
  const theme = document.querySelector('meta[name="theme-color"]');
  let current;

  function leave() {
    if (!current) return;
    const {frame, audio, timer, title, color, overflow, base, siblings, trigger, insets} = current;
    current = null;
    clearTimeout(timer);
    insets?.disconnect();
    frame.remove();
    if (audio.state !== 'closed') audio.close().catch(() => {});
    if (!base) return;
    base.remove();
    document.title = title;
    if (theme) theme.content = color;
    document.documentElement.style.overflow = overflow;
    for (const item of siblings) item.inert = false;
    if (trigger.isConnected) trigger.focus({preventScroll:true});
  }
  function open(e) {
    const trigger = e.target.closest?.('a[href]');
    if (!trigger || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey ||
        trigger.target && trigger.target !== '_self' || trigger.hasAttribute('download')) return;
    const url = new URL(trigger.href);
    if (current) {
      if (current.base) return;
      leave();
    }
    if (url.origin !== game.origin || url.pathname !== game.pathname ||
        (!e.isTrusted && !navigator.userActivation?.isActive)) return;
    try {
      const pref = JSON.parse(localStorage.getItem('play-a-while/g40/sound'));
      if (pref?.muted || pref?.level === 0) return;
    } catch {}
    let audio;
    try {
      audio = new Audio({latencyHint:'interactive'});
      // No audio sources, prompts or automatic notes on entry.
      audio.resume().catch(() => {});
    } catch {
      audio?.close().catch(() => {});
      return;
    }
    e.preventDefault();
    for (const media of document.querySelectorAll('video,audio')) if (!media.paused) media.pause();
    const frame = document.createElement('iframe');
    frame.title = '雨滴小琴';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;height:100dvh;border:0;z-index:2147483646;opacity:0;pointer-events:none;background:#092235';
    frame.tabIndex = -1;
    frame.rainContext = audio;
    const launch = current = {frame,audio,trigger};
    function fallback() {
      if (current !== launch) return;
      leave();
      location.assign(url);
    }
    launch.timer = setTimeout(fallback,12000);
    frame.onload = () => {
      if (current !== launch || launch.base) return;
      try {
        if (!frame.contentWindow.RainPiano?.inspect) return fallback();
        clearTimeout(launch.timer);
        // A child viewport can report zero insets even below a notch.
        const root = frame.contentDocument.documentElement;
        const sides = ['top','right','bottom','left'];
        for (const side of sides) frame.style.setProperty('--safe-'+side,'env(safe-area-inset-'+side+', 0px)');
        function copyInsets() {
          const style = getComputedStyle(frame);
          for (const side of sides) root.style.setProperty('--host-'+side,style.getPropertyValue('--safe-'+side));
        }
        copyInsets();
        launch.insets = new ResizeObserver(copyInsets);
        launch.insets.observe(frame);
        // On history-forward the browser can fetch the old document's
        // icon before the stand-alone player has replaced it.
        for (const icon of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')) {
          icon.href = icon.href;
        }
        const base = document.createElement('base');
        base.href = document.baseURI;
        const siblings = [...document.body.children].filter(n => n !== frame && !n.inert);
        Object.assign(launch,{base,siblings,title:document.title,color:theme?.content,
          overflow:document.documentElement.style.overflow});
        document.head.prepend(base);
        history.pushState({piano:true},'',url);
        for (const item of siblings) item.inert = true;
        document.documentElement.style.overflow = 'hidden';
        document.title = frame.contentDocument.title;
        if (theme) theme.content = '#0b1934';
        frame.style.opacity = '1';
        frame.style.pointerEvents = 'auto';
        frame.tabIndex = 0;
        frame.focus({preventScroll:true});
      } catch { fallback(); }
    };
    frame.src = url.href;
    document.body.append(frame);
  }
  document.addEventListener('click',open);
  // While the instrument loads, another choice must win over the old tap.
  document.addEventListener('pointerdown',() => {
    if (current && !current.base) leave();
  },{passive:true});
  addEventListener('popstate',e => {
    // The forward entry is a real URL as well. Reload it when the original
    // context has gone away. Let the lobby restore its own dialogs on back.
    if (current) {
      leave();
      if (e.state?.returnToBook || Number.isInteger(e.state?.soundIndex)) location.reload();
      else dispatchEvent(new Event('arcade:return'));
    } else if (e.state?.piano) location.reload();
  });
  addEventListener('pagehide',() => { if (current && !current.base) leave(); });
})();
