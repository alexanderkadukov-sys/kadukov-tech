(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const box = get('trackedRequest');
  const panel = get('repairStatusPanel');
  if (!box || !panel || location.origin !== 'https://alexanderkadukov-sys.github.io') return;
  const api = 'https://qlggbdzodqagtxqifslg.supabase.co/functions/v1/repair-requests/';
  const site = new URL('/kadukov-tech/', location.origin);
  const storageKey = 'kadukov-repair-status-v1';
  const result = get('trackedRequestResult');
  const status = get('trackedRequestStatus');
  const statusForm = get('repairStatusForm');
  const statusLink = get('repairStatusLink');
  const linkError = get('repairStatusError');
  const create = get('createTrackedRequest');
  const feedback = get('trackedRequestFeedback');
  const refresh = get('refreshTrackedRequest');
  const copy = get('copyTrackedRequest');
  const copyFeedback = get('trackedCopyFeedback');
  const telegram = get('trackedTelegram');
  const tokenPattern = /^[a-f0-9]{64}$/;
  const botUrl = /^https:\/\/t\.me\/KadukovTechLoginBot\?start=r_[a-f0-9]{60}$/;
  const labels = {
    draft:'Ожидает подтверждения в Telegram',received:'Принята',diagnosis:'Диагностика',
    awaiting_approval:'Смета ждёт ответа',in_repair:'В работе',declined:'Смета отклонена',
    waiting_part:'Ждём деталь',ready:'Готово к выдаче',completed:'Выдано',cancelled:'Закрыта',
  };

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch {}
  let ticket = tokenPattern.test(saved.access || '') ? saved : null;
  let statusCheck = 0;
  let attempt = null;

  async function ask(action, data) {
    const response = await fetch(api + action, {
      ...(data ? {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {}),
      credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(9000),
    });
    if (!response.ok) throw Object.assign(new Error('request'), {status:response.status});
    return response.json();
  }

  function show(message) {
    status.textContent = message;
    result.hidden = false;
    copyFeedback.hidden = true;
  }

  function remember(value) {
    saved = value;
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch {}
  }

  function selectTicket(access) {
    if (access && ticket?.access === access) return;
    statusCheck++;
    ticket = access ? (saved.access === access ? saved : {access}) : null;
    result.hidden = true;
    refresh.hidden = true;
    refresh.disabled = false;
    copy.hidden = true;
    telegram.hidden = true;
    telegram.removeAttribute('href');
  }

  function display(value) {
    const quote = value.amount ? ' · ' + value.amount.toLocaleString('ru-RU') + ' ₽' : '';
    const time = value.estimateTime ? ' · ' + value.estimateTime : '';
    show('Заявка К-' + value.id + ' · ' + (labels[value.status] || 'Уточняется') + quote + time);
    refresh.hidden = false;
    copy.hidden = false;
    telegram.hidden = value.status !== 'draft' || !botUrl.test(ticket.telegram || '');
    if (!telegram.hidden) telegram.href = ticket.telegram;
    else telegram.removeAttribute('href');
  }

  create.addEventListener('click', async () => {
    validateFields();
    if (!request.reportValidity()) return;
    const lines = [selectedAction, message.value.trim()];
    if (includeItems.checked) lines.push(...cart.slice(0, 10).map(item => '• ' + String(item).slice(0, 90)));
    const requestData = {service:service.value, model:context.value.trim(), details:lines.filter(Boolean).join('\n').slice(0,2600)};
    const signature = JSON.stringify(requestData);
    if (!attempt || attempt.signature !== signature) attempt = {id:crypto.randomUUID(), signature};
    const requestDialog = request.closest('dialog');
    create.disabled = true;
    feedback.textContent = 'Сохраняем заявку…';
    try {
      const value = await ask('create', {requestId:attempt.id, ...requestData});
      if (!tokenPattern.test(value.access) || !Number.isSafeInteger(value.id)) throw new Error('invalid result');
      remember({access:value.access, telegram:value.telegram});
      feedback.textContent = 'Заявка К-' + value.id + ' сохранена. Откройте статус, чтобы подтвердить её в Telegram.';
      const sameView = document.querySelector('dialog[open]') === requestDialog && request.closest('dialog') === requestDialog;
      if (sameView || panel.hidden || !panel.closest('dialog').open) {
        selectTicket(value.access);
        ticket = saved;
        display(value);
      }
      if (sameView) openQuickInfo('status');
    } catch (error) {
      feedback.textContent = error.status === 429 ? 'Слишком много запросов. Можно написать мастеру через «Открыть Telegram».'
        : 'Сейчас не удалось сохранить заявку. Попробуйте снова или напишите мастеру через «Открыть Telegram».';
    } finally { create.disabled = false; }
  });

  async function refreshStatus() {
    const current = ticket;
    if (!current || refresh.disabled) return;
    const check = ++statusCheck;
    refresh.hidden = false;
    refresh.disabled = true;
    show('Проверяем статус…');
    try {
      const value = await ask('status', {access:current.access});
      if (check !== statusCheck || ticket !== current) return;
      if (!Number.isSafeInteger(value?.id)) throw new Error('invalid result');
      if (value.status !== 'draft' && current.telegram) {
        delete current.telegram;
        if (saved.access === current.access) remember(current);
      }
      display(value);
    } catch (error) {
      if (check !== statusCheck || ticket !== current) return;
      const notFound = error.status === 404;
      show(notFound ? 'Заявка по этой ссылке не найдена. Проверьте ссылку.' : 'Статус временно недоступен. Попробуйте обновить его позже.');
      if (notFound) {
        refresh.hidden = true;
        copy.hidden = true;
        telegram.hidden = true;
        telegram.removeAttribute('href');
      }
    } finally {
      if (check === statusCheck) refresh.disabled = false;
    }
  }

  function accessFromHash(hash) {
    return new URLSearchParams(hash.slice(1)).get('repair');
  }

  function openFromLocation() {
    const access = accessFromHash(location.hash);
    if (access === null) return;
    if (tokenPattern.test(access)) selectTicket(access);
    else {
      selectTicket(null);
      show('Ссылка неполная. Вставьте личную ссылку целиком.');
    }
    openQuickInfo('status');
    if (tokenPattern.test(access)) void refreshStatus();
  }

  statusForm.addEventListener('submit', event => {
    event.preventDefault();
    let link;
    try { link = new URL(statusLink.value.trim()); } catch {}
    const access = link && link.origin === site.origin && link.pathname === site.pathname && !link.username && !link.password
      ? accessFromHash(link.hash) : null;
    if (!tokenPattern.test(access || '')) {
      linkError.hidden = false;
      statusLink.setAttribute('aria-invalid', 'true');
      statusLink.focus();
      return;
    }
    selectTicket(access);
    void refreshStatus();
  });
  function clearLinkError() {
    linkError.hidden = true;
    statusLink.removeAttribute('aria-invalid');
  }
  statusLink.addEventListener('input', clearLinkError);

  refresh.addEventListener('click', refreshStatus);
  copy.addEventListener('click', async () => {
    if (!ticket) return;
    const current = ticket;
    const link = site.href + '#repair=' + current.access;
    let message;
    try {
      await navigator.clipboard.writeText(link);
      message = 'Личная ссылка скопирована.';
    } catch {
      if (ticket !== current) return;
      statusLink.value = link;
      clearLinkError();
      statusLink.focus();
      statusLink.select();
      message = 'Скопируйте выделенную личную ссылку.';
    }
    if (ticket === current) {
      copyFeedback.textContent = message;
      copyFeedback.hidden = false;
    }
  });
  const checkOnOpen = () => { if (ticket && result.hidden) void refreshStatus(); };
  panel.addEventListener('repair-status-open', checkOnOpen);
  window.addEventListener('hashchange', openFromLocation);
  openFromLocation();
  if (!panel.hidden) checkOnOpen();
  void ask('health').then(value => { box.hidden = value?.ready !== true; }).catch(() => {});
})();
