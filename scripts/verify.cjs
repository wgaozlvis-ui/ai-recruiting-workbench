'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const root = path.resolve(__dirname, '..');
const outPath = path.join(root, 'docs', 'index.html');

// 1. Run build and verify output exists
const buildStdout = execFileSync(process.execPath, [path.join(__dirname, 'build.cjs'), 'docs/index.html'], {encoding: 'utf8'});
const buildMeta = JSON.parse(buildStdout.trim());
assert.ok(fs.existsSync(outPath), 'Built docs/index.html must exist');
assert.ok(buildMeta.bytes > 20000, 'Built HTML should contain embedded assets and seed data');

// 2. Try headless browser E2E verification if Playwright & Chromium/Edge are present
function findPlaywright() {
  const candidates = [
    'playwright',
    path.join(process.env.USERPROFILE || '', '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  ];
  for (const mod of candidates) {
    try {
      return require(mod);
    } catch {}
  }
  return null;
}

function findBrowserExecutable() {
  const candidates = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome'
  ];
  return candidates.find(p => fs.existsSync(p));
}

(async () => {
  const pw = findPlaywright();
  const executablePath = findBrowserExecutable();
  if (!pw || !executablePath) {
    console.log(JSON.stringify({
      status: 'ok',
      mode: 'build-and-schema-only',
      note: 'Playwright or local Chromium/Edge not found; skipped headless browser E2E checks.',
      build: buildMeta
    }));
    return;
  }

  const browser = await pw.chromium.launch({
    headless: true,
    executablePath,
    args: ['--disable-background-networking', '--no-first-run']
  });

  try {
    const ctx = await browser.newContext({viewport: {width: 1440, height: 1000}, timezoneId: 'Asia/Shanghai', acceptDownloads: true});
    const pg = await ctx.newPage();
    pg.setDefaultTimeout(7000);
    const errors = [];
    pg.on('pageerror', e => errors.push(e.message));

    await pg.goto(pathToFileURL(outPath).href);
    const nav = async id => pg.locator('#nav [data-id="' + id + '"]').click();
    const b = (cmd, id, scope = '#view') => pg.locator(scope + ' [data-cmd="' + cmd + '"]' + (id ? '[data-id="' + id + '"]' : '')).first();
    const dismiss = async () => pg.locator('#dialog .dismiss').click();
    const fill = async (field, v) => pg.locator('#dialog [name="' + field + '"]').fill(v);
    const dialogSubmit = async () => {
      await pg.locator('#dialog [type="submit"]').click();
      await pg.waitForFunction(() => !document.querySelector('#dialog').open);
    };

    // Hero KPI render
    await pg.locator('.hero-num strong').waitFor();
    const goalTotal = Number(await pg.locator('.hero-num strong').innerText());
    assert.ok(goalTotal > 0, 'Total goal count should be positive');

    // Navigate all pages
    for (const id of ['roles', 'cases', 'actions', 'business', 'report', 'sources']) {
      await nav(id);
      assert.ok((await pg.locator('#view h1').innerText()).length > 0, 'Page heading should render for ' + id);
    }

    // Roles filter & detail
    await nav('roles');
    await b('tab', '部门需求').click();
    assert.ok(await pg.locator('#view tbody tr').count() >= 1);

    // Candidate search, create, reload persistence, edit & audit history
    await nav('cases');
    await pg.locator('[data-search]').fill('周明轩');
    assert.equal(await pg.locator('#view tbody tr').count(), 1);
    await pg.locator('[data-search]').fill('');
    await b('case-new').click();
    await fill('name', '测试候选人甲');
    await pg.selectOption('#dialog [name=track]', '校招');
    await fill('role', '测试开发工程师');
    await fill('next', '确认复试时间');
    await fill('localEvidence', '自动化 E2E 校验');
    await dialogSubmit();

    await pg.reload();
    await nav('cases');
    await pg.locator('[data-search]').fill('测试候选人甲');
    assert.equal(await pg.locator('#view tbody tr').count(), 1);
    await b('case-detail').click();
    await b('case-edit', null, '#dialog').click();
    await pg.selectOption('#dialog [name=stage]', '复试待反馈');
    await fill('localEvidence', '更新阶段验证变更日志');
    await dialogSubmit();
    await b('case-detail').click();
    assert.match(await pg.locator('#dialog').innerText(), /变更记录/);
    await dismiss();

    // Actions toggle complete
    await nav('actions');
    await b('action-toggle', 'act-1').click();
    await fill('localEvidence', 'E2E 完成闭环验证');
    await dialogSubmit();
    await b('tab', '已完成').click();
    assert.ok((await pg.locator('#view .list-row').count()) >= 1);

    // Business scenario modal
    await nav('business');
    await b('biz-detail').click();
    assert.match(await pg.locator('#dialog').innerText(), /建议面试题/);
    await dismiss();

    // Weekly report check + TXT & Markdown export
    await nav('report');
    await b('report-check', 'campusDev').click();
    await fill('issued', '3');
    await fill('signed', '2');
    await fill('hired', '1');
    await fill('evidence', '自动化核对记录');
    await dialogSubmit();
    assert.match(await pg.locator('#report-preview').innerText(), /自动化核对记录/);

    const txtWait = pg.waitForEvent('download');
    await b('report-export').click();
    const txtDl = await txtWait;
    assert.match(txtDl.suggestedFilename(), /\.txt$/);

    const mdWait = pg.waitForEvent('download');
    await b('report-export-md').click();
    const mdDl = await mdWait;
    assert.match(mdDl.suggestedFilename(), /\.md$/);
    const mdText = fs.readFileSync(await mdDl.path(), 'utf8');
    assert.match(mdText, /^# /);

    // Backup export & restore
    await nav('sources');
    const bkWait = pg.waitForEvent('download');
    await b('export').click();
    const bkDl = await bkWait;
    const bkPath = await bkDl.path();
    const bkJson = JSON.parse(fs.readFileSync(bkPath, 'utf8'));
    assert.ok(bkJson.state.history.length >= 4);

    await pg.locator('#upload').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: fs.readFileSync(bkPath)
    });
    await b('restore-confirm', null, '#dialog').click();
    await pg.waitForFunction(() => !document.querySelector('#dialog').open);

    // Mobile horizontal overflow check
    const mobile = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, timezoneId: 'Asia/Shanghai'});
    const mp = await mobile.newPage();
    await mp.goto(pathToFileURL(outPath).href);
    for (const h of ['home', 'roles', 'cases', 'actions', 'business', 'report', 'sources']) {
      await mp.evaluate(p => navigate(p), h);
      const wide = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(wide, false, 'Mobile horizontal overflow on ' + h);
    }

    assert.deepEqual(errors, [], 'Unexpected browser page errors: ' + errors.join('; '));
    console.log(JSON.stringify({
      status: 'ok',
      mode: 'full-e2e',
      checks: [
        'build', 'navigation', 'roles-filter', 'case-create-persist-edit-history',
        'action-complete', 'business-modal', 'report-reconcile',
        'report-txt-md-export', 'backup-restore', 'mobile-no-overflow'
      ],
      build: buildMeta
    }));
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
