#!/usr/bin/env node
/**
 * Zero-dependency Feishu Hire (飞书招聘) OpenAPI -> AI Recruiting Workbench Sync Adapter
 * Usage:
 *   FEISHU_APP_ID=... FEISHU_APP_SECRET=... node adapters/feishu-hire.mjs --out feishu-workbench-sync.json
 *   FEISHU_WEBHOOK_URL=... node adapters/feishu-hire.mjs --push-webhook feishu-workbench-sync.json
 */
'use strict';

import fs from 'node:fs';
import path from 'node:path';

const FEISHU_OPEN_BASE = 'https://open.feishu.cn/open-apis';
const WORKBENCH_FORMAT = 'ai-recruiting-workbench.demo.v1';

function normalizeStage(raw) {
  const s = String(raw || '').trim();
  if (!s) return '待筛选';
  const rules = [
    [/已入职|报到成功/, '已入职'],
    [/待入职|Offer\s*已签|已接受/i, 'Offer 已签回'],
    [/Offer\s*沟通|Offer\s*已发|已发\s*Offer/i, 'Offer 已发'],
    [/录用审批|审批中|定薪|谈薪/, '录用审批中'],
    [/终面通过|HR面通过/, '终面通过'],
    [/终面未通过|Offer\s*拒绝/i, '终面未通过'],
    [/二面|复试/, '复试已排期'],
    [/一面通过|初试通过/, '一面通过'],
    [/一面|初试|面试/, '待一面'],
    [/淘汰|未通过|拒绝/, '已淘汰'],
    [/放弃|退出/, '已退出'],
    [/筛选|初筛|新投递/, '待筛选']
  ];
  for (const [re, target] of rules) {
    if (re.test(s)) return target;
  }
  return '待筛选';
}

async function getTenantAccessToken(appId, appSecret) {
  const res = await fetch(`${FEISHU_OPEN_BASE}/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({app_id: appId, app_secret: appSecret})
  });
  const data = await res.json();
  if (data.code !== 0 || !data.tenant_access_token) {
    throw new Error(`Feishu auth failed: ${data.msg || res.status}`);
  }
  return data.tenant_access_token;
}

async function fetchPaged(url, token) {
  const items = [];
  let pageToken = '';
  for (let i = 0; i < 20; i++) {
    const sep = url.includes('?') ? '&' : '?';
    const full = pageToken ? `${url}${sep}page_size=50&page_token=${encodeURIComponent(pageToken)}` : `${url}${sep}page_size=50`;
    const res = await fetch(full, {headers: {Authorization: `Bearer ${token}`}});
    const data = await res.json();
    if (data.code !== 0) throw new Error(`Feishu API error (${url}): ${data.msg || data.code}`);
    if (Array.isArray(data.data?.items)) items.push(...data.data.items);
    if (!data.data?.has_more || !data.data?.page_token) break;
    pageToken = data.data.page_token;
  }
  return items;
}

async function syncFromFeishu(outPath) {
  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;
  if (!appId || !appSecret) {
    throw new Error('Missing FEISHU_APP_ID or FEISHU_APP_SECRET environment variables.');
  }

  const token = await getTenantAccessToken(appId, appSecret);
  const today = new Date().toISOString().slice(0, 10);

  const jobs = await fetchPaged(`${FEISHU_OPEN_BASE}/hire/v1/jobs`, token);
  const applications = await fetchPaged(`${FEISHU_OPEN_BASE}/hire/v1/applications`, token);

  const jobMap = new Map();
  const roles = jobs.map(j => {
    const title = j.title || j.job_name || '未命名职位';
    jobMap.set(j.id, title);
    return {
      id: `feishu-role-${j.id}`,
      title,
      track: j.recruitment_type?.zh_cn?.includes('校') ? '校招' : '社招',
      scope: '部门需求',
      status: j.active_status === 1 ? '寻访中' : '已关闭',
      asOf: today,
      owner: j.managers?.hiring_manager?.name || '用人经理',
      hc: typeof j.target_major_count === 'number' ? j.target_major_count : null,
      priority: 'P1 · 飞书同步',
      focus: j.description ? String(j.description).slice(0, 240) : '',
      notes: '同步自飞书招聘 OpenAPI',
      sources: []
    };
  });

  const cases = applications.map(app => {
    const rawStage = app.stage?.zh_cn || app.stage_name || '待筛选';
    const stage = normalizeStage(rawStage);
    const updatedMs = Number(app.modify_time || app.create_time || Date.now());
    const asOf = new Date(updatedMs > 1e12 ? updatedMs : updatedMs * 1000).toISOString().slice(0, 10);
    return {
      id: `feishu-case-${app.id}`,
      name: app.talent_name || app.candidate?.name || `候选人-${String(app.id).slice(-4)}`,
      track: app.recruitment_type?.zh_cn?.includes('校') ? '校招' : '社招',
      role: jobMap.get(app.job_id) || app.job_name || '未知职位',
      stage,
      asOf,
      due: '',
      next: `核对飞书招聘阶段「${rawStage}」下一步动作`,
      notes: `飞书投递 ID: ${app.id}｜原阶段: ${rawStage}`,
      sources: []
    };
  });

  const payload = {
    format: WORKBENCH_FORMAT,
    exportedAt: new Date().toISOString(),
    state: {
      version: 1,
      activeIndustry: 'tech-ai',
      cleanSlate: true,
      revision: `feishu-sync-${Date.now()}`,
      roles,
      cases,
      actions: [],
      checks: {},
      history: [
        {
          date: today,
          at: new Date().toISOString(),
          type: 'import',
          id: 'feishu-hire',
          summary: `从飞书招聘同步 ${roles.length} 个职位、${cases.length} 位候选人`,
          before: null,
          after: null
        }
      ]
    }
  };

  fs.writeFileSync(path.resolve(outPath), JSON.stringify(payload, null, 2), 'utf8');
  console.log(JSON.stringify({status: 'ok', output: outPath, roles: roles.length, cases: cases.length}));
}

async function pushWebhook(syncFilePath) {
  const webhookUrl = process.env.FEISHU_WEBHOOK_URL;
  if (!webhookUrl) throw new Error('Missing FEISHU_WEBHOOK_URL environment variable.');
  const raw = JSON.parse(fs.readFileSync(path.resolve(syncFilePath), 'utf8'));
  const st = raw.state || raw;
  const openCases = (st.cases || []).filter(c => !/已淘汰|已退出|终面未通过|已入职/.test(c.stage || ''));
  const text = [
    `📊 招聘工作台同步简报（${new Date().toISOString().slice(0, 10)}）`,
    `• 在招岗位：${(st.roles || []).length} 个`,
    `• 在流程候选人：${openCases.length} 人（总计 ${(st.cases || []).length} 人）`,
    ...openCases.slice(0, 8).map(c => `  - ${c.name}｜${c.role}｜${c.stage}`)
  ].join('\n');

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({msg_type: 'text', content: {text}})
  });
  const out = await res.json();
  if (out.code !== 0 && out.StatusCode !== 0) {
    throw new Error(`Webhook push failed: ${JSON.stringify(out)}`);
  }
  console.log(JSON.stringify({status: 'webhook_sent', openCases: openCases.length}));
}

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const pushIdx = args.indexOf('--push-webhook');

if (pushIdx >= 0) {
  pushWebhook(args[pushIdx + 1] || 'feishu-workbench-sync.json').catch(err => {
    console.error(err.message);
    process.exit(1);
  });
} else {
  const outPath = outIdx >= 0 ? args[outIdx + 1] : 'feishu-workbench-sync.json';
  syncFromFeishu(outPath).catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}
