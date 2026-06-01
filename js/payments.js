window.CellPayments = (() => {
  const relevant = new Set(['SUBSCRIPTION_CREATED_LOCAL','SUBSCRIPTION_CREATED','SUBSCRIPTION_UPDATED','SUBSCRIPTION_DELETED','SUBSCRIPTION_INACTIVATED','PAYMENT_CREATED','PAYMENT_RECEIVED','PAYMENT_CONFIRMED','PAYMENT_OVERDUE','PAYMENT_DELETED','PAYMENT_REFUNDED','PAYMENT_CREDIT_CARD_CAPTURE_REFUSED']);
  let rows = [];
  function getProfileMap(ids){
    if (!ids.length) return Promise.resolve(new Map());
    return CellSupabase.client.from('profiles').select('id,email,full_name,institution').in('id', ids).then(({data}) => new Map((data||[]).map(p=>[p.id,p])));
  }
  async function loadPaymentEvents() {
    let { data, error } = await CellSupabase.client.from('payment_events').select('*, profiles:user_id(id,email,full_name,institution)').order('created_at',{ascending:false}).limit(200);
    if (!error) return data || [];
    // fallback sem relação no schema cache
    const res = await CellSupabase.client.from('payment_events').select('*').order('created_at',{ascending:false}).limit(200);
    if (res.error) throw res.error;
    const ids = [...new Set((res.data||[]).map(e=>e.user_id).filter(Boolean))];
    const map = await getProfileMap(ids);
    return (res.data||[]).map(e => ({...e, profiles: map.get(e.user_id) || null}));
  }
  function render(root) {
    const search = (CellApp.q('#paymentSearch')?.value || '').toLowerCase();
    const status = CellApp.q('#paymentStatus')?.value || '';
    const event = CellApp.q('#paymentEvent')?.value || '';
    const filtered = rows.filter(e => {
      const p = e.profiles || {};
      const hay = `${e.event_type} ${e.status} ${p.email||''} ${p.full_name||''}`.toLowerCase();
      return (!search || hay.includes(search)) && (!status || e.status === status) && (!event || e.event_type === event);
    });
    root.innerHTML = `
      <div class="cell-table-filters">
        <input id="paymentSearch" class="cell-input" placeholder="Buscar usuário, email ou evento..." value="${CellApp.escapeHtml(CellApp.q('#paymentSearch')?.value||'')}">
        <select id="paymentStatus" class="cell-select"><option value="">Todos os status</option><option value="active">Pago</option><option value="pending">Pendente</option><option value="past_due">Vencido</option><option value="cancelled">Cancelado</option></select>
        <select id="paymentEvent" class="cell-select"><option value="">Todos os eventos</option>${[...new Set(rows.map(r=>r.event_type).filter(Boolean))].map(t=>`<option value="${t}">${CellApp.paymentEventLabel(t)}</option>`).join('')}</select>
      </div>
      <div class="cell-table-wrap"><table class="cell-table"><thead><tr><th>Evento</th><th>Usuário</th><th>Status</th><th>Valor</th><th>Data</th><th>IDs externos</th><th>Ações</th></tr></thead><tbody>${filtered.map(e=>`<tr>
        <td><strong>${CellApp.paymentEventLabel(e.event_type)}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(e.provider||'Asaas')}</p></td>
        <td><strong>${CellApp.escapeHtml(e.profiles?.full_name||'—')}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(e.profiles?.email||'')}</p></td>
        <td>${CellApp.escapeHtml(CellApp.paymentStatusLabel(e.status))}</td>
        <td>${CellApp.moneyFromAmount(e.amount)}</td>
        <td>${CellApp.formatDateTimeBR(e.created_at)}</td>
        <td><p class="cell-compact-id">${CellApp.escapeHtml(e.external_subscription_id||'')}</p><p class="cell-compact-id">${CellApp.escapeHtml(e.external_payment_id||'')}</p></td>
        <td><button class="cell-btn cell-btn-ghost cell-btn-sm" data-payment-detail="${e.id}">Ver detalhes</button></td>
      </tr>`).join('') || `<tr><td colspan="7"><div class="cell-empty">Nenhum evento encontrado.</div></td></tr>`}</tbody></table></div>`;
    const st=CellApp.q('#paymentStatus'); if(st) st.value=status;
    const ev=CellApp.q('#paymentEvent'); if(ev) ev.value=event;
    ['paymentSearch','paymentStatus','paymentEvent'].forEach(id=>CellApp.q('#'+id)?.addEventListener('input',()=>render(root)));
    CellApp.qa('[data-payment-detail]').forEach(b=>b.onclick=()=>openDetail(b.dataset.paymentDetail));
  }
  function openDetail(id){
    const item = rows.find(r=>r.id===id); if(!item) return;
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-backdrop open"><div class="cell-modal"><div class="cell-modal-header"><div><p class="cell-kicker">Evento de pagamento</p><h2 class="text-2xl font-black">${CellApp.paymentEventLabel(item.event_type)}</h2></div><button class="cell-btn cell-btn-ghost" data-close-payment>Fechar</button></div><div class="cell-modal-body grid gap-4"><div class="cell-form-grid"><div class="cell-panel p-4"><span class="cell-label">Status</span><strong>${CellApp.paymentStatusLabel(item.status)}</strong></div><div class="cell-panel p-4"><span class="cell-label">Valor</span><strong>${CellApp.moneyFromAmount(item.amount)}</strong></div><div class="cell-panel p-4"><span class="cell-label">Data</span><strong>${CellApp.formatDateTimeBR(item.created_at)}</strong></div><div class="cell-panel p-4"><span class="cell-label">Usuário</span><strong>${CellApp.escapeHtml(item.profiles?.email||'—')}</strong></div></div><details class="cell-section-card"><summary class="font-black cursor-pointer">Payload técnico</summary><pre class="mt-3 overflow-auto text-xs bg-slate-950 text-slate-100 p-4 rounded-2xl">${CellApp.escapeHtml(JSON.stringify(item.raw_payload||{},null,2))}</pre></details></div></div></div>`);
    CellApp.q('[data-close-payment]').onclick=()=>CellApp.q('.modal-backdrop')?.remove();
  }
  async function init() {
    const root = CellApp.q('#adminPayments'); if (!root) return;
    await CellAuth.requireAdmin();
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty">Configure o Supabase para visualizar pagamentos reais.</div>`; return; }
    try { rows = (await loadPaymentEvents()).filter(e=>relevant.has(e.event_type) || e.status); render(root); }
    catch(error){ root.innerHTML = `<div class="cell-empty">${CellApp.escapeHtml(error.message)}</div>`; }
  }
  document.addEventListener('DOMContentLoaded', init);
})();
