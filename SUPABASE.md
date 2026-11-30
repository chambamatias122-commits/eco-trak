# Conectar EcoTrack a Supabase

1. Crea un proyecto en https://supabase.com (plan gratuito).
2. Ve a **SQL Editor → New query**, pega el contenido de `supabase-schema.sql` y pulsa **Run**.
3. Ve a **Project Settings → API** y copia:
   - **Project URL**
   - **anon / publishable key** (nunca la `service_role`)
4. Pégalos en `config.js`.
5. Abre `index.html` (o publícalo en GitHub Pages / Netlify / Vercel). Listo.

Si ya tenías registros guardados en el navegador, la app te preguntará una vez si quieres subirlos.
Si `config.js` conserva los valores de ejemplo, la app usa localStorage como antes.

## Seguridad
La app no tiene login, así que las políticas RLS permiten a cualquiera con la web leer,
insertar y borrar registros. Es suficiente para un prototipo académico; para producción
añade Supabase Auth y restringe las políticas a `authenticated` (ver comentarios en el SQL).
