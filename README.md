# PetOne Store — E-Commerce Mini-Shopify + Mercado Pago Chile

Tienda online PWA para venta de productos de mascotas en **pesos chilenos (CLP)** con panel de administración estilo mini-Shopify, variantes (peso, talle, sabor, color), control de stock en tiempo real y cobros mediante **Mercado Pago Chile (OAuth 2.0 + PKCE + Checkout Pro + Webhooks)**.

- **URL de producción:** `https://pet-one-one.vercel.app/`
- **Panel Admin:** `https://pet-one-one.vercel.app/admin`

---

## 1. Desarrollo local (funciona de inmediato en Modo Demo)

```bash
npm install
npm run dev
```

Si aún no configuras Supabase en `.env.local`, la app inicia en **Modo Demo Local** con catálogo de prueba en CLP, panel admin accesible con 1 clic y un simulador de Checkout Pro de Mercado Pago Chile.

---

## 2. Configurar Supabase (Base de Datos + Auth + Storage)

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre el **SQL Editor** y ejecuta completo el archivo `supabase/schema.sql`.
3. En **Authentication → Users**, crea tu usuario administrador (email y contraseña).
4. Copia el `User UID` creado y ejecuta en SQL Editor:
   ```sql
   insert into public.admin_users (user_id, email, role)
   values ('TU-USER-UID', 'tu-correo@ejemplo.cl', 'owner')
   on conflict (user_id) do nothing;
   ```

---

## 3. Configurar Mercado Pago Chile (Developers Portal)

1. Ingresa a [Mercado Pago Developers Chile](https://www.mercadopago.cl/developers/panel/app) y crea una aplicación (Checkout Pro / Pagos online).
2. En **Redirect URI (OAuth)** agrega:
   ```text
   https://pet-one-one.vercel.app/api/mp/oauth-callback
   ```
3. En **Webhooks → Configurar notificaciones**, registra:
   - URL: `https://pet-one-one.vercel.app/api/mp/webhook`
   - Eventos: **Pagos (`payment`)**
   - Copia la **clave secreta** (`MP_WEBHOOK_SECRET`).
4. Copia también tu **Client ID** (`MP_CLIENT_ID`) y **Client Secret** (`MP_CLIENT_SECRET`).

---

## 4. Variables de entorno en Vercel (`pet-one-one`)

En Vercel → Settings → Environment Variables, configura las variables listadas en `.env.example`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_URL=https://pet-one-one.vercel.app`
- `MP_CLIENT_ID`
- `MP_CLIENT_SECRET`
- `MP_WEBHOOK_SECRET`

Luego despliega (`git push`) e ingresa a `https://pet-one-one.vercel.app/admin/pagos` para hacer clic en **"Conectar cuenta de Mercado Pago Chile"**.

---

## 5. Scripts disponibles

- `npm run dev` — Servidor de desarrollo Vite
- `npm run build` — Build de producción
- `npx vitest run` — Tests unitarios
