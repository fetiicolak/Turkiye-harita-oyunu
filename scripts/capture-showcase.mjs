import { chromium } from '@playwright/test';
import ffmpegPath from 'ffmpeg-static';
import { mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

const port = 4180;
const baseURL = `http://127.0.0.1:${port}`;
const screenshots = join(process.cwd(), 'docs', 'screenshots');
const demoDir = join(process.cwd(), 'docs', 'demo');
const videoOnly = process.argv.includes('--video-only');
await mkdir(screenshots, { recursive: true });
await mkdir(demoDir, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port) },
  stdio: 'ignore',
  windowsHide: true
});

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: process.cwd(), stdio: 'ignore', windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} ${code} koduyla kapandı.`)));
  });
}

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch { /* Sunucu henüz hazır değil. */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Test sunucusu başlatılamadı.');
}

async function showPromoCard(page, { kicker, title, subtitle, variant = 'default' }, duration = 850, keepVisible = false) {
  await page.evaluate(({ kicker, title, subtitle, variant }) => {
    const card = document.createElement('div');
    card.id = 'showcase-promo-card';
    card.innerHTML = `
      <div class="showcase-promo-panel">
        <div class="showcase-promo-kicker">${kicker}</div>
        <strong>${title}</strong>
        <span>${subtitle}</span>
      </div>
    `;
    const isIntro = variant === 'intro';
    Object.assign(card.style, {
      position: 'fixed', inset: '0', zIndex: '99999', display: 'grid',
      placeContent: isIntro ? 'center start' : 'center', padding: isIntro ? '76px 92px' : '64px',
      textAlign: isIntro ? 'left' : 'center', color: '#f8f3e5',
      background: isIntro
        ? "linear-gradient(90deg, rgba(5, 29, 24, .96) 0%, rgba(8, 50, 40, .86) 48%, rgba(8, 42, 35, .40) 100%), url('assets/kapak-turkiye-kure.webp') center/cover"
        : 'radial-gradient(circle at 50% 35%, #1e6b55 0%, #0d322a 48%, #071c18 100%)',
      fontFamily: 'Arial, sans-serif', opacity: '0', transition: 'opacity 180ms ease'
    });
    const panel = card.querySelector('.showcase-promo-panel');
    Object.assign(panel.style, {
      display: 'grid', gap: '16px', maxWidth: isIntro ? '780px' : '900px',
      padding: isIntro ? '28px 0 30px 34px' : '0',
      borderLeft: isIntro ? '5px solid #e4b552' : '0'
    });
    const titleNode = card.querySelector('strong');
    Object.assign(titleNode.style, {
      fontFamily: isIntro ? 'Georgia, serif' : 'Arial, sans-serif',
      fontSize: isIntro ? '78px' : '72px', lineHeight: '0.95', letterSpacing: '-3px',
      textShadow: '0 8px 28px rgba(0, 0, 0, .32)'
    });
    const kickerNode = card.querySelector('.showcase-promo-kicker');
    Object.assign(kickerNode.style, { color: '#f1c76b', fontSize: '20px', fontWeight: '800', letterSpacing: '6px' });
    const subtitleNode = card.querySelector('span');
    Object.assign(subtitleNode.style, { fontSize: '25px', color: '#dbe9df', fontWeight: '600' });
    document.body.append(card);
    requestAnimationFrame(() => { card.style.opacity = '1'; });
  }, { kicker, title, subtitle, variant });
  await page.waitForTimeout(duration);
  if (keepVisible) return;
  await page.evaluate(() => {
    const card = document.querySelector('#showcase-promo-card');
    if (card) card.style.opacity = '0';
  });
  await page.waitForTimeout(190);
  await page.locator('#showcase-promo-card').evaluate((card) => card.remove());
}

try {
  await waitForServer();
  const browser = await chromium.launch();
  const introImage = join(demoDir, '.linkedin-intro.png');
  const welcomeImage = join(demoDir, '.linkedin-welcome.png');
  const tributeImage = join(demoDir, '.linkedin-tribute.png');
  const introContext = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
  const introPage = await introContext.newPage();
  await introPage.goto(baseURL);
  await introPage.evaluate(async () => {
    await document.fonts.load('700 70px "Playfair Display"');
    await document.fonts.ready;
  });
  await showPromoCard(introPage, {
    kicker: '81 İL · 4 OYUN',
    title: 'Türkiye’yi ne kadar tanıyorsun?',
    subtitle: 'Bilgini ölç, haritayı tamamla.',
    variant: 'intro'
  }, 250, true);
  await introPage.locator('#showcase-promo-card').screenshot({ path: introImage, animations: 'disabled' });
  await introPage.locator('#showcase-promo-card').evaluate((card) => card.remove());
  await introPage.locator('#welcome-title').evaluate((title) => {
    title.innerHTML = 'Türklerin ülkesi<br>Türkiye şehirler<br>oyununa<br>hoşgeldiniz.';
    Object.assign(title.style, { maxWidth: '720px', fontSize: '70px' });
  });
  await introPage.locator('#welcome-screen').screenshot({ path: welcomeImage, animations: 'disabled' });
  await introPage.locator('.press-key').click();
  await introPage.locator('#tribute-screen.is-active').waitFor({ state: 'visible' });
  await introPage.waitForTimeout(650);
  await introPage.locator('#tribute-screen').screenshot({ path: tributeImage, animations: 'disabled' });
  await introContext.close();

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    serviceWorkers: 'block',
    recordVideo: { dir: demoDir, size: { width: 1280, height: 720 } }
  });
  const recordingStartedAt = performance.now();
  const page = await context.newPage();
  await page.goto(baseURL);
  await page.evaluate(async () => {
    await document.fonts.load('700 96px "Playfair Display"');
    await document.fonts.load('italic 700 96px "Playfair Display"');
    await document.fonts.ready;
  });
  if (!videoOnly) await page.screenshot({ path: join(screenshots, 'ana-sayfa.png') });
  await page.locator('.press-key').click();
  await page.locator('#tribute-screen.is-active').waitFor({ state: 'visible' });
  await page.waitForTimeout(650);
  const mainStartSeconds = Math.max(0, ((performance.now() - recordingStartedAt) / 1000) + 0.61).toFixed(2);
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: 'Oyunları keşfet' }).click();
  await page.waitForTimeout(700);
  if (!videoOnly) await page.screenshot({ path: join(screenshots, 'oyun-secimi.png') });
  await page.locator('#reference-map-button').click();
  await page.waitForTimeout(900);
  await page.locator('#reference-map-close').click();
  await page.waitForTimeout(250);
  await page.locator('[data-mode="fill"]').click();
  await page.locator('#start-game-button').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
  await page.locator('#start-game-button').click();
  for (const city of ['Burdur', 'İstanbul', 'Ankara', 'Antalya', 'İzmir']) {
    await page.locator('#answer-input').fill(city);
    await page.locator('#answer-form').evaluate((form) => form.requestSubmit());
    await page.waitForTimeout(260);
  }
  if (!videoOnly) await page.screenshot({ path: join(screenshots, 'oyun-ekrani.png') });
  await page.waitForTimeout(450);
  await showPromoCard(page, {
    kicker: 'HEMEN DENE',
    title: 'Türkiye Harita Oyunu',
    subtitle: 'fetiicolak.github.io/Turkiye-harita-oyunu'
  }, 900, true);
  const video = page.video();
  await context.close();
  const rawVideo = await video.path();
  const linkedInVideo = join(demoDir, 'turkiye-harita-oyunu-linkedin.mp4');
  await rm(linkedInVideo, { force: true });
  await run(ffmpegPath, [
    '-y', '-loop', '1', '-t', '1.30', '-i', introImage,
    '-loop', '1', '-t', '1.05', '-i', welcomeImage,
    '-loop', '1', '-t', '0.90', '-i', tributeImage,
    '-i', rawVideo,
    '-filter_complex',
    '[0:v]scale=1280:720,fps=25,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[intro];' +
    '[1:v]scale=1280:720,fps=25,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[welcome];' +
    '[2:v]scale=1280:720,fps=25,format=yuv420p,setsar=1,setpts=PTS-STARTPTS[tribute];' +
    `[3:v]trim=start=${mainStartSeconds},setpts=PTS-STARTPTS,scale=1280:720,fps=25,format=yuv420p,setsar=1[main];` +
    '[intro][welcome][tribute][main]concat=n=4:v=1:a=0[outv]',
    '-map', '[outv]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', '-an', linkedInVideo
  ]);
  await rm(rawVideo, { force: true });
  await rm(introImage, { force: true });
  await rm(welcomeImage, { force: true });
  await rm(tributeImage, { force: true });

  if (!videoOnly) {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(`${baseURL}/#oyunlar`);
    await mobilePage.screenshot({ path: join(screenshots, 'mobil-oyun-secimi.png'), fullPage: true });
    await mobile.close();
  }
  await browser.close();
  process.stdout.write(`Vitrin dosyaları oluşturuldu: ${screenshots} ve ${linkedInVideo}\n`);
} finally {
  server.kill();
}
