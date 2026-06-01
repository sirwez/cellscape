window.CellApp = (() => {
  const q = (sel, root = document) => root.querySelector(sel);
  const qa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function toast(message, type='success') {
    const old = q('.toast'); if (old) old.remove();
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function planLabel(plan) {
    return ({ free:'Grátis', student:'Estudante', professional:'Profissional', institutional:'Institucional' })[plan] || plan || '-';
  }
  function cycleLabel(cycle) {
    return ({ monthly:'Mensal', quarterly:'Trimestral', yearly:'Anual' })[cycle] || cycle || '-';
  }
  function accessLabel(level) { return planLabel(level); }
  function subscriptionStatusLabel(status) {
    return ({ active:'Ativo', inactive:'Inativo', pending:'Pendente', past_due:'Pagamento em atraso', cancelled:'Cancelado', trial:'Teste' })[status] || status || '-';
  }
  function paymentStatusLabel(status) {
    return ({ active:'Pago', pending:'Pendente', past_due:'Vencido', cancelled:'Cancelado', refunded:'Estornado', inactive:'Registrado' })[status] || status || '-';
  }
  function contentStatusLabel(status) {
    return ({ draft:'Rascunho', published:'Publicado', archived:'Arquivado' })[status] || status || '-';
  }
  function paymentEventLabel(eventType) {
    return ({
      SUBSCRIPTION_CREATED_LOCAL:'Assinatura iniciada',
      SUBSCRIPTION_CREATED:'Assinatura criada',
      SUBSCRIPTION_UPDATED:'Assinatura atualizada',
      SUBSCRIPTION_DELETED:'Assinatura removida',
      SUBSCRIPTION_INACTIVATED:'Assinatura inativada',
      PAYMENT_CREATED:'Cobrança criada',
      PAYMENT_RECEIVED:'Pagamento recebido',
      PAYMENT_CONFIRMED:'Pagamento confirmado',
      PAYMENT_OVERDUE:'Pagamento vencido',
      PAYMENT_DELETED:'Cobrança removida',
      PAYMENT_REFUNDED:'Pagamento estornado',
      PAYMENT_CREDIT_CARD_CAPTURE_REFUSED:'Cartão recusado'
    })[eventType] || eventType || '-';
  }
  function roleLabel(role) {
    return ({ owner:'Proprietário', admin:'Administrador', staff:'Equipe', user:'Usuário' })[role] || role || '-';
  }
  function formatDateBR(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric' });
  }
  function formatDateTimeBR(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
  }
  function slugify(value) {
    return String(value || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .toLowerCase().trim().replace(/[^a-z0-9]+/g,'-')
      .replace(/^-+|-+$/g,'').replace(/-{2,}/g,'-');
  }
  function shortId(id) { return String(id || '').replace(/-/g,'').slice(0,8); }

  function badge(level) {
    return `<span class="cell-badge badge-${level || 'free'}">${escapeHtml(accessLabel(level || 'free'))}</span>`;
  }
  function statusBadge(status) {
    const cls = status === 'published' || status === 'active' ? 'published' : status === 'archived' || status === 'cancelled' ? 'archived' : 'draft';
    const label = ['draft','published','archived'].includes(status) ? contentStatusLabel(status) : subscriptionStatusLabel(status);
    return `<span class="cell-badge badge-${cls}">${escapeHtml(label)}</span>`;
  }
  function money(cents) {
    return new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format((Number(cents)||0)/100);
  }
  function moneyFromAmount(amount) { return money(Number(amount || 0) * 100); }
  function escapeHtml(v) {
    return String(v ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[s]));
  }
  function imagePlaceholder(label='Cellscape') {
    return `<div class="image-thumb"><img src="assets/logo/cellscape-symbol.png" alt="" style="width:74px;height:74px;object-fit:contain;opacity:.82"><span class="sr-only">${escapeHtml(label)}</span></div>`;
  }
  function renderLockedCard(item, type='conteúdo') {
    const need = item.access_level || 'student';
    return `
      <article class="image-card">
        <div class="locked-veil"></div>
        <div class="p-5 flex-1 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2">${badge(need)}<span class="text-xs font-black uppercase tracking-widest text-slate-400">${escapeHtml(type)}</span></div>
          <h3 class="text-lg font-black text-[var(--deep)]">${escapeHtml(item.title)}</h3>
          <p class="text-sm leading-6 text-slate-600">${escapeHtml(item.short_summary || 'Resumo educacional disponível para assinantes.')}</p>
          <a href="assinatura.html" class="cell-btn cell-btn-primary mt-auto">Assinar para acessar</a>
        </div>
      </article>`;
  }

  async function init() {
    q('#mobileMenuBtn')?.addEventListener('click', () => q('#mobileMenu')?.classList.toggle('open'));
    const page = document.body.dataset.page || '';
    qa('[data-nav]').forEach(a => {
      const href = a.getAttribute('href') || '';
      if (href.includes(page) || (page === 'index' && href === 'index.html')) a.classList.add('active');
    });
    await CellAuth.loadSession();
    qa('[data-auth-label]').forEach(a => CellAuth.refreshAuthLabel(a));
    qa('[data-auth-only]').forEach(el => { if (!CellAuth.user) el.style.display = 'none'; });
    qa('[data-admin-link]').forEach(el => { if (!CellAuth.isAdminLike()) el.style.display = 'none'; });
    document.body.classList.remove('hidden-until-auth');
  }
  document.addEventListener('DOMContentLoaded', init);
  return { q, qa, toast, badge, statusBadge, money, moneyFromAmount, escapeHtml, imagePlaceholder, renderLockedCard,
    planLabel, cycleLabel, accessLabel, subscriptionStatusLabel, paymentStatusLabel, paymentEventLabel, contentStatusLabel, roleLabel,
    formatDateBR, formatDateTimeBR, slugify, shortId };
})();
