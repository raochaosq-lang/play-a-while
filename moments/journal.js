// This gallery holds local dates and outcome names. The only visual source
// for a postcard is the published example film, never a recording of the player.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { moments, scope } = window.arcadeMoments;
  const shots = JSON.parse($('scenes').textContent);
  const journal = $('journal'), collection = $('collection'), editor = $('editor');
  const film = $('film'), note = $('wish'), output = $('print'), save = $('save');
  let item, chosen, frame, editing, preview;
  const pad = n => String(n).padStart(2, '0');
  function date(ms) {
    const d = new Date(ms);
    return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('.');
  }
  function refresh() {
    const records = shots.flatMap(shot => moments(shot.id).map(m => ({...m, shot})))
      .sort((a,b) => b.last - a.last);
    const seen = new Set(records.map(r => r.key));
    $('mine').textContent = seen.size ? '我的瞬间 · ' + seen.size : '我的瞬间';
    for (const [i,button] of Array.from(document.querySelectorAll('nav button')).entries()) {
      button.classList.toggle('seen',seen.has(shots[i].id));
    }
    $('album-note').textContent = !records.length
      ? '玩出一个新花样，名字和日期就会留在这里。'
      : records.some(r => r.area === 'sessionStorage')
        ? '有些瞬间只在当前标签页保留。图片取自实玩示范。'
        : '只在此浏览器保存结果和日期。点选一个瞬间，用实玩示范画面做明信片。';
    $('entries').replaceChildren();
    for (const record of records) {
      const {shot,variant,first} = record;
      const btn = document.createElement('button'), img = new Image();
      img.src = shot.thumb;
      img.alt = '';
      const title = document.createElement('strong'), when = document.createElement('small');
      title.textContent = shot.variants[variant];
      when.textContent = shot.name + ' · ' + date(first);
      btn.append(img,title,when);
      btn.onclick = () => compose(shot,record);
      $('entries').append(btn);
    }
  }
  function open() {
    film.pause();
    if (!journal.open) journal.showModal();
    journal.scrollTop = 0;
    $('dismiss').focus({preventScroll:true});
  }
  function album() {
    refresh();
    editing = false;
    collection.hidden = false;
    editor.hidden = true;
    $('caption').textContent = '我的瞬间';
    open();
  }
  function compose(shot,record,still) {
    editing = true;
    item = shot;
    chosen = record;
    collection.hidden = true;
    editor.hidden = false;
    $('caption').textContent = '做张明信片';
    $('entry-link').href = shot.url;
    $('entry-link').textContent = '去玩' + shot.name;
    $('source').textContent = '画面取自实玩示范' + (chosen ? '，日期是你第一次玩出这个结果的日子。' : '，寄语只写在这张卡片上。');
    $('shelf').hidden = !chosen;
    $('invite').hidden = !chosen;
    $('invite').textContent = '复制这一招的玩法链接';
    $('address').hidden = true;
    note.value = '';
    preview = new Image();
    preview.alt = '';
    frame = still;
    save.hidden = true;
    output.removeAttribute('src');
    $('print-state').textContent = '正在冲印…';
    if (still) draw();
    else {
      const img = preview;
      img.onload = () => { if (img === preview && editing) { frame = img; draw(); } };
      img.onerror = () => { if (img === preview) $('print-state').textContent = '图片暂时没加载好，请关闭再试一次。'; };
      img.src = item.poster;
    }
    open();
  }
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1416;
  const ctx = canvas.getContext('2d');
  function write(text,x,y,size,color,weight=500,max=842) {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px -apple-system,"PingFang SC","Microsoft Yahei",sans-serif';
    ctx.fillText(text,x,y,max);
  }
  function draw() {
    if (!editing || !frame) return;
    try {
      const ink = '#2e2b3c';
      ctx.fillStyle = '#fff9ed';
      ctx.fillRect(0,0,960,1416);
      ctx.drawImage(frame,40,40,880,1056);
      ctx.fillStyle = '#fff9ed';
      for (let x=44;x<930;x+=26) {
        ctx.beginPath();
        ctx.arc(x,1097,6,0,Math.PI*2);
        ctx.fill();
      }
      const title = chosen ? item.variants[chosen.variant] : item.headline;
      write(title,55,1190,61,ink,700,710);
      write(note.value.trim() || item.name,57,1260,36,'#595463',450);
      ctx.save();
      ctx.translate(833,1183);
      ctx.rotate(-.2);
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 3;
      for (const r of [68,58]) {
        ctx.beginPath();
        ctx.arc(0,0,r,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      write('随手玩',0,-6,26,item.color,700);
      write('一会儿',0,29,26,item.color,700);
      ctx.restore();
      ctx.fillStyle = '#d9cdbb';
      ctx.fillRect(56,1301,848,2);
      write(chosen ? date(chosen.first) + '  ·  初遇' : '随手玩一会儿   /   10.0',57,1366,27,'#696172',550);
      ctx.textAlign = 'right';
      write(item.name + '  ·  实玩画面',903,1366,27,'#696172',550);
      ctx.textAlign = 'start';
      const url = canvas.toDataURL('image/jpeg',.95);
      output.src = save.href = url;
      output.alt = title + ' · ' + item.name + '明信片';
      save.download = item.name + '-' + title + '.jpg';
      save.hidden = false;
      $('print-state').textContent = '也可以长按图片保存';
    } catch {
      $('print-state').textContent = '当前浏览器无法生成卡片，试试截图留念吧。';
    }
  }
  $('freeze').onclick = () => {
    film.pause();
    const shot = shots.find(s => s.id === location.hash.slice(1).split('/')[0]) || shots[0];
    let still;
    if (film.readyState >= 2 && !film.seeking && !film.error) {
      still = document.createElement('canvas');
      still.width = film.videoWidth;
      still.height = film.videoHeight;
      still.getContext('2d').drawImage(film,0,0);
    }
    compose(shot,moments(shot.id)[0],still);
  };
  // A shared link contains just a public game ID and result index.
  // Neither the dedication, the date nor any player data leaves the browser.
  const share = $('invite'), urlField = $('address');
  share.onclick = async () => {
    if (!chosen) return;
    const link = new URL('./',location.href);
    link.hash = item.id + '/' + chosen.variant;
    urlField.value = link.href;
    const button = share;
    try {
      await navigator.clipboard.writeText(link.href);
      button.textContent = '已复制，发给朋友一起玩';
    } catch {
      button.textContent = '请复制下方链接';
      urlField.hidden = false;
      urlField.focus();
      urlField.select();
    }
  };
  urlField.onfocus = () => urlField.select();

  $('mine').onclick = $('shelf').onclick = album;
  $('dismiss').onclick = () => journal.close();
  journal.addEventListener('close',() => { editing = false; frame = preview = null; });
  $('entry-link').onclick = () => journal.close();
  journal.addEventListener('keydown', e => e.stopPropagation());
  let redraw;
  note.oninput = () => { cancelAnimationFrame(redraw); redraw = requestAnimationFrame(draw); };
  addEventListener('pageshow',refresh);
  addEventListener('arcade:return', refresh);
  addEventListener('storage', e => { if (!e.key || e.key.startsWith(scope)) refresh(); });
  refresh();
  function resume() {
    const action = document.body.dataset.album;
    delete document.body.dataset.album;
    if (action === 'card') {
      const [id,index] = location.hash.slice(1).split('/');
      const shot = shots.find(s => s.id === id);
      const entry = shot && moments(id).find(m => m.variant === Number(index));
      if (entry) return compose(shot,entry);
    }
    if (action) album();
  }
  window.addEventListener('arcade:album',resume);
  resume();
})();
