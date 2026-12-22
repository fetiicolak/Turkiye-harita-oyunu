// Hesap ve sıralama. app.js'ten sonra yüklenir; modeMeta, formatTime ve showScreen oradan gelir.
(() => {
  const config = window.HARITA_CONFIG || {};
  if (!config.supabaseUrl || !config.supabaseKey || !window.supabase?.createClient) return;

  const PENDING_KEY = 'turkiye-harita-bekleyen-sure';
  const RETURN_KEY = 'turkiye-harita-giris-donusu';
  const PENDING_MAX_AGE = 30 * 60 * 1000;
  const NICKNAME_PATTERN = /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü_. -]{3,20}$/;

  const $ = (selector) => document.querySelector(selector);
  const accountButton = $('#account-button');
  const leaderboardButton = $('#leaderboard-button');
  const accountDialog = $('#account-dialog');
  const nicknameDialog = $('#nickname-dialog');
  const nicknameInput = $('#nickname-input');
  const nicknameStatus = $('#nickname-status');
  const leaderboardDialog = $('#leaderboard-dialog');
  const leaderboardList = $('#leaderboard-list');
  const leaderboardStatus = $('#leaderboard-status');
  const leaderboardNotice = $('#leaderboard-notice');
  const onlineScore = $('#online-score');
  const onlineScoreText = $('#online-score-text');
  const onlineScoreAction = $('#online-score-action');

  let user = null;
  let nickname = null;
  let boardMode = 'locate';
  let boardRequest = 0;
  let scoreRequest = 0;
  let scoreAction = null;

  // Google izin ekranından vazgeçilirse adres çubuğunda hata parametreleri kalır.
  const returnUrl = new URL(window.location.href);
  const loginFailed = returnUrl.searchParams.has('error');
  if (loginFailed) {
    ['error', 'error_code', 'error_description'].forEach((name) => returnUrl.searchParams.delete(name));
    window.history.replaceState(window.history.state, '', returnUrl);
  }

  // PKCE gerekli: örtük akış, oturumu ekran geçmişinin kullandığı # bölümünde taşır.
  const client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });

  function readSession(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }

  function writeSession(key, value) {
    try {
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch {
      // Depolama kapalıysa giriş yine çalışır, yalnızca bekleyen süre taşınamaz.
    }
  }

  function takePendingScore() {
    const raw = readSession(PENDING_KEY);
    writeSession(PENDING_KEY, null);
    try {
      const pending = JSON.parse(raw);
      return pending && modeMeta[pending.mode] && Date.now() - pending.at < PENDING_MAX_AGE ? pending : null;
    } catch {
      return null;
    }
  }

  async function signIn(pendingScore = null) {
    writeSession(PENDING_KEY, pendingScore ? JSON.stringify({ ...pendingScore, at: Date.now() }) : null);
    writeSession(RETURN_KEY, '1');
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}${window.location.pathname}` }
    });
    if (!error) return true;
    writeSession(RETURN_KEY, null);
    return false;
  }

  function renderAccount() {
    $('#account-title').textContent = user ? nickname || 'Takma ad seç' : 'Google ile giriş';
    $('#account-subtitle').textContent = user ? (nickname ? 'Hesabını yönet' : 'Sıralamaya girmek için') : 'Sıralamaya gir';
  }

  function openNicknameDialog() {
    nicknameInput.value = nickname || '';
    nicknameStatus.textContent = '';
    nicknameDialog.hidden = false;
    nicknameInput.focus();
  }

  async function loadProfile() {
    const { data, error } = await client.from('profiles').select('nickname').eq('id', user.id).maybeSingle();
    if (error) throw error;
    return data?.nickname ?? null;
  }

  async function sendScore(score) {
    const { data, error } = await client.rpc('submit_score', { p_mode: score.mode, p_seconds: score.seconds });
    if (!error) {
      return {
        ok: true,
        message: data.improved
          ? `Süren sıralamaya gönderildi: ${formatTime(data.best)}`
          : `En iyi süren hâlâ ${formatTime(data.best)}. Sıralamada o görünüyor.`
      };
    }
    // P0001, submit_score içindeki Türkçe açıklamalardır; diğerleri teknik hatadır.
    if (error.code === 'P0001') return { ok: false, retry: false, message: `Süre sıralamaya alınmadı: ${error.message}` };
    return { ok: false, retry: true, message: 'Süre gönderilemedi. Bağlantını kontrol et.' };
  }

  async function submitPendingScore() {
    const pending = takePendingScore();
    if (!pending) return;
    const result = await sendScore(pending);
    if (result.retry) writeSession(PENDING_KEY, JSON.stringify(pending));
    openLeaderboard(pending.mode, result.message);
  }

  async function handleUser(nextUser) {
    const previousId = user?.id;
    user = nextUser;
    if (!user) {
      nickname = null;
      renderAccount();
      return;
    }
    if (previousId === user.id) return;
    nickname = null;
    renderAccount();
    const requestedId = user.id;
    try {
      const loaded = await loadProfile();
      if (user?.id !== requestedId) return;
      nickname = loaded;
      renderAccount();
      if (!nickname) openNicknameDialog();
      else await submitPendingScore();
    } catch {
      if (user?.id !== requestedId) return;
      user = null;
      $('#account-title').textContent = 'Hesaba ulaşılamadı';
      $('#account-subtitle').textContent = 'Yeniden denemek için dokun';
    }
  }

  // Supabase bu geri çağrı bitene kadar kilit tuttuğundan sorgular dışarıda başlatılır.
  client.auth.onAuthStateChange((event, session) => {
    window.setTimeout(() => handleUser(session?.user ?? null), 0);
  });

  async function openAccount() {
    if (!user) {
      const { data } = await client.auth.getSession();
      if (data.session) await handleUser(data.session.user);
    }
    if (user && !nickname) return openNicknameDialog();
    $('#account-dialog-title').textContent = user ? nickname : 'Sıralamaya gir';
    $('#account-dialog-text').textContent = user
      ? 'Tamamladığın oyunların süresi sıralamaya otomatik gönderilir.'
      : 'Hesapsız da oynayabilirsin. Giriş yaparsan sürelerin her oyunun ilk 10 sıralamasına girebilir. Sıralamada e-postan değil, seçtiğin takma ad görünür.';
    $('#account-status').textContent = '';
    $('#account-login').hidden = Boolean(user);
    $('#account-rename').hidden = !user;
    $('#account-logout').hidden = !user;
    accountDialog.hidden = false;
  }

  async function saveNickname(event) {
    event.preventDefault();
    const value = nicknameInput.value.trim();
    if (!user) return;
    if (!NICKNAME_PATTERN.test(value)) {
      nicknameStatus.textContent = 'Takma ad 3-20 karakter olmalı; harf, rakam, boşluk, nokta, tire ve alt çizgi kullanabilirsin.';
      return;
    }
    const button = $('#nickname-save');
    button.disabled = true;
    nicknameStatus.textContent = 'Kaydediliyor…';
    const { error } = nickname
      ? await client.from('profiles').update({ nickname: value }).eq('id', user.id)
      : await client.from('profiles').insert({ id: user.id, nickname: value });
    button.disabled = false;
    if (error) {
      nicknameStatus.textContent = error.code === '23505' ? 'Bu takma ad alınmış. Başka bir ad dene.' : 'Takma ad kaydedilemedi. Tekrar dene.';
      return;
    }
    nickname = value;
    nicknameDialog.hidden = true;
    accountDialog.hidden = true;
    renderAccount();
    await submitPendingScore();
  }

  async function fetchBoard(mode) {
    const { data, error } = await client.rpc('leaderboard', { p_mode: mode, p_limit: 10 });
    if (error) throw error;
    return data;
  }

  async function renderBoard(mode) {
    const request = ++boardRequest;
    boardMode = mode;
    document.querySelectorAll('[data-board]').forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.board === mode)));
    leaderboardList.replaceChildren();
    leaderboardStatus.textContent = 'Sıralama yükleniyor…';
    try {
      const rows = await fetchBoard(mode);
      if (request !== boardRequest) return;
      leaderboardStatus.textContent = rows.length ? '' : 'Bu oyunda henüz süre yok. İlk sen ol!';
      leaderboardList.replaceChildren(...rows.map((row) => {
        const item = document.createElement('li');
        item.className = `board-row${nickname && row.nickname === nickname ? ' is-me' : ''}`;
        const rank = document.createElement('b');
        rank.textContent = row.rank;
        const name = document.createElement('strong');
        name.textContent = row.nickname;
        const time = document.createElement('span');
        time.textContent = formatTime(row.seconds);
        item.append(rank, name, time);
        return item;
      }));
    } catch {
      if (request === boardRequest) leaderboardStatus.textContent = 'Sıralama yüklenemedi. Bağlantını kontrol et.';
    }
  }

  function openLeaderboard(mode = boardMode, notice = '') {
    leaderboardNotice.textContent = notice;
    leaderboardNotice.hidden = !notice;
    leaderboardDialog.hidden = false;
    renderBoard(mode);
  }

  function showOnlineScore(text, actionText = '', action = null) {
    onlineScoreText.textContent = text;
    onlineScoreAction.textContent = actionText;
    onlineScoreAction.hidden = !action;
    onlineScoreAction.disabled = false;
    scoreAction = action;
    onlineScore.hidden = false;
  }

  async function submitFinishedScore(score, request) {
    showOnlineScore('Süren sıralamaya gönderiliyor…');
    const result = await sendScore(score);
    if (request !== scoreRequest) return;
    if (result.ok) showOnlineScore(result.message, 'Sıralamayı gör', () => openLeaderboard(score.mode));
    else if (result.retry) showOnlineScore(result.message, 'Tekrar gönder', () => submitFinishedScore(score, request));
    else showOnlineScore(result.message);
  }

  async function inviteGuest(score, request) {
    try {
      const rows = await fetchBoard(score.mode);
      if (request !== scoreRequest) return;
      if (rows.length >= 10 && score.seconds >= rows[rows.length - 1].seconds) return;
      showOnlineScore("Bu süre ilk 10'a girebilir! Sıralamaya girmek için hesap aç.", 'Google ile giriş yap', async () => {
        if (!await signIn(score)) showOnlineScore('Giriş başlatılamadı. Tekrar dene.');
      });
    } catch {
      // Davet isteğe bağlıdır; sıralamaya ulaşılamazsa sonuç ekranı aynen kalır.
    }
  }

  document.addEventListener('oyun-bitti', ({ detail }) => {
    const request = ++scoreRequest;
    onlineScore.hidden = true;
    if (!detail.ranked) return;
    const score = { mode: detail.mode, seconds: detail.seconds };
    if (!user) inviteGuest(score, request);
    else if (nickname) submitFinishedScore(score, request);
    else showOnlineScore('Sıralamaya girmek için bir takma ad seç.', 'Takma ad seç', () => {
      writeSession(PENDING_KEY, JSON.stringify({ ...score, at: Date.now() }));
      openNicknameDialog();
    });
  });

  onlineScoreAction.addEventListener('click', async () => {
    onlineScoreAction.disabled = true;
    await scoreAction?.();
    onlineScoreAction.disabled = false;
  });
  accountButton.addEventListener('click', openAccount);
  $('#account-login').addEventListener('click', async () => {
    $('#account-status').textContent = 'Google açılıyor…';
    if (!await signIn()) $('#account-status').textContent = 'Giriş başlatılamadı. Tekrar dene.';
  });
  $('#account-rename').addEventListener('click', openNicknameDialog);
  $('#account-logout').addEventListener('click', async () => {
    await client.auth.signOut({ scope: 'local' });
    accountDialog.hidden = true;
  });
  $('#nickname-form').addEventListener('submit', saveNickname);
  $('#nickname-later').addEventListener('click', () => { nicknameDialog.hidden = true; });
  leaderboardButton.addEventListener('click', () => openLeaderboard());
  document.querySelectorAll('[data-board]').forEach((tab) => tab.addEventListener('click', () => {
    leaderboardNotice.hidden = true;
    renderBoard(tab.dataset.board);
  }));
  [[accountDialog, '#account-close'], [leaderboardDialog, '#leaderboard-close']].forEach(([dialog, closeButton]) => {
    $(closeButton).addEventListener('click', () => { dialog.hidden = true; });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.hidden = true; });
  });

  renderAccount();
  accountButton.hidden = false;
  leaderboardButton.hidden = false;

  if (readSession(RETURN_KEY)) {
    writeSession(RETURN_KEY, null);
    showScreen('mode-screen', { historyAction: 'replace' });
    if (loginFailed) {
      writeSession(PENDING_KEY, null);
      openAccount().then(() => { $('#account-status').textContent = 'Giriş tamamlanmadı. İstersen tekrar deneyebilirsin.'; });
    }
  }
})();
