/* Entorno de desarrollo local: apunta a staging para no ensuciar producción. */
window.__ENV__ = {
  name: 'development',
  supabase: {
    url: 'https://hkeaninenwvaqiyjmzfo.supabase.co',
    key: 'sb_publishable_ffDa3s_c4KzVc3VHQHGBog_Tg9YYJAe'
  },
  noindex: true,
  debug: true
};
