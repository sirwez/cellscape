window.CellAdminUsers = (() => {
  async function load() {
    const root = CellApp.q('#adminUsers'); if (!root) return;
    await CellAuth.requireAdmin();
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty">Configure o Supabase para listar usuários reais.</div>`; return; }
    let q = CellSupabase.client.from('profiles').select('*').order('created_at',{ascending:false});
    const s=CellApp.q('#userSearch')?.value?.trim(), role=CellApp.q('#userRoleFilter')?.value, plan=CellApp.q('#userPlanFilter')?.value;
    if (s) q = q.or(`full_name.ilike.%${s}%,email.ilike.%${s}%,institution.ilike.%${s}%`);
    if (role) q=q.eq('role',role); if(plan) q=q.eq('subscription_plan',plan);
    const { data, error } = await q;
    if (error) return root.innerHTML = `<div class="cell-empty">${CellApp.escapeHtml(error.message)}</div>`;
    root.innerHTML = `<div class="cell-table-wrap"><table class="cell-table"><thead><tr><th>Usuário</th><th>Role</th><th>Plano</th><th>Status</th><th>Vencimento</th><th>Ações</th></tr></thead><tbody>${(data||[]).map(u=>`<tr><td><strong>${CellApp.escapeHtml(u.full_name||u.email)}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(u.email||'')}</p></td><td>${CellApp.roleLabel(u.role)}</td><td>${CellApp.badge(u.subscription_plan||'free')}</td><td>${CellApp.statusBadge(u.subscription_status||'inactive')}</td><td>${CellApp.formatDateBR(u.subscription_expires_at)}</td><td><button class="cell-btn cell-btn-ghost cell-btn-sm" data-edit-user="${u.id}">Editar</button></td></tr>`).join('')}</tbody></table></div>`;
    CellApp.qa('[data-edit-user]').forEach(b=>b.onclick=()=>edit(b.dataset.editUser, data.find(u=>u.id===b.dataset.editUser)));
  }
  function edit(id,u){
    document.body.insertAdjacentHTML('beforeend', `<div class="modal-backdrop open"><div class="cell-modal p-6"><div class="flex justify-between"><h2 class="text-2xl font-black">Editar usuário</h2><button class="cell-btn cell-btn-ghost" data-close>Fechar</button></div><form id="userForm" class="mt-5 cell-form-grid">
      <label><span class="cell-label">Nome</span><input name="full_name" class="cell-input" value="${CellApp.escapeHtml(u.full_name||'')}"></label>
      <label><span class="cell-label">Instituição</span><input name="institution" class="cell-input" value="${CellApp.escapeHtml(u.institution||'')}"></label>
      <label><span class="cell-label">Role</span><select name="role" class="cell-select"><option value="user">user</option><option value="staff">staff</option><option value="admin">admin</option></select></label>
      <label><span class="cell-label">Status</span><select name="subscription_status" class="cell-select"><option value="inactive">Inativo</option><option value="active">Ativo</option><option value="past_due">Pagamento em atraso</option><option value="cancelled">Cancelado</option><option value="trial">Teste</option></select></label>
      <label><span class="cell-label">Plano</span><select name="subscription_plan" class="cell-select"><option value="free">Grátis</option><option value="student">Estudante</option><option value="professional">Profissional</option><option value="institutional">Institucional</option></select></label>
      <label><span class="cell-label">Vencimento</span><input name="subscription_expires_at" type="datetime-local" class="cell-input"></label>
      <div class="md:col-span-2 flex justify-end gap-3"><button type="button" class="cell-btn cell-btn-ghost" data-close>Cancelar</button><button class="cell-btn cell-btn-primary">Salvar</button></div>
    </form></div></div>`);
    const f=CellApp.q('#userForm'); f.role.value=u.role||'user'; f.subscription_status.value=u.subscription_status||'inactive'; f.subscription_plan.value=u.subscription_plan||'free';
    CellApp.qa('[data-close]').forEach(b=>b.onclick=()=>CellApp.q('.modal-backdrop')?.remove());
    f.onsubmit=async e=>{e.preventDefault(); const fd=new FormData(f); const payload=Object.fromEntries(fd.entries()); if(!payload.subscription_expires_at) payload.subscription_expires_at=null; const {error}=await CellSupabase.client.from('profiles').update(payload).eq('id',id); if(error) return CellApp.toast(error.message,'error'); CellApp.q('.modal-backdrop')?.remove(); CellApp.toast('Usuário atualizado.'); load();};
  }
  document.addEventListener('DOMContentLoaded',()=>{ ['userSearch','userRoleFilter','userPlanFilter'].forEach(id=>CellApp.q('#'+id)?.addEventListener('input',load)); load(); });
})();
