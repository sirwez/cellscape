window.CellCatalog = (() => {
  const DEMO = [
    { content_type:'image', id:'demo-img-1', code:'IMG-000001', title:'Hemácias microcíticas e hipocrômicas', short_summary:'Padrão eritrocitário compatível com microcitose e hipocromia.', access_level:'free', category:'Anemias', published_at:new Date().toISOString(), locked:false },
    { content_type:'image', id:'demo-img-2', code:'IMG-000002', title:'Blastos mieloides em sangue periférico', short_summary:'Reconhecimento de células imaturas em contexto educacional.', access_level:'professional', category:'Hemopatias malignas', published_at:new Date().toISOString(), locked:true },
    { content_type:'case', id:'demo-case-1', code:'CASO-000001', title:'Caso — anemia microcítica hipocrômica', short_summary:'Caso introdutório sobre alterações eritrocitárias.', access_level:'free', category:'Casos', published_at:new Date().toISOString(), locked:false },
    { content_type:'case', id:'demo-case-2', code:'CASO-000002', title:'Caso — suspeita de leucemia aguda', short_summary:'Discussão avançada de blastos e exames complementares.', access_level:'professional', category:'Casos', published_at:new Date().toISOString(), locked:true }
  ];
  let state = { items:[], page:1, perPage:9 };

  async function loadTeasers() {
    if (!CellSupabase.isConfigured()) return DEMO.map(x => ({...x, locked: !CellAuth.canAccess(x.access_level)}));
    const { data, error } = await CellSupabase.client.from('content_teasers').select('*').order('published_at', { ascending:false });
    if (error) throw error;
    return (data || []).map(item => ({ ...item, locked: !CellAuth.canAccess(item.access_level) }));
  }

  function filtered() {
    const s = (CellApp.q('#searchInput')?.value || '').toLowerCase();
    const access = CellApp.q('#accessFilter')?.value || '';
    const type = CellApp.q('#typeFilter')?.value || '';
    let items = state.items.filter(i => (!s || `${i.title} ${i.short_summary} ${i.category}`.toLowerCase().includes(s)) && (!access || i.access_level === access) && (!type || i.content_type === type));
    const sort = CellApp.q('#sortFilter')?.value || 'recent';
    if (sort === 'title') items.sort((a,b)=>String(a.title).localeCompare(String(b.title)));
    if (sort === 'access') items.sort((a,b)=>String(a.access_level).localeCompare(String(b.access_level)));
    return items;
  }

  function card(item) {
    if (item.locked) return CellApp.renderLockedCard(item, item.content_type === 'case' ? 'caso' : 'imagem');
    const url = item.content_type === 'case' ? `caso.html?id=${item.id}` : `imagem.html?id=${item.id}`;
    return `<article class="image-card">
      ${CellApp.imagePlaceholder(item.content_type === 'case' ? 'Caso' : (item.code || 'Imagem'))}
      <div class="p-5 flex-1 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">${CellApp.badge(item.access_level)}<span class="text-xs font-black text-slate-400">${CellApp.escapeHtml(item.code || '')}</span></div>
        <h3 class="text-lg font-black text-[var(--deep)]">${CellApp.escapeHtml(item.title)}</h3>
        <p class="text-sm leading-6 text-slate-600">${CellApp.escapeHtml(item.short_summary || '')}</p>
        <a class="cell-btn cell-btn-ghost mt-auto" href="${url}">Ver detalhes</a>
      </div>
    </article>`;
  }

  function render() {
    const grid = CellApp.q('#catalogGrid'); if (!grid) return;
    const items = filtered();
    CellApp.q('#resultCount').textContent = `${items.length} conteúdo(s) encontrado(s)`;
    const start = (state.page - 1) * state.perPage;
    const paged = items.slice(start, start + state.perPage);
    grid.innerHTML = paged.length ? paged.map(card).join('') : `<div class="cell-empty col-span-full">Nenhum conteúdo encontrado.</div>`;
    const total = Math.ceil(items.length / state.perPage) || 1;
    CellApp.q('#catalogPagination').innerHTML = Array.from({length:total},(_,i)=>`<button class="cell-btn ${state.page===i+1?'cell-btn-primary':'cell-btn-ghost'} cell-btn-sm" data-page="${i+1}">${i+1}</button>`).join('');
    CellApp.qa('[data-page]').forEach(b=>b.onclick=()=>{state.page=Number(b.dataset.page);render();});
  }

  async function renderLatest() {
    const root = CellApp.q('#latestContent'); if (!root) return;
    await CellAuth.loadSession();
    const items = (await loadTeasers()).slice(0,3);
    root.innerHTML = items.length ? items.map(card).join('') : `<div class="cell-empty col-span-full">Nenhuma publicação ainda.</div>`;
    const images = items.filter(i=>i.content_type==='image').length;
    const cases = items.filter(i=>i.content_type==='case').length;
    const sImg = CellApp.q('[data-stat="images"]'); if (sImg) sImg.textContent = images || '--';
    const sCase = CellApp.q('[data-stat="cases"]'); if (sCase) sCase.textContent = cases || '--';
  }

  async function renderFavorites() {
    const root = CellApp.q('#favoritesGrid'); if (!root) return;
    await CellAuth.requireAuth();
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty col-span-full">Favoritos demo indisponíveis.</div>`; return; }
    const { data, error } = await CellSupabase.client.from('favorites').select('*').eq('user_id', CellAuth.user.id).order('created_at', { ascending:false });
    if (error) throw error;
    root.innerHTML = data?.length ? data.map(f => `<article class="cell-card p-5"><h3 class="font-black">${f.content_type} ${f.content_id}</h3><p class="text-slate-600 text-sm mt-2">Abra o conteúdo relacionado pelo catálogo.</p></article>`).join('') : `<div class="cell-empty col-span-full">Nenhum favorito salvo ainda.</div>`;
  }

  async function init() {
    await CellAuth.loadSession();
    if (CellApp.q('#catalogGrid')) {
      state.items = await loadTeasers();
      render();
      ['searchInput','accessFilter','typeFilter','sortFilter'].forEach(id => CellApp.q('#'+id)?.addEventListener('input',()=>{state.page=1;render();}));
      CellApp.q('#filterToggle')?.addEventListener('click',()=>CellApp.q('#filterBody')?.classList.toggle('hidden'));
    }
    await renderLatest();
    await renderFavorites();
  }
  document.addEventListener('DOMContentLoaded', init);
  return { loadTeasers };
})();
