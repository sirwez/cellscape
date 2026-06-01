window.CellDetail = (() => {
  const params = new URLSearchParams(location.search);
  const id = params.get('id');

  async function loadImage() {
    await CellAuth.loadSession();
    const root = CellApp.q('#imageDetail'); if (!root) return;
    if (!id) { root.innerHTML = `<div class="cell-empty">Imagem não informada.</div>`; return; }

    let teaser = null;
    if (CellSupabase.isConfigured()) {
      const { data } = await CellSupabase.client.from('content_teasers').select('*').eq('content_type','image').eq('id',id).maybeSingle();
      teaser = data;
    } else teaser = (await CellCatalog.loadTeasers()).find(i=>i.id===id) || null;

    if (!teaser) { root.innerHTML = `<div class="cell-empty">Imagem não encontrada ou sem acesso.</div>`; return; }
    if (!CellAuth.canAccess(teaser.access_level)) { root.innerHTML = upgrade(teaser,'imagem'); return; }

    let item = teaser, signed = null;
    if (CellSupabase.isConfigured()) {
      const { data, error } = await CellSupabase.client.from('images').select('*, content_categories(name)').eq('id',id).maybeSingle();
      if (error || !data) { root.innerHTML = upgrade(teaser,'imagem'); return; }
      item = data;
      if (item.image_path) signed = await CellSupabase.signedUrl(item.image_path);
    }

    root.innerHTML = `<div class="cell-page-header">
        <p class="cell-kicker">${CellApp.escapeHtml(item.code||'Imagem')}</p>
        <h1 class="text-4xl md:text-5xl font-black text-[var(--deep)]">${CellApp.escapeHtml(item.title)}</h1>
        <div class="mt-4 flex flex-wrap gap-2">${CellApp.badge(item.access_level)} ${CellApp.statusBadge(item.status || 'published')}</div>
      </div>
      <div class="grid gap-6 lg:grid-cols-[1fr_.8fr]">
        <div class="cell-card p-4">${signed ? `<img class="w-full rounded-[22px]" src="${signed}" alt="${CellApp.escapeHtml(item.title)}">` : CellApp.imagePlaceholder(item.code||'Cellscape')}</div>
        <div class="cell-card p-6">
          <h2 class="text-2xl font-black">Descrição técnica</h2>
          <p class="mt-4 leading-7 text-slate-700">${CellApp.escapeHtml(item.description || item.short_summary || '')}</p>
          <dl class="mt-6 grid grid-cols-2 gap-3 text-sm">
            ${meta('Material', item.material)}${meta('Linhagem', item.lineage)}${meta('Achado', item.finding_type)}${meta('Coloração', item.staining)}${meta('Ampliação', item.magnification)}${meta('Diagnóstico', item.diagnosis)}
          </dl>
          <button id="favBtn" class="cell-btn cell-btn-ghost mt-6">Salvar favorito</button>
        </div>
      </div>`;
    CellApp.q('#favBtn')?.addEventListener('click',()=>fav('image', id));
  }

  async function loadCase() {
    await CellAuth.loadSession();
    const root = CellApp.q('#caseDetail'); if (!root) return;
    if (!id) { root.innerHTML = `<div class="cell-empty">Caso não informado.</div>`; return; }

    let teaser = null;
    if (CellSupabase.isConfigured()) {
      const { data } = await CellSupabase.client.from('content_teasers').select('*').eq('content_type','case').eq('id',id).maybeSingle();
      teaser = data;
    } else teaser = (await CellCatalog.loadTeasers()).find(i=>i.id===id) || null;

    if (!teaser) { root.innerHTML = `<div class="cell-empty">Caso não encontrado ou sem acesso.</div>`; return; }
    if (!CellAuth.canAccess(teaser.access_level)) { root.innerHTML = upgrade(teaser,'caso'); return; }

    let item = teaser, linked = [];
    if (CellSupabase.isConfigured()) {
      const { data, error } = await CellSupabase.client.from('cases').select('*').eq('id',id).maybeSingle();
      if (error || !data) { root.innerHTML = upgrade(teaser,'caso'); return; }
      item = data;
      const { data: links } = await CellSupabase.client.from('case_images').select('image_id, images(id, code, title, short_summary, access_level)').eq('case_id',id);
      linked = (links || []).map(l => l.images).filter(Boolean);
    }

    root.innerHTML = `<div class="cell-page-header">
      <p class="cell-kicker">${CellApp.escapeHtml(item.code||'Caso')}</p>
      <h1 class="text-4xl md:text-5xl font-black text-[var(--deep)]">${CellApp.escapeHtml(item.title)}</h1>
      <div class="mt-4 flex flex-wrap gap-2">${CellApp.badge(item.access_level)} ${CellApp.statusBadge(item.status || 'published')}</div>
    </div>
    <div class="grid gap-6 lg:grid-cols-[.75fr_1.25fr]">
      <aside class="cell-card p-6 h-max">
        <h2 class="font-black text-xl">Metadados</h2>
        <dl class="mt-4 grid gap-3 text-sm">${meta('Faixa etária', item.patient_age_range)}${meta('Sexo', item.patient_sex)}${meta('Material', item.material)}${meta('Dificuldade', item.difficulty_level)}${meta('Hipótese', item.hypothesis)}</dl>
      </aside>
      <section class="grid gap-5">
        <div class="cell-card p-6"><h2 class="text-2xl font-black">Resumo clínico</h2><p class="mt-4 leading-7 text-slate-700">${CellApp.escapeHtml(item.clinical_summary || item.short_summary || '')}</p></div>
        <div class="cell-card p-6"><h2 class="text-2xl font-black">Principais achados</h2><p class="mt-4 leading-7 text-slate-700">${CellApp.escapeHtml(item.main_findings || '')}</p></div>
        <div class="cell-card p-6"><h2 class="text-2xl font-black">Imagens vinculadas</h2><div class="mt-4 cell-grid cell-grid-2">${linked.length ? linked.map(img=>`<a href="imagem.html?id=${img.id}" class="cell-panel p-4"><strong>${CellApp.escapeHtml(img.code||'')}</strong><p class="font-black mt-1">${CellApp.escapeHtml(img.title)}</p><p class="text-sm text-slate-600 mt-1">${CellApp.escapeHtml(img.short_summary||'')}</p></a>`).join('') : `<div class="cell-empty col-span-full">Nenhuma imagem vinculada a este caso.</div>`}</div></div>
      </section>
    </div>`;
  }

  function meta(k,v){ return `<div class="cell-panel p-3"><dt class="font-black text-slate-500 text-xs uppercase">${k}</dt><dd class="mt-1 font-bold text-slate-800">${CellApp.escapeHtml(v || '—')}</dd></div>`; }
  function upgrade(teaser,type){ return `<div class="cell-card p-8 text-center max-w-3xl mx-auto"><div class="locked-veil rounded-[24px] mb-6"></div><p class="cell-kicker">Conteúdo premium</p><h1 class="text-4xl font-black text-[var(--deep)] mt-2">${CellApp.escapeHtml(teaser.title)}</h1><p class="mt-4 text-slate-600 leading-7">${CellApp.escapeHtml(teaser.short_summary || 'Este conteúdo está disponível para assinantes.')}</p><div class="mt-6">${CellApp.badge(teaser.access_level)}</div><a href="assinatura.html" class="cell-btn cell-btn-primary mt-7">Assinar para acessar ${type}</a></div>`; }
  async function fav(type,id) {
    await CellAuth.requireAuth();
    if (!CellSupabase.isConfigured()) return CellApp.toast('Favorito salvo no modo demo.');
    const { error } = await CellSupabase.client.from('favorites').insert({ user_id: CellAuth.user.id, content_type:type, content_id:id });
    if (error) return CellApp.toast(CellSupabase.errorMessage(error),'error');
    CellApp.toast('Favorito salvo.');
  }
  document.addEventListener('DOMContentLoaded', () => { loadImage(); loadCase(); });
})();
