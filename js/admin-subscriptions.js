window.CellAdminSubscriptions = (() => {
  let rows = [];
  async function getProfiles(ids){ if(!ids.length) return new Map(); const {data}=await CellSupabase.client.from('profiles').select('id,email,full_name,institution,subscription_plan,subscription_status').in('id',ids); return new Map((data||[]).map(p=>[p.id,p])); }
  async function loadRows(){
    let { data, error } = await CellSupabase.client.from('subscriptions').select('*, profiles:user_id(id,email,full_name,institution,subscription_plan,subscription_status)').order('created_at',{ascending:false}).limit(200);
    if (!error) return data||[];
    const res = await CellSupabase.client.from('subscriptions').select('*').order('created_at',{ascending:false}).limit(200);
    if (res.error) throw res.error;
    const map=await getProfiles([...new Set((res.data||[]).map(s=>s.user_id).filter(Boolean))]);
    return (res.data||[]).map(s=>({...s,profiles:map.get(s.user_id)||null}));
  }
  function render(root){
    const search=(CellApp.q('#subSearch')?.value||'').toLowerCase(); const status=CellApp.q('#subStatus')?.value||''; const plan=CellApp.q('#subPlan')?.value||'';
    const filtered=rows.filter(s=>{const p=s.profiles||{}; const hay=`${p.email||''} ${p.full_name||''} ${s.plan_code||''} ${s.status||''}`.toLowerCase(); return (!search||hay.includes(search))&&(!status||s.status===status)&&(!plan||s.plan_code===plan);});
    root.innerHTML=`<div class="cell-table-filters"><input id="subSearch" class="cell-input" placeholder="Buscar nome ou email..." value="${CellApp.escapeHtml(CellApp.q('#subSearch')?.value||'')}"><select id="subPlan" class="cell-select"><option value="">Todos os planos</option><option value="free">Grátis</option><option value="student">Estudante</option><option value="professional">Profissional</option><option value="institutional">Institucional</option></select><select id="subStatus" class="cell-select"><option value="">Todos os status</option><option value="active">Ativo</option><option value="pending">Pendente</option><option value="past_due">Em atraso</option><option value="cancelled">Cancelado</option><option value="inactive">Inativo</option></select></div><div class="cell-table-wrap"><table class="cell-table"><thead><tr><th>Usuário</th><th>Plano</th><th>Ciclo</th><th>Status</th><th>Vencimento</th><th>ID externo</th><th>Atualizado em</th></tr></thead><tbody>${filtered.map(s=>`<tr><td><strong>${CellApp.escapeHtml(s.profiles?.full_name||'—')}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(s.profiles?.email||'')}</p></td><td>${CellApp.badge(s.plan_code||'free')}</td><td>${CellApp.cycleLabel(s.billing_cycle)}</td><td>${CellApp.statusBadge(s.status||'pending')}</td><td>${CellApp.formatDateBR(s.current_period_end)}</td><td><p class="cell-compact-id">${CellApp.escapeHtml(s.external_subscription_id||'—')}</p></td><td>${CellApp.formatDateTimeBR(s.updated_at||s.created_at)}</td></tr>`).join('')||`<tr><td colspan="7"><div class="cell-empty">Nenhuma assinatura encontrada.</div></td></tr>`}</tbody></table></div>`;
    const ps=CellApp.q('#subPlan'); if(ps) ps.value=plan; const ss=CellApp.q('#subStatus'); if(ss) ss.value=status;
    ['subSearch','subPlan','subStatus'].forEach(id=>CellApp.q('#'+id)?.addEventListener('input',()=>render(root)));
  }
  async function init() { const root=CellApp.q('#adminSubscriptions'); if(!root)return; await CellAuth.requireAdmin(); if(!CellSupabase.isConfigured()){root.innerHTML=`<div class="cell-empty">Configure o Supabase para visualizar assinaturas reais.</div>`;return;} try{rows=await loadRows(); render(root);}catch(error){root.innerHTML=`<div class="cell-empty">${CellApp.escapeHtml(error.message)}</div>`;} }
  document.addEventListener('DOMContentLoaded', init);
})();
