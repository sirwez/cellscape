window.CellAdminContent = (() => {
  const OPTION = {
    access: [ ['free','Gratuito'], ['student','Estudante'], ['professional','Profissional'], ['institutional','Institucional'] ],
    status: [ ['draft','Rascunho'], ['published','Publicado'], ['archived','Arquivado'] ],
    difficulty: [ ['básico','Básico'], ['intermediário','Intermediário'], ['avançado','Avançado'] ],
    material: [ ['Sangue periférico','Sangue periférico'], ['Medula óssea','Medula óssea'], ['Aspirado medular','Aspirado medular'], ['Biópsia de medula óssea','Biópsia de medula óssea'], ['Líquido biológico','Líquido biológico'], ['Outro','Outro'] ],
    lineage: [ ['Eritroide','Eritroide'], ['Mieloide','Mieloide'], ['Linfoide','Linfoide'], ['Megacariocítica','Megacariocítica'], ['Plasmocitária','Plasmocitária'], ['Não aplicável','Não aplicável'], ['Mista','Mista'] ],
    finding: [ ['Célula normal','Célula normal'], ['Variante morfológica','Variante morfológica'], ['Alteração patológica','Alteração patológica'], ['Inclusão citoplasmática','Inclusão citoplasmática'], ['Inclusão eritrocitária','Inclusão eritrocitária'], ['Hemoparasita','Hemoparasita'], ['Artefato','Artefato'], ['Outro','Outro'] ],
    staining: [ ['May-Grünwald-Giemsa','May-Grünwald-Giemsa'], ['Wright-Giemsa','Wright-Giemsa'], ['Panótico rápido','Panótico rápido'], ['Leishman','Leishman'], ['Hematoxilina e eosina','Hematoxilina e eosina'], ['Azul de Prússia','Azul de Prússia'], ['Outra','Outra'] ],
    magnification: [ ['10x','10x'], ['40x','40x'], ['100x','100x'], ['400x','400x'], ['1000x','1000x'], ['Não informado','Não informado'] ],
    age: [ ['Recém-nascido','Recém-nascido'], ['Lactente','Lactente'], ['Criança','Criança'], ['Adolescente','Adolescente'], ['Adulto jovem','Adulto jovem'], ['Adulto','Adulto'], ['Idoso','Idoso'], ['Não informado','Não informado'] ],
    sex: [ ['Feminino','Feminino'], ['Masculino','Masculino'], ['Não informado','Não informado'], ['Não aplicável','Não aplicável'] ]
  };

  async function listImages() {
    const root = CellApp.q('#adminImages'); if (!root) return;
    await CellAuth.requireAdmin();
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty">Configure o Supabase para gerenciar imagens reais.</div>`; return; }
    let q = CellSupabase.client.from('images').select('id,code,title,short_summary,access_level,status,material,diagnosis,published_at,created_at').order('created_at',{ascending:false});
    const status = CellApp.q('#adminImageStatus')?.value; const access = CellApp.q('#adminImageAccess')?.value; const s = CellApp.q('#adminImageSearch')?.value?.trim();
    if (status) q = q.eq('status',status); if (access) q = q.eq('access_level',access); if (s) q = q.ilike('title',`%${s}%`);
    const { data, error } = await q;
    if (error) return root.innerHTML = `<div class="cell-empty">${CellApp.escapeHtml(error.message)}</div>`;
    root.innerHTML = table(['Código','Título','Acesso','Status','Material','Ações'], (data||[]).map(i=>[
      CellApp.escapeHtml(i.code||''), `<strong>${CellApp.escapeHtml(i.title)}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(i.short_summary||'')}</p>`,
      CellApp.badge(i.access_level), CellApp.statusBadge(i.status), CellApp.escapeHtml(i.material||'—'),
      actions('image', i.id, i.status)
    ])); bindActions();
  }
  async function listCases() {
    const root = CellApp.q('#adminCases'); if (!root) return;
    await CellAuth.requireAdmin();
    if (!CellSupabase.isConfigured()) { root.innerHTML = `<div class="cell-empty">Configure o Supabase para gerenciar casos reais.</div>`; return; }
    let q = CellSupabase.client.from('cases').select('id,code,title,short_summary,access_level,status,material,difficulty_level,published_at,created_at').order('created_at',{ascending:false});
    const status = CellApp.q('#adminCaseStatus')?.value; const access = CellApp.q('#adminCaseAccess')?.value; const s = CellApp.q('#adminCaseSearch')?.value?.trim();
    if (status) q = q.eq('status',status); if (access) q = q.eq('access_level',access); if (s) q = q.ilike('title',`%${s}%`);
    const { data, error } = await q;
    if (error) return root.innerHTML = `<div class="cell-empty">${CellApp.escapeHtml(error.message)}</div>`;
    root.innerHTML = table(['Código','Título','Acesso','Status','Dificuldade','Ações'], (data||[]).map(c=>[
      CellApp.escapeHtml(c.code||''), `<strong>${CellApp.escapeHtml(c.title)}</strong><p class="text-sm text-slate-500">${CellApp.escapeHtml(c.short_summary||'')}</p>`,
      CellApp.badge(c.access_level), CellApp.statusBadge(c.status), CellApp.escapeHtml(c.difficulty_level||'—'),
      actions('case', c.id, c.status) + ` <button class="cell-btn cell-btn-ghost cell-btn-sm" data-link-case="${c.id}">Vincular imagens</button>`
    ])); bindActions();
  }
  function table(headers, rows) {
    return rows.length ? `<div class="cell-table-wrap"><table class="cell-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<div class="cell-empty">Nenhum registro encontrado.</div>`;
  }
  function actions(type,id,status) {
    return `<div class="cell-action-row"><button class="cell-btn cell-btn-ghost cell-btn-sm" data-edit-${type}="${id}">Editar</button><button class="cell-btn cell-btn-secondary cell-btn-sm" data-publish-${type}="${id}">${status==='published'?'Despublicar':'Publicar'}</button><button class="cell-btn cell-btn-danger cell-btn-sm" data-delete-${type}="${id}">Excluir</button></div>`;
  }
  function opt(list,value){ return list.map(([v,l])=>`<option value="${CellApp.escapeHtml(v)}" ${String(value||'')===v?'selected':''}>${CellApp.escapeHtml(l)}</option>`).join(''); }
  function field(name,label,value='',req=false,type='text',extra=''){ return `<label><span class="cell-label">${label}</span><input class="cell-input" type="${type}" name="${name}" value="${CellApp.escapeHtml(value||'')}" ${req?'required':''} ${extra}></label>`; }
  function textarea(name,label,value='',rows=4){ return `<label><span class="cell-label">${label}</span><textarea class="cell-textarea" rows="${rows}" name="${name}">${CellApp.escapeHtml(value||'')}</textarea></label>`; }
  function select(name,label,list,value){ return `<label><span class="cell-label">${label}</span><select class="cell-select" name="${name}">${opt(list,value)}</select></label>`; }
  function section(title,content){ return `<div class="cell-section-card"><h3 class="cell-section-title">${title}</h3>${content}</div>`; }

  function imageForm(item={}) {
    return `<div class="modal-backdrop open"><div class="cell-modal"><div class="cell-modal-header"><div><p class="cell-kicker">Conteúdo editorial</p><h2 class="text-2xl font-black">${item.id?'Editar imagem':'Criar imagem'}</h2><p class="text-sm text-slate-500 mt-1">Organize metadados técnicos, acesso e publicação.</p></div><button class="cell-btn cell-btn-ghost" data-close-modal>Fechar</button></div>
      <form id="imageForm" class="cell-modal-body grid gap-5">
        ${section('Identificação', `<div class="cell-form-grid">${field('title','Título',item.title,true)}${field('slug','Slug automático',item.slug,false,'text','readonly data-slug-field')}${textarea('short_summary','Resumo curto',item.short_summary,3)}${select('access_level','Nível de acesso',OPTION.access,item.access_level||'free')}</div>`)}
        ${section('Classificação técnica', `<div class="cell-form-grid">${select('material','Material biológico',OPTION.material,item.material)}${select('lineage','Linhagem',OPTION.lineage,item.lineage)}${select('finding_type','Tipo de achado',OPTION.finding,item.finding_type)}${select('staining','Coloração',OPTION.staining,item.staining)}${select('magnification','Ampliação',OPTION.magnification,item.magnification)}${field('diagnosis','Diagnóstico associado',item.diagnosis)}</div>`)}
        ${section('Publicação e imagem', `<div class="cell-form-grid">${select('status','Status',OPTION.status,item.status||'draft')}<label><span class="cell-label">Arquivo da imagem</span><div class="cell-upload-box"><div class="cell-image-preview" id="imagePreview">${item.image_path ? 'Imagem atual mantida se não enviar novo arquivo' : '<img src="assets/logo/cellscape-symbol.png" alt="Cellscape">'}</div><input class="cell-input" type="file" name="file" accept="image/*"></div></label></div>`)}
        ${section('Descrição completa', textarea('description','Descrição morfológica / análise',item.description,6))}
        <div class="flex flex-col-reverse sm:flex-row justify-end gap-3"><button type="button" class="cell-btn cell-btn-ghost" data-close-modal>Cancelar</button><button type="submit" class="cell-btn cell-btn-primary">Salvar conteúdo</button></div>
      </form></div></div>`;
  }
  function caseForm(item={}) {
    return `<div class="modal-backdrop open"><div class="cell-modal"><div class="cell-modal-header"><div><p class="cell-kicker">Caso educacional</p><h2 class="text-2xl font-black">${item.id?'Editar caso':'Criar caso'}</h2><p class="text-sm text-slate-500 mt-1">Estruture o raciocínio clínico/laboratorial sem dados identificáveis.</p></div><button class="cell-btn cell-btn-ghost" data-close-modal>Fechar</button></div>
      <form id="caseForm" class="cell-modal-body grid gap-5">
        ${section('Identificação do caso', `<div class="cell-form-grid">${field('title','Título',item.title,true)}${field('slug','Slug automático',item.slug,false,'text','readonly data-slug-field')}${textarea('short_summary','Resumo curto',item.short_summary,3)}${select('access_level','Nível de acesso',OPTION.access,item.access_level||'free')}</div>`)}
        ${section('Dados educacionais', `<div class="cell-form-grid">${select('patient_age_range','Faixa etária',OPTION.age,item.patient_age_range)}${select('patient_sex','Sexo',OPTION.sex,item.patient_sex)}${select('material','Material',OPTION.material,item.material)}${select('difficulty_level','Dificuldade',OPTION.difficulty,item.difficulty_level||'básico')}${field('hypothesis','Hipótese diagnóstica',item.hypothesis)}${select('status','Status',OPTION.status,item.status||'draft')}</div>`)}
        ${section('Conteúdo clínico/laboratorial', `${textarea('clinical_summary','Resumo clínico/laboratorial',item.clinical_summary,5)}<div class="mt-4">${textarea('main_findings','Principais achados',item.main_findings,5)}</div>`)}
        <div class="flex flex-col-reverse sm:flex-row justify-end gap-3"><button type="button" class="cell-btn cell-btn-ghost" data-close-modal>Cancelar</button><button class="cell-btn cell-btn-primary">Salvar caso</button></div>
      </form></div></div>`;
  }
  function updateSlug(form, fallback){
    const title = form.querySelector('[name="title"]'); const slug = form.querySelector('[name="slug"]');
    if (!title || !slug) return;
    const apply = () => { if (!slug.dataset.userEdited) slug.value = CellApp.slugify(title.value) || fallback; };
    title.addEventListener('input', apply); slug.addEventListener('input',()=>slug.dataset.userEdited='true'); apply();
  }
  function bindFilePreview(form){ const input=form.querySelector('input[type="file"]'); const preview=form.querySelector('#imagePreview'); if(!input||!preview)return; input.addEventListener('change',()=>{const file=input.files?.[0]; if(!file)return; const url=URL.createObjectURL(file); preview.innerHTML=`<img src="${url}" alt="Prévia da imagem">`;}); }

  async function openImage(id=null) {
    let item = {};
    if (id) { const { data } = await CellSupabase.client.from('images').select('*').eq('id',id).maybeSingle(); item = data || {}; }
    CellApp.q('#imageModalRoot').innerHTML = imageForm(item); bindModal();
    const form=CellApp.q('#imageForm'); updateSlug(form, item.id ? `imagem-${CellApp.shortId(item.id)}` : `imagem-${Date.now().toString(36)}`); bindFilePreview(form);
    form.onsubmit = async e => {
      e.preventDefault(); const fd = new FormData(e.target); let image_path = item.image_path || null;
      const file = fd.get('file'); if (file && file.size) image_path = await CellSupabase.uploadImage(file,'images');
      const payload = Object.fromEntries(fd.entries()); delete payload.file;
      payload.slug = payload.slug || CellApp.slugify(payload.title) || `imagem-${Date.now().toString(36)}`;
      payload.image_path = image_path; payload.updated_by = CellAuth.user.id; if (!id) payload.created_by = CellAuth.user.id;
      if (payload.status === 'published' && !item.published_at) payload.published_at = new Date().toISOString();
      const req = id ? CellSupabase.client.from('images').update(payload).eq('id',id) : CellSupabase.client.from('images').insert(payload);
      const { error } = await req; if (error) return CellApp.toast(CellSupabase.errorMessage(error),'error');
      CellApp.toast('Imagem salva.'); closeModal(); listImages();
    };
  }
  async function openCase(id=null) {
    let item = {};
    if (id) { const { data } = await CellSupabase.client.from('cases').select('*').eq('id',id).maybeSingle(); item = data || {}; }
    CellApp.q('#caseModalRoot').innerHTML = caseForm(item); bindModal();
    const form=CellApp.q('#caseForm'); updateSlug(form, item.id ? `caso-${CellApp.shortId(item.id)}` : `caso-${Date.now().toString(36)}`);
    form.onsubmit = async e => {
      e.preventDefault(); const fd = new FormData(e.target); const payload = Object.fromEntries(fd.entries());
      payload.slug = payload.slug || CellApp.slugify(payload.title) || `caso-${Date.now().toString(36)}`;
      payload.updated_by = CellAuth.user.id; if (!id) payload.created_by = CellAuth.user.id;
      if (payload.status === 'published' && !item.published_at) payload.published_at = new Date().toISOString();
      const req = id ? CellSupabase.client.from('cases').update(payload).eq('id',id) : CellSupabase.client.from('cases').insert(payload);
      const { error } = await req; if (error) return CellApp.toast(CellSupabase.errorMessage(error),'error');
      CellApp.toast('Caso salvo.'); closeModal(); listCases();
    };
  }
  async function linkCase(caseId){
    const { data: images } = await CellSupabase.client.from('images').select('id,code,title,access_level').eq('status','published').order('title');
    const { data: rel } = await CellSupabase.client.from('case_images').select('image_id').eq('case_id',caseId); const linked = new Set((rel||[]).map(r=>r.image_id));
    CellApp.q('#caseModalRoot').innerHTML = `<div class="modal-backdrop open"><div class="cell-modal"><div class="cell-modal-header"><div><p class="cell-kicker">Imagens vinculadas</p><h2 class="text-2xl font-black">Vincular imagens ao caso</h2></div><button class="cell-btn cell-btn-ghost" data-close-modal>Fechar</button></div><form id="linkForm" class="cell-modal-body grid gap-3">${(images||[]).map(i=>`<label class="cell-panel p-3 flex gap-3 items-center"><input type="checkbox" name="image" value="${i.id}" ${linked.has(i.id)?'checked':''}><span><strong>${CellApp.escapeHtml(i.code||'')}</strong> ${CellApp.escapeHtml(i.title)} ${CellApp.badge(i.access_level)}</span></label>`).join('') || '<div class="cell-empty">Nenhuma imagem publicada.</div>'}<button class="cell-btn cell-btn-primary mt-3">Salvar vínculos</button></form></div></div>`;
    bindModal(); CellApp.q('#linkForm').onsubmit=async e=>{ e.preventDefault(); await CellSupabase.client.from('case_images').delete().eq('case_id',caseId); const rows=CellApp.qa('input[name="image"]:checked', e.target).map(x=>({case_id:caseId,image_id:x.value})); if(rows.length){ const {error}=await CellSupabase.client.from('case_images').insert(rows); if(error) return CellApp.toast(error.message,'error'); } CellApp.toast('Vínculos atualizados.'); closeModal(); };
  }
  function closeModal(){ CellApp.qa('.modal-backdrop').forEach(x=>x.remove()); }
  function bindModal(){ CellApp.qa('[data-close-modal]').forEach(b=>b.onclick=closeModal); }
  function bindActions(){
    CellApp.qa('[data-edit-image]').forEach(b=>b.onclick=()=>openImage(b.dataset.editImage));
    CellApp.qa('[data-edit-case]').forEach(b=>b.onclick=()=>openCase(b.dataset.editCase));
    CellApp.qa('[data-link-case]').forEach(b=>b.onclick=()=>linkCase(b.dataset.linkCase));
    CellApp.qa('[data-publish-image]').forEach(b=>b.onclick=()=>toggle('images',b.dataset.publishImage,'imagem'));
    CellApp.qa('[data-publish-case]').forEach(b=>b.onclick=()=>toggle('cases',b.dataset.publishCase,'caso'));
    CellApp.qa('[data-delete-image]').forEach(b=>b.onclick=()=>del('images',b.dataset.deleteImage,'imagem'));
    CellApp.qa('[data-delete-case]').forEach(b=>b.onclick=()=>del('cases',b.dataset.deleteCase,'caso'));
  }
  async function toggle(tableName,id,label){ const { data }=await CellSupabase.client.from(tableName).select('status').eq('id',id).single(); const next=data.status==='published'?'draft':'published'; const {error}=await CellSupabase.client.from(tableName).update({status:next,published_at:next==='published'?new Date().toISOString():null}).eq('id',id); if(error) return CellApp.toast(error.message,'error'); CellApp.toast(`${label} ${next==='published'?'publicado':'despublicado'}.`); tableName==='images'?listImages():listCases(); }
  async function del(tableName,id,label){ if(!confirm(`Excluir ${label}?`)) return; const {error}=await CellSupabase.client.from(tableName).delete().eq('id',id); if(error) return CellApp.toast(error.message,'error'); CellApp.toast(`${label} excluído.`); tableName==='images'?listImages():listCases(); }
  function init(){
    CellApp.q('[data-open-image-modal]')?.addEventListener('click',()=>openImage());
    CellApp.q('[data-open-case-modal]')?.addEventListener('click',()=>openCase());
    ['adminImageStatus','adminImageAccess','adminImageSearch'].forEach(id=>CellApp.q('#'+id)?.addEventListener('input',listImages));
    ['adminCaseStatus','adminCaseAccess','adminCaseSearch'].forEach(id=>CellApp.q('#'+id)?.addEventListener('input',listCases));
    listImages(); listCases();
  }
  document.addEventListener('DOMContentLoaded', init);
  return { listImages, listCases };
})();
