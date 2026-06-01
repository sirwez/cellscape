window.CellSupabase = (() => {
  const CONFIG = {
    SUPABASE_URL: 'https://ngnfnvahjjzrmwqnpvgv.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_maZze_ZZyQZ5JCMLMXMnbw_A7nodC8V',
    STORAGE_BUCKET: 'cellscape-images'
  };

  const isConfigured = () =>
    CONFIG.SUPABASE_URL.startsWith('https://') &&
    CONFIG.SUPABASE_URL.includes('.supabase.co') &&
    CONFIG.SUPABASE_ANON_KEY &&
    CONFIG.SUPABASE_ANON_KEY.length > 20 &&
    !CONFIG.SUPABASE_URL.includes('COLE_AQUI') &&
    !CONFIG.SUPABASE_ANON_KEY.includes('COLE_AQUI');

  const client = isConfigured()
    ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: window.localStorage
        }
      })
    : null;

  async function signedUrl(path, seconds = 3600) {
    if (!client || !path) return null;

    const { data, error } = await client.storage
      .from(CONFIG.STORAGE_BUCKET)
      .createSignedUrl(path, seconds);

    if (error) throw error;

    return data?.signedUrl || null;
  }

  async function uploadImage(file, folder = 'editorial') {
    if (!client || !file) return null;

    const safe = file.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-');

    const path = `${folder}/${Date.now()}-${safe}`;

    const { error } = await client.storage
      .from(CONFIG.STORAGE_BUCKET)
      .upload(path, file, { upsert: false });

    if (error) throw error;

    return path;
  }

  function errorMessage(err) {
    if (!err) return 'Erro inesperado.';
    return err.message || err.error_description || JSON.stringify(err);
  }

  return {
    CONFIG,
    client,
    isConfigured,
    signedUrl,
    uploadImage,
    errorMessage
  };
})();