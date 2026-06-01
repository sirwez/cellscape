window.CellAuth = (() => {
  let currentUser = null;
  let currentProfile = null;
  const ADMIN_ROLES = ['admin','staff','owner'];
  const CACHE_KEY = 'cell_auth_cache_v1';
  const RANK = { free:0, student:10, professional:20, institutional:30 };

  function isDemoMode() { return !CellSupabase.isConfigured(); }
  function cachedProfile() { try { return JSON.parse(localStorage.getItem(CACHE_KEY)||'null'); } catch { return null; } }
  function cacheAuth(user, profile) {
    try {
      if (!user) return localStorage.removeItem(CACHE_KEY);
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        id:user.id, email:user.email || profile?.email || '', full_name:profile?.full_name || user.user_metadata?.full_name || user.email || '',
        institution:profile?.institution || user.user_metadata?.institution || '', role:profile?.role || 'user', status:profile?.status || 'active',
        subscription_status:profile?.subscription_status || 'inactive', subscription_plan:profile?.subscription_plan || 'free',
        subscription_cycle:profile?.subscription_cycle || null, subscription_expires_at:profile?.subscription_expires_at || null, cached_at:Date.now()
      }));
    } catch {}
  }

  function demoProfile() {
    return JSON.parse(localStorage.getItem('cell_demo_profile') || 'null');
  }
  function makeDemo(email='admin@cellscape.local') {
    const role = email.includes('staff') ? 'staff' : email.includes('user') ? 'user' : 'admin';
    const plan = email.includes('pro') ? 'professional' : email.includes('student') ? 'student' : email.includes('inst') ? 'institutional' : 'free';
    return { id:'demo-user', email, full_name:email.split('@')[0], institution:'Instituição Demo', role, status:'active', subscription_status: plan === 'free' ? 'inactive' : 'active', subscription_plan:plan };
  }

  async function loadSession() {
    if (isDemoMode()) {
      const demo = demoProfile();
      currentUser = demo; currentProfile = demo;
      if (demo) cacheAuth(demo, demo);
      return { user: currentUser, profile: currentProfile };
    }
    const { data } = await CellSupabase.client.auth.getSession();
    currentUser = data?.session?.user || null;
    currentProfile = null;
    if (currentUser) {
      const { data: profile, error } = await CellSupabase.client.from('profiles').select('*').eq('id', currentUser.id).maybeSingle();
      if (error) console.warn('Profile:', error);
      currentProfile = profile ? { ...profile, email: profile.email || currentUser.email } : {
        id: currentUser.id, email: currentUser.email, full_name: currentUser.user_metadata?.full_name || currentUser.email, role:'user', status:'active', subscription_plan:'free', subscription_status:'inactive'
      };
      cacheAuth(currentUser, currentProfile);
    } else cacheAuth(null, null);
    return { user: currentUser, profile: currentProfile };
  }

  async function login(email, password) {
    if (isDemoMode()) {
      const p = makeDemo(email); localStorage.setItem('cell_demo_profile', JSON.stringify(p)); currentUser=p; currentProfile=p; cacheAuth(p,p);
      CellApp.toast('Login demo realizado. Configure o Supabase para autenticação real.');
      setTimeout(()=>location.href='perfil.html', 300); return;
    }
    const { error } = await CellSupabase.client.auth.signInWithPassword({ email, password });
    if (error) return CellApp.toast(error.message, 'error');
    await loadSession(); CellApp.toast('Login realizado.'); setTimeout(()=>location.href='perfil.html', 300);
  }

  async function signup(input) {
    const fullName = String(input?.fullName || input?.full_name || '').trim();
    const institution = String(input?.institution || '').trim();
    const email = String(input?.email || '').trim();
    const password = String(input?.password || '');
    if (!email || !password) return CellApp.toast('Informe email e senha para criar a conta.', 'error');

    if (isDemoMode()) {
      const p = makeDemo(email); p.full_name = fullName || p.full_name; p.institution = institution || 'Instituição Demo';
      localStorage.setItem('cell_demo_profile', JSON.stringify(p)); currentUser=p; currentProfile=p; cacheAuth(p,p);
      CellApp.toast('Cadastro demo realizado.'); setTimeout(()=>location.href='perfil.html', 300); return;
    }
    const { data, error } = await CellSupabase.client.auth.signUp({ email, password, options:{ data:{ full_name:fullName, institution } } });
    if (error) return CellApp.toast(error.message, 'error');
    if (data.session) { await loadSession(); CellApp.toast('Conta criada. Você já está logado.'); location.href='perfil.html'; return; }
    CellApp.toast('Conta criada. Faça login para continuar.'); location.href='login.html';
  }

  async function logout() {
    if (CellSupabase.isConfigured()) await CellSupabase.client.auth.signOut();
    localStorage.removeItem('cell_demo_profile'); localStorage.removeItem(CACHE_KEY); currentUser=null; currentProfile=null;
    CellApp.toast('Sessão encerrada.'); setTimeout(()=>location.href='login.html', 300);
  }

  function isAdminLike() { return Boolean(currentProfile && ADMIN_ROLES.includes(currentProfile.role)); }
  function accessRank() {
    if (isAdminLike()) return 100;
    if (!currentProfile) return 0;
    if (currentProfile.subscription_status !== 'active' && currentProfile.subscription_status !== 'trial') return 0;
    if (currentProfile.subscription_expires_at && new Date(currentProfile.subscription_expires_at) < new Date()) return 0;
    return RANK[currentProfile.subscription_plan] || 0;
  }
  function canAccess(level='free') {
    if (isAdminLike()) return true;
    return accessRank() >= (RANK[level] || 0);
  }

  async function requireAuth() {
    await loadSession();
    if (!currentUser) {
      const next = encodeURIComponent(location.pathname.split('/').pop()+location.search);
      location.href = `login.html?next=${next}`;
      throw new Error('Usuário não autenticado');
    }
    return { currentUser, currentProfile };
  }
  async function requireAdmin() {
    await requireAuth();
    if (!isAdminLike()) {
      document.body.innerHTML = `<main class="cell-shell cell-page-section"><div class="cell-card p-8"><h1 class="text-3xl font-black text-[var(--deep)]">Acesso restrito</h1><p class="mt-3 text-slate-600">Esta área é exclusiva para administradores e staff editorial.</p><div class="mt-6"><a class="cell-btn cell-btn-primary" href="index.html">Voltar ao início</a></div></div></main>`;
      throw new Error('Acesso restrito');
    }
    return { currentUser, currentProfile };
  }
  function refreshAuthLabel(el) {
    if (!el) return;
    el.textContent = currentUser ? (currentProfile?.full_name || currentUser.email || 'Perfil') : 'Entrar';
    el.href = currentUser ? 'perfil.html' : 'login.html';
  }

  return { loadSession, login, signup, logout, requireAuth, requireAdmin, refreshAuthLabel, isAdminLike, canAccess, accessRank, cachedProfile, isDemoMode,
    get user(){ return currentUser; }, get profile(){ return currentProfile; }
  };
})();
