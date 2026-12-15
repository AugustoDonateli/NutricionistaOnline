// Teste de ponta a ponta da versão web: cadastro completo, todas as telas,
// metas manuais, mudança de perfil, exportação de dados e 3 semanas simuladas até o ajuste semanal.
// Uso: npx expo export -p web && node scripts/serve.mjs dist 8081 & node e2e/fluxo.cjs http://localhost:8081
// Precisa do Playwright com o Chromium instalado.
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const S = process.env.SHOTS || path.join(process.cwd(), 'e2e-shots');
fs.mkdirSync(S, { recursive: true });
let failed = 0;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${page.url()}] ` + m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(`[${page.url()}] pageerror: ` + e.message));
  const base = process.argv[2] || 'http://localhost:8081';
  const shot = async (n) => { await page.waitForTimeout(700); await page.screenshot({ path: `${S}/${n}.png`, fullPage: false }); };
  const click = async (text, opts = {}) => {
    const loc = page.getByText(text, { exact: opts.exact ?? true }).filter({ visible: true }).nth(opts.nth ?? 0);
    await loc.scrollIntoViewIfNeeded({ timeout: 5000 });
    await loc.click({ timeout: 5000 });
    await page.waitForTimeout(opts.wait ?? 400);
  };
  const step = async (name, fn) => {
    try { await fn(); console.log('OK  ', name); }
    catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n')[0]); await shot('fail-' + name.replace(/\W+/g, '_')); }
  };
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await step('boas-vindas', async () => { await shot('00-welcome'); await click('Começar agora'); });
  await step('objetivo', async () => { await click('Perder gordura'); await click('Continuar'); });
  await step('corpo', async () => {
    await click('Masculino');
    await page.getByPlaceholder('Ex.: 27').fill('28');
    await page.getByPlaceholder('172').fill('178');
    await page.getByPlaceholder('78,5').fill('84');
    await shot('02-corpo');
    await click('Continuar');
  });
  await step('treino', async () => { await click('4x'); await click('Noite'); await click('Intermediário'); await click('Levemente ativo'); await shot('03-treino'); await click('Continuar'); });
  await step('saude', async () => {
    await click('Nenhuma');
    const nao = page.getByText('Não', { exact: true }).filter({ visible: true });
    const n = await nao.count();
    for (let i = 0; i < n; i++) await nao.nth(i).click();
    await shot('04-saude');
    await click('Continuar');
  });
  await step('primeiro prato', async () => { await shot('05-prato'); await click('Quero personalizar meu plano'); });
  await step('preferencias', async () => { await click('Ver minhas metas'); });
  await step('metas', async () => { await shot('06-metas'); await click('Entendi que o app é educativo', { exact: false }); await click('Começar meu plano', { wait: 1500 }); });
  await step('hoje', async () => { await shot('07-hoje'); });
  for (const [tab, file] of [['Cardápio', '08-cardapio'], ['Progresso', '09-progresso'], ['Coach', '10-coach']]) {
    await step('aba ' + tab, async () => { await page.getByRole('tab', { name: tab }).click({ timeout: 5000 }).catch(async () => click(tab, { nth: 0 })); await page.waitForTimeout(1000); await shot(file); });
  }
  // Montador de prato: outra opção, trocar uma peça, registrar
  await step('montador: trocar peça e registrar', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await page.goto(`${base}/prato/${today}/almoco`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await click('Outra opção');
    const body = await page.locator('body').innerText();
    const name = body.split('ajustar ou trocar.')[1].trim().split('\n')[0];
    await page.getByText(name, { exact: true }).filter({ visible: true }).last().click({ timeout: 5000 });
    await page.waitForTimeout(500);
    await click('Trocar');
    await page.waitForTimeout(600);
    const sheet = await page.locator('body').innerText();
    const alt = sheet.split('As porções já vêm recalculadas para bater a meta.').pop().trim().split('\n')[0];
    await page.getByText(alt, { exact: true }).filter({ visible: true }).last().click({ timeout: 5000 });
    await page.waitForTimeout(600);
    await shot('15-montador-trocado');
    await click('Comi este prato', { wait: 800 });
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const m = (await page.locator('body').innerText()).match(/Comido\s*\n?\s*([\d.]+) kcal/);
    if (!m || m[1] === '0') throw new Error('prato não foi registrado');
    console.log(`     trocou ${name} por ${alt}; comido ${m[1]} kcal`);
  });
  const routes = ['/perfil', '/perfil/dados', '/perfil/preferencias', '/perfil/metas', '/perfil/lembretes', '/perfil/privacidade', '/conta', '/sobre', '/premium', '/compras', '/despensa', '/favoritos', '/peso', '/medidas', '/fotos', '/checkin', '/ia/texto', '/alimento/buscar'];
  for (const r of routes) {
    await step('rota ' + r, async () => {
      await page.goto(base + r, { waitUntil: 'networkidle' });
      await page.waitForTimeout(900);
      const body = await page.locator('body').innerText();
      if (/Unmatched Route|This screen doesn't exist/i.test(body)) throw new Error('rota não encontrada');
      await shot('r' + r.replace(/\//g, '_'));
    });
  }
  // metas: alternar para manual e ver alerta de calorias baixas
  await step('metas manual', async () => {
    await page.goto(base + '/perfil/metas', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await click('Do meu jeito');
    const kcal = page.locator('input').filter({ visible: true }).first();
    await kcal.fill('1200');
    await page.waitForTimeout(400);
    await shot('11-metas-manual-baixo');
    const txt = await page.locator('body').innerText();
    if (!/mínimo seguro/.test(txt)) throw new Error('alerta de mínimo não apareceu');
  });
  await step('metas manual ok + salvar', async () => {
    const kcal = page.locator('input').filter({ visible: true }).first();
    await kcal.fill('2300');
    await page.waitForTimeout(300);
    await click('Salvar metas', { wait: 1200 });
    await page.goto(base + '/perfil', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const txt = await page.locator('body').innerText();
    if (!/Metas manuais/.test(txt)) throw new Error('modo manual não salvo');
    await shot('12-perfil-manual');
  });
  await step('dados: mudar peso', async () => {
    await page.goto(base + '/perfil/dados', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const peso = page.locator('input').filter({ visible: true }).nth(2);
    await peso.fill('82');
    await page.waitForTimeout(300);
    await shot('13-dados-preview');
    await click('Salvar', { wait: 800 });
    await shot('14-dialog-manual');
    await click('Recalcular', { wait: 1200 });
    await page.goto(base + '/perfil', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const txt = await page.locator('body').innerText();
    if (!/Metas automáticas/.test(txt) || !/82 kg/.test(txt)) throw new Error('perfil não atualizado: ' + txt.slice(0, 200));
  });
  await step('exportar dados', async () => {
    await page.goto(base + '/perfil/privacidade', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), click('Baixar meus dados')]);
    const p = await dl.path();
    const j = JSON.parse(require('fs').readFileSync(p, 'utf8'));
    if (!j.perfil?.profile?.weightKg) throw new Error('export sem perfil');
    console.log('     export keys:', Object.keys(j).join(','));
  });

  // Simula 3 semanas de uso: peso parado em 84 kg e diário completo. O ajuste semanal deve sugerir menos calorias.
  await step('simular 3 semanas', async () => {
    await page.evaluate(() => {
      const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
      const read = (k) => JSON.parse(localStorage.getItem(k));
      const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      const prof = read('prato.profile');
      prof.state.goals.lastChangeAt = day(-21);
      prof.state.goals.startedAt = day(-21);
      write('prato.profile', prof);
      const now = Date.now();
      const prog = read('prato.progress') ?? { state: { weights: {}, measures: {}, photos: {}, checkins: {} }, version: 1 };
      for (let i = -21; i <= 0; i++) {
        const id = 'w' + i;
        prog.state.weights[id] = { id, date: day(i), kg: Math.round((84 + Math.sin(i) * 0.4) * 10) / 10, updatedAt: now };
      }
      write('prato.progress', prog);
      const diary = read('prato.diary') ?? { state: { entries: {}, water: {} }, version: 1 };
      const kcal = prof.state.goals.base.kcal;
      for (let i = -21; i <= -1; i++) {
        for (const slot of ['cafe', 'almoco', 'lanche_tarde', 'jantar']) {
          const id = `e${i}${slot}`;
          const k = Math.round(kcal / 4);
          diary.state.entries[id] = { id, date: day(i), slot, foodId: 'rapido', grams: 0, name: 'Refeição', macros: { kcal: k, protein: 45, carbs: 50, fat: 15, fiber: 6 }, source: 'rapido', createdAt: now, updatedAt: now };
        }
      }
      write('prato.diary', diary);
    });
    await page.goto(base + '/checkin', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await shot('20-checkin');
    const txt = await page.locator('body').innerText();
    if (!/Aplicar ajuste/.test(txt)) throw new Error('sem sugestão de ajuste: ' + txt.slice(0, 300).replace(/\n/g, ' '));
  });
  await step('aplicar ajuste', async () => {
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem('prato.profile')).state.goals.base.kcal);
    await click('Aplicar ajuste', { wait: 1500 });
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('prato.profile')).state.goals.base.kcal);
    console.log(`     meta: ${before} -> ${after} kcal`);
    if (!(after < before && before - after <= 250)) throw new Error(`ajuste inesperado ${before} -> ${after}`);
  });
  await step('perfil mantém ajuste aprendido', async () => {
    await page.goto(base + '/perfil/metas', { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const txt = await page.locator('body').innerText();
    if (!/Ajuste aprendido/.test(txt)) throw new Error('aviso de ajuste aprendido não apareceu');
    await shot('21-metas-aprendido');
  });
  console.log('\nERROS DO CONSOLE (' + errors.length + '):\n' + [...new Set(errors)].slice(0, 25).join('\n'));
  await browser.close();
  if (failed || errors.length) process.exit(1);
})();
