/* The catalog is the source of truth for game names, URLs and clues. */
(() => {
  'use strict';
  const stickers = window.arcadeStickers;
  if (!stickers) return;
  const book = $('#book'), post = $('#post'), album = $('#album');
  const gallery = $('#stickers');
  const games = new Map(items.map(card => [card.id, {
    card, name:card.dataset.name, clue:card.dataset.clue || card.querySelector('.hint').textContent,
    url:card.querySelector('.open').href, art:card.querySelector('.art img').src,
    sticker:'stamps/' + card.id + '.svg'
  }]));
  const greetings = {
    doudou:'你一招手，我就来。', g35:'愿你每天都有一点新鲜感。', g40:'下一场雨，弹给你听。',
    g07:'给你留了一场不会化的雪。', g08:'愿你一整年都如鱼得水。', g39:'今天的好运，小猫拨给你。',
    g37:'愿你碰见闪闪发光的好事。', g41:'风吹过的时候，我在想你。', g44:'想把每一粒小欢喜都送你。',
    g51:'给你一座可以发呆的小岛。', g11:'累了，就来摸摸我的脸。', g13:'让烦恼跟着泡泡飘走吧。',
    g19:'新的一年，好运接个不停。', g24:'藏了一份秋天，等你来找。', g25:'今晚，让小柴替你守着好梦。'
  };
  const phrases = ['新的一年，愿你有空玩，有人陪。','愿你一直有做小事的兴致。','好久不见，来一起玩一会儿吧。'];
  let selected, newest, total = 0, phrase = 0, receiving = false;
  const nodes = new Map();
  function puck(game, id) {
    const button = document.createElement('button');
    const picture = document.createElement('img');
    picture.alt = '';
    picture.loading = 'lazy';
    picture.src = game.sticker;
    picture.onerror = () => { picture.hidden = true; button.append(game.name) };
    button.append(picture);
    button.title = game.name;
    button.onclick = () => select(id);
    gallery.append(button);
    nodes.set(id, button);
  }
  function select(id) {
    const game = games.get(id);
    selected = id;
    nodes.forEach((btn, key) => btn.setAttribute('aria-pressed', String(key === id)));
    $('#sample').src = game.sticker;
    $('#game-name').textContent = game.name;
    $('#clue').textContent = game.clue;
    $('#try-game').textContent = game.time ? '再玩一次' : '去找贴纸';
    $('#try-game').href = game.url;
    $('#write-card').hidden = !game.time;
    $('#book-foot').textContent = game.time ? '贴纸保存在这个浏览器里' :
      total ? '点亮的贴纸可以做成贺卡送给朋友' : '找到第一张贴纸，就能做贺卡送给朋友';
  }
  function refresh() {
    let latest = 0;
    total = 0;
    newest = '';
    for (const [id, game] of games) {
      game.time = stickers.read(id);
      const btn = nodes.get(id);
      btn.classList.toggle('found', !!game.time);
      btn.setAttribute('aria-label', game.name + (game.time ? '，已收集' : '，查看线索'));
      let pin = game.card.querySelector('.pin');
      if (game.time) {
        total++;
        if (game.time > latest) { latest = game.time; newest = id }
        if (!pin) {
          pin = document.createElement('button');
          const image = new Image();
          image.src = game.sticker;
          image.alt = '';
          pin.title = '在贴纸册里查看' + game.name;
          pin.setAttribute('aria-label',pin.title);
          pin.className = 'pin';
          pin.append(image);
          pin.onclick = () => openBook(id);
          game.card.append(pin);
        }
      } else if (pin) pin.remove();
    }
    $('#sticker-count').textContent = $('#collected').textContent = total + '/' + games.size;
    $('#book-intro').textContent = total === games.size ? '收齐啦！挑一张最喜欢的，给朋友送去好运。' :
      total ? '点亮的贴纸能做贺卡，浅色的藏着下一条线索。' : '每款游戏都藏了一张贴纸，点图案看线索。';
    if (book.open) select(selected || newest || items[0].id);
  }
  function openBook(id) {
    refresh();
    select(id || newest || items[0].id);
    modal(book);
    book.scrollTop = 0;
  }
  function updateWish(id) {
    $('#wish').textContent = phrase ? phrases[phrase - 1] : greetings[id];
    $('#card-url').hidden = true;
    $('#card-info').textContent = '朋友打开贺卡，就能玩你选的游戏。';
  }
  function openPost(id, index, inbound) {
    const game = games.get(id);
    selected = id;
    receiving = inbound;
    phrase = index;
    $('#post-title').textContent = inbound ? '收到一张新年贺卡' : '送一张新年贺卡';
    $('#sender').hidden = inbound;
    $('#receiver').hidden = !inbound;
    $('#photo').src = game.art;
    $('#photo').alt = game.name;
    $('#decal').src = game.sticker;
    $('#play-gift').href = game.url;
    $('#play-gift').textContent = '玩一玩 · ' + game.name;
    $('#invite').textContent = game.clue;
    updateWish(id);
    modal(post);
    post.scrollTop = 0;
  }

  // A fragment can only select an existing game and one of four built-in wishes.
  // Visiting a friend's card never changes the recipient's own collection.
  function incoming() {
    const match = /^#gift=([a-z0-9]{2,8})\.([0-3])$/.exec(location.hash);
    if (!match || !games.has(match[1])) return;
    if (book.open) closeBox(book);
    if (!post.open || receiving) openPost(match[1], Number(match[2]), true);
  }
  async function give() {
    const url = homepage + '#gift=' + selected + '.' + phrase;
    const info = $('#card-info'), field = $('#card-url');
    if (navigator.share && !localPreview) {
      try {
        await navigator.share({title:'送你一张新年贺卡', text:$('#wish').textContent, url});
        return;
      } catch(e) { if (e.name === 'AbortError') return }
    }
    field.value = url;
    field.hidden = false;
    try {
      await navigator.clipboard.writeText(url);
      info.textContent = '贺卡链接已复制，发给朋友吧。';
    } catch {
      field.focus(); field.select();
      info.textContent = '长按下方链接或用复制快捷键发给朋友。';
    }
  }
  games.forEach(puck);
  album.onclick = e => { e.stopPropagation(); openBook() };
  album.hidden = false;
  $('#write-card').onclick = () => { closeBox(book); openPost(selected, 0, false) };
  $('#edit').onclick = () => { closeBox(post); openBook(selected) };
  $('#browse').onclick = () => closeBox(post);
  $('#phrase').onclick = () => { phrase = (phrase + 1) % (phrases.length + 1); updateWish(selected) };
  $('#card-url').onclick = e => e.target.select();
  $('#give').onclick = give;
  post.addEventListener('close', () => {
    if (receiving && location.hash.startsWith('#gift=')) {
      try { history.replaceState(history.state, '', location.pathname + location.search) } catch {}
    }
  });
  addEventListener('storage', e => { if (!e.key || e.key.startsWith(stickers.prefix)) refresh() });
  addEventListener('pageshow', refresh);
  addEventListener('hashchange', incoming);
  refresh();
  incoming();
})();
