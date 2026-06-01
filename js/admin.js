window.CellAdmin = (() => {
  async function counts() {
    if (!CellSupabase.isConfigured()) return { users:0, subscribers:0, images:0, premium:0, cases:0, payments:0, overdue:0 };
    const [profiles, images, cases, payments] = await Promise.all([
      CellSupabase.client.from('profiles').select('id,subscription_status', { count:'exact', head:false }),
      CellSupabase.client.from('images').select('id,access_level,status', { count:'exact', head:false }),
      CellSupabase.client.from('cases').select('id,status', { count:'exact', head:false }),
      CellSupabase.client.from('payment_events').select('id', { count:'exact', head:false }).limit(10)
    ]);
    const users = profiles.data || [], imgs = images.data || [], cs = cases.data || [];
    return {
      users: users.length,
      subscribers: users.filter(u=>u.subscription_status==='active').length,
      images: imgs.filter(i=>i.status==='published').length,
      premium: imgs.filter(i=>i.access_level !== 'free').length,
      cases: cs.filter(c=>c.status==='published').length,
      payments: payments.data?.length || 0,
      overdue: users.filter(u=>u.subscription_status==='past_due').length
    };
  }
  async function init() {
    const root = CellApp.q('#adminDashboard'); if (!root) return;
    await CellAuth.requireAdmin();
    const c = await counts();
    root.innerHTML = `<div class="cell-grid cell-grid-4">
      ${metric('Usuários ativos', c.users, 'admin-usuarios.html')}
      ${metric('Assinantes ativos', c.subscribers, 'admin-assinaturas.html')}
      ${metric('Conteúdos publicados', c.images + c.cases, 'admin-imagens.html')}
      ${metric('Conteúdos premium', c.premium, 'admin-imagens.html')}
      ${metric('Pagamentos recentes', c.payments, 'admin-pagamentos.html')}
      ${metric('Em atraso', c.overdue, 'admin-assinaturas.html')}
      ${metric('Casos publicados', c.cases, 'admin-casos.html')}
      ${metric('Imagens publicadas', c.images, 'admin-imagens.html')}
    </div>
    <div class="grid gap-6 lg:grid-cols-2 mt-6">
      <div class="cell-card p-6"><p class="cell-kicker">Ações rápidas</p><div class="mt-5 grid gap-3 sm:grid-cols-2">
        <a class="cell-btn cell-btn-primary" href="admin-imagens.html">Criar imagem</a>
        <a class="cell-btn cell-btn-primary" href="admin-casos.html">Criar caso</a>
        <a class="cell-btn cell-btn-ghost" href="admin-assinaturas.html">Assinaturas</a>
        <a class="cell-btn cell-btn-ghost" href="admin-pagamentos.html">Pagamentos</a>
      </div></div>
      <div class="cell-card p-6"><p class="cell-kicker">Operação</p><h2 class="text-2xl font-black mt-2">Painel editorial</h2><p class="mt-3 leading-7 text-slate-600">Gerencie conteúdos, níveis de acesso, usuários e assinaturas sem expor chaves sensíveis no frontend.</p></div>
    </div>`;
  }
  function metric(label,value,href){ return `<a href="${href}" class="cell-card p-5 hover:scale-[1.01] transition"><p class="cell-kicker">${label}</p><strong class="block mt-2 text-3xl font-black text-[var(--deep)]">${value}</strong></a>`; }
  document.addEventListener('DOMContentLoaded', init);
})();
