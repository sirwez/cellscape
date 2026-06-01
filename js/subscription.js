window.CellSubscription = (() => {
  const FALLBACK_PLANS = [
    { code:'free', name:'Grátis', description:'Conteúdos abertos e teasers premium.', access_rank:0 },
    { code:'student', name:'Estudante', description:'Casos e imagens de estudo inicial.', access_rank:10 },
    { code:'professional', name:'Profissional', description:'Conteúdos avançados para prática e revisão.', access_rank:20 },
    { code:'institutional', name:'Institucional', description:'Acesso completo para turmas e instituições.', access_rank:30 }
  ];
  const FALLBACK_PRICES = {
    monthly:{ free:0, student:1490, professional:2990, institutional:9990 },
    quarterly:{ free:0, student:3990, professional:7990, institutional:26990 },
    yearly:{ free:0, student:14900, professional:29900, institutional:99900 }
  };
  let cycle = 'monthly';

  async function loadPlans() {
    if (!CellSupabase.isConfigured()) return FALLBACK_PLANS.map(p => ({...p, prices:FALLBACK_PRICES}));
    const { data: plans, error } = await CellSupabase.client.from('subscription_plans').select('*, subscription_prices(*)').eq('active',true).order('access_rank');
    if (error) throw error;
    return plans || FALLBACK_PLANS;
  }

  async function createCheckout(planCode, billingCycle) {
    if (planCode === 'free') return location.href = 'catalogo.html';
    await CellAuth.requireAuth();
    if (!CellSupabase.isConfigured()) { CellApp.toast('Checkout demo. Configure a Edge Function e Asaas.'); return; }
    const { data, error } = await CellSupabase.client.functions.invoke('create-asaas-checkout', { body:{ plan_code:planCode, billing_cycle:billingCycle } });
    if (error) return CellApp.toast(CellSupabase.errorMessage(error),'error');
    if (data?.checkoutUrl) location.href = data.checkoutUrl;
    else CellApp.toast('Checkout não retornou URL.', 'error');
  }

  function priceOf(plan) {
    const p = plan.subscription_prices?.find(x=>x.billing_cycle===cycle) || null;
    if (p) return p.price_cents;
    return FALLBACK_PRICES[cycle]?.[plan.code] ?? 0;
  }

  async function renderPlans() {
    const root = CellApp.q('#plansGrid'); if (!root) return;
    const plans = await loadPlans();
    root.innerHTML = plans.map(plan => `<article class="cell-card p-6 flex flex-col">
      <div class="flex items-center justify-between gap-3">${CellApp.badge(plan.code)}${plan.code==='professional'?'<span class="cell-badge badge-professional">Mais completo</span>':''}</div>
      <h2 class="mt-5 text-2xl font-black text-[var(--deep)]">${CellApp.escapeHtml(plan.name)}</h2>
      <p class="mt-2 text-sm leading-6 text-slate-600">${CellApp.escapeHtml(plan.description)}</p>
      <div class="mt-6"><strong class="text-3xl font-black">${CellApp.money(priceOf(plan))}</strong><span class="text-slate-500 text-sm"> / ${CellApp.cycleLabel(cycle).toLowerCase()}</span></div>
      <ul class="mt-6 space-y-2 text-sm text-slate-700 flex-1">
        ${features(plan.code).map(f=>`<li>✓ ${f}</li>`).join('')}
      </ul>
      <button class="cell-btn ${plan.code==='free'?'cell-btn-ghost':'cell-btn-primary'} mt-6" data-plan="${plan.code}">${plan.code==='free'?'Continuar grátis':'Assinar plano'}</button>
    </article>`).join('');
    CellApp.qa('[data-plan]').forEach(b=>b.onclick=()=>createCheckout(b.dataset.plan, cycle));
  }

  function features(code) {
    return {
      free:['Conteúdos gratuitos','Teasers premium','Conta básica'],
      student:['Tudo do grátis','Conteúdos de nível estudante','Favoritos'],
      professional:['Tudo do estudante','Casos avançados','Análises profissionais'],
      institutional:['Acesso completo','Uso em turmas/instituições','Suporte administrativo']
    }[code] || [];
  }

  async function renderProfile() {
    const root = CellApp.q('#profilePage'); if (!root) return;
    await CellAuth.requireAuth();
    const p = CellAuth.profile || {};
    root.innerHTML = `<div class="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside class="cell-card p-6 h-max">
        <div class="w-16 h-16 rounded-2xl bg-[var(--wine)] text-white grid place-items-center text-2xl font-black">${CellApp.escapeHtml((p.full_name||p.email||'U')[0]).toUpperCase()}</div>
        <h1 class="mt-4 text-2xl font-black">${CellApp.escapeHtml(p.full_name || p.email)}</h1>
        <p class="text-slate-500">${CellApp.escapeHtml(p.email || '')}</p>
        <p class="mt-2 text-sm text-slate-600">${CellApp.escapeHtml(p.institution || 'Sem instituição')}</p>
        <div class="mt-5 flex flex-wrap gap-2">${CellApp.statusBadge(p.subscription_status || 'inactive')} ${CellApp.badge(p.subscription_plan || 'free')}</div>
        ${p.subscription_status === 'active' ? `<p class="mt-4 text-sm leading-6 text-emerald-700 font-bold">Seu plano está ativo até ${CellApp.formatDateBR(p.subscription_expires_at)}.</p>` : ''}
        <button id="logoutBtn" class="cell-btn cell-btn-ghost mt-6 w-full">Sair</button>
      </aside>
      <section class="grid gap-5">
        <div class="cell-card p-6">
          <p class="cell-kicker">Assinatura</p>
          <h2 class="text-2xl font-black mt-2">Seu plano atual</h2>
          <dl class="mt-4 grid gap-3 md:grid-cols-3 text-sm">
            ${info('Plano', CellApp.planLabel(p.subscription_plan || 'free'))}${info('Status', CellApp.subscriptionStatusLabel(p.subscription_status || 'inactive'))}${info('Vencimento', CellApp.formatDateBR(p.subscription_expires_at))}
          </dl>
          <a href="assinatura.html" class="cell-btn cell-btn-primary mt-5">Alterar plano</a>
        </div>
        <div class="cell-card p-6"><p class="cell-kicker">Histórico</p><h2 class="text-2xl font-black mt-2">Pagamentos recentes</h2><div id="profilePayments" class="mt-4"></div></div>
      </section>
    </div>`;
    CellApp.q('#logoutBtn')?.addEventListener('click', CellAuth.logout);
    await loadProfilePayments();
  }
  function info(k,v){ return `<div class="cell-panel p-4"><dt class="font-black text-slate-500 uppercase text-xs">${k}</dt><dd class="mt-1 font-bold">${CellApp.escapeHtml(v)}</dd></div>`; }
  async function loadProfilePayments(){
    const root = CellApp.q('#profilePayments'); if (!root) return;
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty">Histórico demo indisponível.</div>`; return; }
    const allowed = ['SUBSCRIPTION_CREATED_LOCAL','SUBSCRIPTION_CREATED','SUBSCRIPTION_INACTIVATED','SUBSCRIPTION_DELETED','PAYMENT_RECEIVED','PAYMENT_CONFIRMED','PAYMENT_OVERDUE','PAYMENT_REFUNDED','PAYMENT_DELETED'];
    const { data } = await CellSupabase.client.from('payment_events').select('event_type,status,amount,currency,created_at').in('event_type', allowed).order('created_at',{ascending:false}).limit(8);
    root.innerHTML = data?.length ? `<div class="cell-table-wrap"><table class="cell-table"><thead><tr><th>Evento</th><th>Situação</th><th>Valor</th><th>Data</th></tr></thead><tbody>${data.map(e=>`<tr><td>${CellApp.escapeHtml(CellApp.paymentEventLabel(e.event_type))}</td><td>${CellApp.escapeHtml(CellApp.paymentStatusLabel(e.status))}</td><td>${CellApp.moneyFromAmount(e.amount)}</td><td>${CellApp.formatDateTimeBR(e.created_at)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="cell-empty">Nenhum pagamento registrado.</div>`;
  }

  async function init() {
    CellApp.qa('[data-cycle]').forEach(b => b.onclick=()=>{ cycle=b.dataset.cycle; CellApp.qa('[data-cycle]').forEach(x=>x.className='cell-btn cell-btn-ghost'); b.className='cell-btn cell-btn-primary'; renderPlans(); });
    await renderPlans();
    await renderProfile();
  }
  document.addEventListener('DOMContentLoaded', init);
  return { createCheckout };
})();
