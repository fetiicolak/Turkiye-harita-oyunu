import { expect, test } from '@playwright/test';

// Testler gerçek projeye bağlanmaz: ayar dosyası ve tüm Supabase istekleri taklit edilir.
const SUPABASE_URL = 'https://sahte-proje.supabase.co';
const USER = { id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', email: 'oyuncu@example.com', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const session = () => {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: USER.id, exp: expiresAt })}.aW16YQ`, refresh_token: 'sahte', token_type: 'bearer', expires_in: 3600, expires_at: expiresAt, user: USER };
};

async function mockSupabase(page, { nickname = null, board = [], submit, signedIn = false } = {}) {
  const server = { nickname, submitted: [], profileWrites: [], takenNames: ['alinmis'] };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const json = (route, body, status = 200) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route('**/config.js*', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.HARITA_CONFIG = { supabaseUrl: '${SUPABASE_URL}', supabaseKey: 'sb_publishable_sahte' };`
  }));
  await page.route(`${SUPABASE_URL}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/auth/v1/authorize') {
      server.authorize = url.searchParams;
      const target = new URL(url.searchParams.get('redirect_to'));
      if (server.denyLogin) target.searchParams.set('error', 'access_denied');
      else target.searchParams.set('code', 'sahte-kod');
      return route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(target.href)})</script>` });
    }
    if (url.pathname === '/auth/v1/token') return json(route, session());
    if (url.pathname === '/auth/v1/logout') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/rest/v1/rpc/leaderboard') return json(route, board);
    if (url.pathname === '/rest/v1/rpc/submit_score') {
      const body = request.postDataJSON();
      server.submitted.push(body);
      if (submit) return json(route, submit.body, submit.status);
      return json(route, { saved: true, best: 125, improved: true });
    }
    if (url.pathname === '/rest/v1/profiles') {
      if (request.method() === 'GET') return json(route, server.nickname ? [{ nickname: server.nickname }] : []);
      const body = request.postDataJSON();
      if (server.takenNames.includes(body.nickname)) return json(route, { code: '23505', message: 'duplicate key' }, 409);
      server.profileWrites.push({ method: request.method(), body });
      server.nickname = body.nickname;
      return route.fulfill({ status: 201, headers: cors });
    }
    return json(route, { message: `Beklenmeyen istek: ${url.pathname}` }, 500);
  });
  if (signedIn) {
    await page.addInitScript((value) => localStorage.setItem('sb-sahte-proje-auth-token', value), JSON.stringify(session()));
  }
  return server;
}

async function playFill(page, { disableTimer = false, count = 81 } = {}) {
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  if (disableTimer) {
    await page.locator('#timer-disable').click();
    await page.locator('#timer-disable').click();
  }
  await page.evaluate(async (limit) => {
    const geo = await fetch('assets/turkiye_iller.geojson').then((response) => response.json());
    geo.features.slice(0, limit).forEach((feature) => {
      document.querySelector('#answer-input').value = feature.properties.il_adi;
      document.querySelector('#answer-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
  }, count);
}

const fullBoard = Array.from({ length: 10 }, (_, index) => ({ rank: index + 1, nickname: `Oyuncu ${index + 1}`, seconds: 100 + index, updated_at: '2026-01-01T00:00:00Z' }));

test('Supabase ayarı yokken hesap arayüzü gizli kalır ve oyun çalışır', async ({ page }) => {
  await page.route('**/config.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: "window.HARITA_CONFIG = { supabaseUrl: '', supabaseKey: '' };" }));
  await page.goto('/#oyunlar');
  await expect(page.locator('#account-button')).toBeHidden();
  await expect(page.locator('#leaderboard-button')).toBeHidden();
  await playFill(page);
  await expect(page.locator('#finish-dialog')).toBeVisible();
  await expect(page.locator('#online-score')).toBeHidden();
});

test('sıralama misafire açıktır ve takma adları metin olarak gösterir', async ({ page }) => {
  await mockSupabase(page, { board: [{ rank: 1, nickname: '<img src=x>', seconds: 125, updated_at: '2026-01-01T00:00:00Z' }] });
  await page.goto('/#oyunlar');
  await page.locator('#leaderboard-button').click();
  await expect(page.locator('.board-row')).toHaveCount(1);
  await expect(page.locator('.board-row')).toContainText('<img src=x>');
  await expect(page.locator('.board-row')).toContainText('02:05');
  await page.locator('[data-board="plate"]').click();
  await expect(page.locator('[data-board="plate"]')).toHaveAttribute('aria-pressed', 'true');
});

test('misafir girişten dönünce takma ad seçer ve bekleyen süresi gönderilir', async ({ page }) => {
  const server = await mockSupabase(page);
  await page.goto('/#oyunlar');
  await playFill(page);
  await expect(page.locator('#online-score-text')).toContainText('ilk 10');
  expect(server.submitted).toEqual([]);
  await page.locator('#online-score-action').click();

  await expect(page.locator('#nickname-dialog')).toBeVisible();
  expect(server.authorize.get('provider')).toBe('google');
  expect(server.authorize.get('code_challenge')).toBeTruthy();
  await expect(page.locator('#mode-screen')).toHaveClass(/is-active/);
  expect(new URL(page.url()).search).toBe('');

  await page.locator('#nickname-input').fill('a!');
  await page.locator('#nickname-save').click();
  await expect(page.locator('#nickname-status')).toContainText('3-20 karakter');
  await page.locator('#nickname-input').fill('alinmis');
  await page.locator('#nickname-save').click();
  await expect(page.locator('#nickname-status')).toContainText('alınmış');
  await page.locator('#nickname-input').fill('Çağrı 07');
  await page.locator('#nickname-save').click();

  await expect(page.locator('#leaderboard-notice')).toContainText('02:05');
  expect(server.profileWrites).toEqual([{ method: 'POST', body: { id: USER.id, nickname: 'Çağrı 07' } }]);
  expect(server.submitted).toHaveLength(1);
  expect(server.submitted[0].p_mode).toBe('fill');
  await page.locator('#leaderboard-close').click();
  await expect(page.locator('#account-title')).toHaveText('Çağrı 07');
});

test('ilk 10 dışında kalan misafire davet gösterilmez', async ({ page }) => {
  await mockSupabase(page, { board: fullBoard.map((row) => ({ ...row, seconds: 0 })) });
  await page.goto('/#oyunlar');
  const response = page.waitForResponse('**/rpc/leaderboard');
  await playFill(page);
  await response;
  await expect(page.locator('#finish-dialog')).toBeVisible();
  await expect(page.locator('#online-score')).toBeHidden();
});

test('Google girişinden vazgeçilince açıklama gösterilir ve adres temizlenir', async ({ page }) => {
  const server = await mockSupabase(page);
  server.denyLogin = true;
  await page.goto('/#oyunlar');
  await page.locator('#account-button').click();
  await page.locator('#account-login').click();
  await expect(page.locator('#account-status')).toContainText('Giriş tamamlanmadı');
  expect(new URL(page.url()).search).toBe('');
});

test('girişli oyuncunun tam oyunu gönderilir', async ({ page }) => {
  const server = await mockSupabase(page, { nickname: 'Kaptan', signedIn: true });
  await page.goto('/#oyunlar');
  await expect(page.locator('#account-title')).toHaveText('Kaptan');
  await playFill(page);
  await expect(page.locator('#online-score-text')).toContainText('sıralamaya gönderildi');
  expect(server.submitted).toHaveLength(1);
});

test('erken bitirilen ve süresi kapatılan oyunlar gönderilmez', async ({ page }) => {
  const server = await mockSupabase(page, { nickname: 'Kaptan', signedIn: true });
  await page.goto('/#oyunlar');
  await expect(page.locator('#account-title')).toHaveText('Kaptan');
  await playFill(page, { count: 5 });
  await page.locator('#exit-button').click();
  await page.locator('#exit-finish').click();
  await expect(page.locator('#finish-dialog')).toBeVisible();
  await expect(page.locator('#online-score')).toBeHidden();
  await page.locator('#finish-menu').click();
  await playFill(page, { disableTimer: true });
  await expect(page.locator('#finish-title')).toHaveText('81 ilin hepsi sende.');
  await expect(page.locator('#online-score')).toBeHidden();
  expect(server.submitted).toEqual([]);
});

test('sunucunun ret nedeni gösterilir, teknik hatada tekrar denenebilir', async ({ page }) => {
  const submit = { status: 400, body: { code: 'P0001', message: 'Süre kabul edilmedi.' } };
  const server = await mockSupabase(page, { nickname: 'Kaptan', signedIn: true, submit });
  await page.goto('/#oyunlar');
  await expect(page.locator('#account-title')).toHaveText('Kaptan');
  await playFill(page);
  await expect(page.locator('#online-score-text')).toContainText('Süre kabul edilmedi.');
  await expect(page.locator('#online-score-action')).toBeHidden();

  Object.assign(submit, { status: 500, body: { message: 'hata' } });
  await page.locator('#finish-restart').click();
  await page.locator('#start-game-button').click();
  await page.locator('#exit-button').click();
  await page.locator('#exit-direct').click();
  await playFill(page);
  await expect(page.locator('#online-score-action')).toHaveText('Tekrar gönder');
  Object.assign(submit, { status: 200, body: { saved: true, best: 90, improved: false } });
  await page.locator('#online-score-action').click();
  await expect(page.locator('#online-score-text')).toContainText('01:30');
  expect(server.submitted.length).toBeGreaterThanOrEqual(3);
});

test('oyuncu takma adını değiştirip çıkış yapabilir', async ({ page }) => {
  const server = await mockSupabase(page, { nickname: 'Kaptan', signedIn: true });
  await page.goto('/#oyunlar');
  await expect(page.locator('#account-title')).toHaveText('Kaptan');
  await page.locator('#account-button').click();
  await page.locator('#account-rename').click();
  await page.locator('#nickname-input').fill('Yeni Ad');
  await page.locator('#nickname-save').click();
  await expect(page.locator('#account-title')).toHaveText('Yeni Ad');
  expect(server.profileWrites[0]).toEqual({ method: 'PATCH', body: { nickname: 'Yeni Ad' } });
  await page.locator('#account-button').click();
  await page.locator('#account-logout').click();
  await expect(page.locator('#account-title')).toHaveText('Google ile giriş');
});
