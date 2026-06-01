window.CellCases = (() => {
  let items = [];
  async function load() {
    await CellAuth.loadSession();
    if (!CellSupabase.isConfigured()) return (await CellCatalog.loadTeasers()).filter(i=>i.content_type==='case');
    const { data, error } = await CellSupabase.client.from('content_teasers').select('*').eq('content_type','case').order('published_at', { ascending:false });
    if (error) throw error;
    return (data||[]).map(i=>({...i, locked: !CellAuth.canAccess(i.access_level)}));
  }
  function render() {
    const root = CellApp.q('#casesGrid'); if (!root) return;
    const s = (CellApp.q('#caseSearch')?.value||'').toLowerCase();
    const diff = CellApp.q('#caseLevel')?.value||'';
    const access = CellApp.q('#caseAccess')?.value||'';
    const out = items.filter(i => (!s || `${i.title} ${i.short_summary}`.toLowerCase().includes(s)) && (!access || i.access_level===access) && (!diff || (i.difficulty_level||'')===diff));
    root.innerHTML = out.length ? out.map(i => {
      if (i.locked) return CellApp.renderLockedCard(i,'caso');
      return `<article class="case-card p-5 gap-3">
        <div class="flex items-center justify-between">${CellApp.badge(i.access_level)}<span class="text-xs font-black text-slate-400">${CellApp.escapeHtml(i.code||'')}</span></div>
        <h3 class="text-xl font-black text-[var(--deep)]">${CellApp.escapeHtml(i.title)}</h3>
        <p class="text-sm leading-6 text-slate-600">${CellApp.escapeHtml(i.short_summary||'')}</p>
        <a href="caso.html?id=${i.id}" class="cell-btn cell-btn-ghost mt-auto">Ver caso</a>
      </article>`;
    }).join('') : `<div class="cell-empty col-span-full">Nenhum caso encontrado.</div>`;
  }
  async function init() {
    if (!CellApp.q('#casesGrid')) return;
    items = await load(); render();
    ['caseSearch','caseLevel','caseAccess'].forEach(id => CellApp.q('#'+id)?.addEventListener('input',render));
  }
  document.addEventListener('DOMContentLoaded', init);
})();
