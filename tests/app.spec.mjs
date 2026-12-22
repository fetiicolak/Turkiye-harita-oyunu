import { expect, test } from '@playwright/test';

// Bu testler gerçek Supabase projesine bağlanmaz; hesap testleri account.spec.mjs içindedir.
const disableAccounts = (page) => page.route('**/config.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.HARITA_CONFIG = {};' }));
test.beforeEach(({ page }) => disableAccounts(page));

test('tanıtım akışı ve başlamamış oyundan doğrudan çıkış çalışır', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#welcome-screen')).toHaveClass(/is-active/);
  await page.keyboard.press('A');
  await expect(page.locator('#tribute-screen')).toHaveClass(/is-active/);
  await expect(page.locator('#tribute-map .province')).toHaveCount(81);
  await expect.poll(() => page.locator('#tribute-screen').evaluate((element) => getComputedStyle(element).backgroundImage)).toContain('ataturk-portre.webp');
  await page.keyboard.press('A');
  await expect(page.locator('#mode-screen')).toHaveClass(/is-active/);
  await page.locator('[data-mode="locate"]').click();
  await expect(page.locator('#game-screen')).toHaveClass(/is-active/);
  await expect(page.locator('#timer')).toHaveText('00:00');
  await page.locator('#exit-button').click();
  await expect(page.locator('#mode-screen')).toHaveClass(/is-active/);
  await expect(page.locator('#exit-dialog')).toBeHidden();
});

test('dört oyun modu açılır ve Başla düğmesi süreyi etkinleştirir', async ({ page }) => {
  for (const mode of ['locate', 'fill', 'listen', 'plate']) {
    await page.goto('/#oyunlar');
    await page.locator(`[data-mode="${mode}"]`).click();
    await expect(page.locator('#start-game-button')).toBeVisible();
    await page.locator('#start-game-button').click();
    await expect(page.locator('#start-game-button')).toBeHidden();
    await expect(page.locator('#dynamic-controls')).not.toHaveAttribute('inert', '');
  }
});

test('yalnızca doğru bilinen illerin adı haritada gösterilir', async ({ page }) => {
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  await expect(page.locator('#turkey-map .province title')).toHaveCount(0);
  await page.locator('#answer-input').fill('Burdur');
  await page.locator('#answer-form').press('Enter');
  const completedProvince = page.locator('#turkey-map .province.correct');
  await expect(completedProvince.locator('title')).toHaveText('Burdur');
  await expect(page.locator('#turkey-map .province:not(.correct) title')).toHaveCount(0);
});

test('Dinle ve Bul doğru ve yanlış seçimlerde farklı sesler çalar', async ({ page }) => {
  await page.addInitScript(() => {
    window.__feedbackFrequencies = [];
    window.AudioContext = class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      createOscillator() {
        return {
          frequency: { setValueAtTime: (value) => window.__feedbackFrequencies.push(value) },
          connect() {}, start() {}, stop() {}, type: ''
        };
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
      }
      resume() {}
    };
  });
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="listen"]').click();
  await page.locator('#start-game-button').click();
  const targetName = await page.locator('#spoken-city strong').textContent();
  const targetPlate = await page.evaluate(async (name) => {
    const geo = await fetch('assets/turkiye_iller.geojson').then((response) => response.json());
    return Number(geo.features.find((feature) => feature.properties.il_adi === name).properties.plaka);
  }, targetName);
  const wrongPlate = targetPlate === 1 ? 2 : 1;

  await page.locator(`[data-plate="${wrongPlate}"]`).click();
  await expect.poll(() => page.evaluate(() => window.__feedbackFrequencies)).toEqual([220, 164.81]);
  await page.locator(`[data-plate="${targetPlate}"]`).click();
  await expect.poll(() => page.evaluate(() => window.__feedbackFrequencies)).toEqual([220, 164.81, 523.25, 659.25, 783.99]);
});

test('kaydedilmiş sonuç rekor penceresinde görünür', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem('turkiye-harita-sureleri', JSON.stringify([
      { mode: 'fill', seconds: 95, completed: 81, savedAt: '2026-11-20T12:00:00.000Z' }
    ]));
  });
  await page.goto('/#oyunlar');
  await page.locator('#records-button').click();
  expect(pageErrors).toEqual([]);
  await expect(page.locator('#records-dialog')).toBeVisible();
  await expect(page.locator('.record-row')).toContainText("81'i Doldur");
  await expect(page.locator('.record-row')).toContainText('01:35');
});

test('örnek harita 81 ilin adını ve plakasını oyun başlatmadan gösterir', async ({ page }) => {
  await page.goto('/#oyunlar');
  await page.locator('#reference-map-button').click();
  await expect(page.locator('#reference-map-dialog')).toBeVisible();
  await expect(page.locator('#reference-map .reference-province')).toHaveCount(81);
  await expect(page.locator('#reference-map .reference-label')).toHaveCount(81);
  await expect(page.locator('[data-reference-label="15"]')).toContainText('15');
  await expect(page.locator('[data-reference-label="15"]')).toContainText('Burdur');
  await expect(page.locator('#game-screen')).not.toHaveClass(/is-active/);
  await expect(page.locator('#timer')).toHaveText('00:00');
  await page.locator('#reference-map-close').click();
  await expect(page.locator('#reference-map-dialog')).toBeHidden();
});

test('örnek harita ve kişisel rekorlar düğmeleri oyun kartlarının altında hizalanır', async ({ page }) => {
  await page.goto('/#oyunlar');
  const navBox = await page.locator('#mode-screen .screen-nav').boundingBox();
  const referenceBox = await page.locator('#reference-map-button').boundingBox();
  const recordBox = await page.locator('#records-button').boundingBox();
  const secondCardBox = await page.locator('.mode-card').nth(1).boundingBox();
  const thirdCardBox = await page.locator('.mode-card').nth(2).boundingBox();

  expect(navBox).not.toBeNull();
  expect(referenceBox).not.toBeNull();
  expect(recordBox).not.toBeNull();
  expect(secondCardBox).not.toBeNull();
  expect(thirdCardBox).not.toBeNull();
  expect(referenceBox.y).toBeGreaterThan(secondCardBox.y + secondCardBox.height);
  expect(recordBox.y).toBeGreaterThan(secondCardBox.y + secondCardBox.height);
  expect(recordBox.y).toBeGreaterThan(navBox.y + navBox.height);

  const referenceCenter = referenceBox.x + referenceBox.width / 2;
  const recordCenter = recordBox.x + recordBox.width / 2;
  expect(Math.abs(referenceCenter - (secondCardBox.x + secondCardBox.width / 2))).toBeLessThan(3);
  expect(Math.abs(recordCenter - (thirdCardBox.x + thirdCardBox.width / 2))).toBeLessThan(3);
});

test('tablet dokunma hareketiyle sayfalar arasında ilerler ve geri döner', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await disableAccounts(page);
  await page.goto('http://127.0.0.1:4173/');
  await expect(page.locator('#welcome-screen .screen-nav button small').last()).toBeVisible();
  await page.locator('#welcome-screen').evaluate((screen) => {
    const start = new Event('touchstart', { bubbles: true });
    Object.defineProperty(start, 'changedTouches', { value: [{ clientX: 700, clientY: 500 }] });
    screen.dispatchEvent(start);
    const end = new Event('touchend', { bubbles: true });
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 120, clientY: 510 }] });
    screen.dispatchEvent(end);
  });
  await expect(page.locator('#tribute-screen')).toHaveClass(/is-active/);
  await page.locator('#tribute-screen').evaluate((screen) => {
    const start = new Event('touchstart', { bubbles: true });
    Object.defineProperty(start, 'changedTouches', { value: [{ clientX: 120, clientY: 500 }] });
    screen.dispatchEvent(start);
    const end = new Event('touchend', { bubbles: true });
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 700, clientY: 510 }] });
    screen.dispatchEvent(end);
  });
  await expect(page.locator('#welcome-screen')).toHaveClass(/is-active/);
  await context.close();
});

test('masaüstünde kaydırma açıklamaları gizlidir ve sosyal etiketler hazırdır', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.screen-nav button small').last()).toBeHidden();
  await expect(page.locator('link[rel="preload"][href="assets/kapak-turkiye-kure.webp"]')).toHaveCount(1);
  await expect(page.locator('link[rel="preload"][href="assets/ataturk-portre.webp"]')).toHaveCount(1);
  await expect(page.locator('link[rel="preload"][href="assets/turkiye_iller.geojson"]')).toHaveCount(1);
  await expect.poll(() => page.locator('#welcome-screen').evaluate((element) => getComputedStyle(element).backgroundImage)).toContain('kapak-turkiye-kure.webp');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /linkedin-preview\.png$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
});

test('81 il tamamlanınca sonuç kaydedilir ve paylaşılır', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => { window.__sharedResult = data; }
    });
  });
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  await page.evaluate(async () => {
    const geo = await fetch('assets/turkiye_iller.geojson').then((response) => response.json());
    const form = document.querySelector('#answer-form');
    const input = document.querySelector('#answer-input');
    geo.features.forEach((feature) => {
      input.value = feature.properties.il_adi;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
  });
  await expect(page.locator('#finish-dialog')).toBeVisible();
  await expect(page.locator('#finish-title')).toHaveText('81 ilin hepsi sende.');
  await page.locator('#save-time-yes').click();
  await expect(page.locator('#save-time-status')).toContainText('kaydedildi');
  await page.locator('#share-result').click();
  await expect.poll(() => page.evaluate(() => window.__sharedResult?.text)).toContain('81 / 81');
});

test('oyun seçilmeden açılan oyun adresi oyun seçimine yönlenir', async ({ page }) => {
  await page.goto('/#oyun');
  await expect(page.locator('#mode-screen')).toHaveClass(/is-active/);
  await expect(page).toHaveURL(/#oyunlar$/);
});

test('Dinle ve Bul il adını kayıtlı ses dosyasından çalar', async ({ page }) => {
  await page.addInitScript(() => {
    window.__played = [];
    HTMLMediaElement.prototype.play = function play() { window.__played.push(this.src); return Promise.resolve(); };
  });
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="listen"]').click();
  await page.locator('#start-game-button').click();
  const targetName = await page.locator('#spoken-city strong').textContent();
  const targetPlate = await page.evaluate(async (name) => {
    const geo = await fetch('assets/turkiye_iller.geojson').then((response) => response.json());
    return Number(geo.features.find((feature) => feature.properties.il_adi === name).properties.plaka);
  }, targetName);
  await expect.poll(() => page.evaluate(() => window.__played.at(-1))).toContain(`assets/sesler/${String(targetPlate).padStart(2, '0')}.mp3`);
  const audio = await page.request.get(`/assets/sesler/${String(targetPlate).padStart(2, '0')}.mp3`);
  expect(audio.ok()).toBeTruthy();
});

test('ses dosyası yüklenemezse en kaliteli Türkçe cihaz sesine döner', async ({ page }) => {
  await page.route('**/assets/sesler/*.mp3', (route) => route.abort());
  await page.addInitScript(() => {
    window.__spoken = [];
    const voices = [
      { name: 'English Voice', lang: 'en-US', localService: true },
      { name: 'Basic Turkish', lang: 'tr-TR', localService: true },
      { name: 'Microsoft Emel Online (Natural) - Turkish', lang: 'tr-TR', localService: false }
    ];
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', {
      value: { getVoices: () => voices, cancel() {}, speak: (utterance) => window.__spoken.push(utterance), addEventListener() {} }
    });
  });
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="listen"]').click();
  await page.locator('#start-game-button').click();
  await expect.poll(() => page.evaluate(() => window.__spoken.at(-1)?.voice?.name)).toBe('Microsoft Emel Online (Natural) - Turkish');
});

test('süre durdurulunca cevap verilemez, devam edince oyun sürer', async ({ page }) => {
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  await page.locator('#timer-pause').click();
  await expect(page.locator('#map-shell')).toHaveClass(/is-paused/);
  await expect(page.locator('#dynamic-controls')).toHaveAttribute('inert', '');
  await page.locator('#answer-form').evaluate((form) => form.requestSubmit());
  await page.locator('#answer-input').evaluate((input) => { input.value = 'Burdur'; input.form.requestSubmit(); });
  await expect(page.locator('#progress')).toHaveText('0 / 81');
  await page.locator('#timer-pause').click();
  await expect(page.locator('#map-shell')).not.toHaveClass(/is-paused/);
  await page.locator('#answer-input').fill('Burdur');
  await page.locator('#answer-form').press('Enter');
  await expect(page.locator('#progress')).toHaveText('1 / 81');
});

test('süre bir kez kapatılan oyunun süresi rekor olarak kaydedilmez', async ({ page }) => {
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  await page.locator('#timer-disable').click();
  await page.locator('#timer-disable').click();
  await page.locator('#answer-input').fill('Burdur');
  await page.locator('#answer-form').press('Enter');
  await page.locator('#exit-button').click();
  await page.locator('#exit-finish').click();
  await page.locator('#save-time-yes').click();
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('turkiye-harita-sureleri')));
  expect(records.at(-1).seconds).toBeNull();
  expect(records.at(-1).completed).toBe(1);
});

test('sık durdurup devam etmek süreyi kısaltmaz', async ({ page }) => {
  await page.clock.install();
  await page.goto('/#oyunlar');
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').click();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await page.locator('#timer-pause').click();
  const seconds = async () => {
    const [minute, second] = (await page.locator('#timer').textContent()).split(':').map(Number);
    return minute * 60 + second;
  };
  const before = await seconds();
  for (let round = 0; round < 10; round++) {
    await page.locator('#timer-pause').click();
    await page.clock.runFor(900);
    await page.locator('#timer-pause').click();
  }
  expect(await seconds() - before).toBeGreaterThanOrEqual(9);
});

test('gizlilik sayfası ana sayfadan açılır ve oyuna geri döner', async ({ page }) => {
  await page.goto('/');
  await page.locator('#welcome-screen .privacy-link a').click();
  await expect(page.locator('h1')).toContainText('KVKK');
  await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
  await page.getByRole('link', { name: 'Oyuna dön' }).click();
  await expect(page.locator('#welcome-screen')).toHaveClass(/is-active/);
});
