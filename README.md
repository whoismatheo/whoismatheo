# whoismatheo — V3.2

**V3.2:** el móvil deja de ser una lista/pila de secciones. Hay un único gestor de ventanas (`desktop.js`) para todos los tamaños: ventanas `position:fixed` que se arrastran por la barra de título, se redimensionan (bordes y esquinas, agarres más grandes en pantallas táctiles), se superponen, cambian de foco con z-index y siempre quedan dentro del área visible. Tres disposiciones iniciales (escritorio, móvil vertical, móvil horizontal), guardadas por separado en `localStorage` (`wm32-d|p|l`) y recalculadas al girar o redimensionar. En móvil se oculta la fila de navegación; las ventanas cerradas o minimizadas se recuperan desde un dock inferior que solo aparece cuando hace falta. Sin `backdrop-filter` en móvil (rendimiento).

## V3.1

**V3.1:** arrastre con `requestAnimationFrame`, redimensión desde 4 bordes y 4 esquinas, sin selección de texto al arrastrar, identidad de perfil centrada (avatar y nombre de Discord, solo si hay datos), dock mínimo que solo aparece cuando hay ventanas minimizadas, banner de Discord con relleno de rayas cuando no hay imagen, tipografía de About Me, carrusel con portada central más pequeña y visor de Minecraft con cámara bloqueada al cambiar capa (`hold()` en `minecraft.js`).

## Return V3

Escritorio personal estilo macOS, **monocromático** (blanco / grises / negro; Dark por defecto, Light, System) con montañas angulares en capas. Las cuatro ventanas (About Me, Discord, Minecraft, Music) están abiertas al inicio, se superponen, se arrastran, se redimensionan y tienen semáforo: rojo = cerrar, amarillo = minimizar, verde = maximizar (doble clic en la barra también). Cerradas o minimizadas se recuperan desde la barra superior (marca de estado en cada enlace). Sin Dock. En pantallas < 1100 px es el mismo entorno: las ventanas se apilan en un espacio con scroll vertical, con los mismos controles (minimizar = solo barra de título, verde = pantalla completa) y la barra superior con cuatro accesos.

**Minecraft:** el visor tiene un marco fijo de proporción 3:4, independiente del contenido vecino. Antes se igualaba su alto al de la columna derecha y cualquier cambio de esa columna (p. ej. al cambiar capa) reescalaba el modelo; ahora cambiar la capa solo llama a `loadCape`/`resetCape`.

**No se tocó** `api/`, `vercel.json`, `.env.example`, `script.js` ni las traducciones. Cambios: `index.html`, `style.css`, `desktop.js`, `minecraft.js`, `tests/`.

Pruebas: `node tests/client.test.js`, `node tests/api.test.js` y, en navegador real con Playwright (datos y visor 3D simulados): `python3 tests/e2e/v3_check.py [carpeta_capturas]`. `v2_check.py` se sustituyó por `v3_check.py` porque comprobaba el modelo móvil anterior (lista + paneles).

---

# whoismatheo

Web estática (HTML/CSS/JS, sin build ni dependencias) + funciones serverless de Vercel en `api/`.
Los ajustes visibles están al principio de `script.js` (`CONFIG`). Los cinco idiomas (EN, ES, RU, DE, FR) se conservan; las traducciones existentes no se han tocado.

**Ya no hay Spotify Web API, ni OAuth de Spotify, ni Premium.** La canción actual sale de tu actividad de Spotify en Discord.

## Cómo funciona la detección de Discord (existente, conservada)

1. El navegador abre el WebSocket público de **Lanyard** (`wss://api.lanyard.rest/socket`) y se suscribe a tu ID (`CONFIG.discordUserId`). Lanyard refleja tu presencia de Discord: estado, estado personalizado, actividades y, cuando escuchas Spotify, el objeto `spotify` (`song`, `artist`, `album`, `album_art_url`, `track_id`, `timestamps`). Funciona también cuando usas Discord en el móvil Android.
2. `script.js` pinta ese objeto en la tarjeta (título, artista, álbum, portada, enlace y progreso). El enlace se construye con `track_id` (`https://open.spotify.com/track/<id>`), **sin llamar a Spotify**. El progreso solo aparece si Discord envía inicio y fin.
3. Requisito de Lanyard: estar en su servidor `discord.gg/lanyard` (ya lo estás, es lo que hacía funcionar la tarjeta).

## Arquitectura

| Parte | Archivos |
|---|---|
| Web | `index.html`, `style.css`, `script.js` (presencia, música, i18n, carta), `desktop.js` (temas, ventanas, paneles móviles), `minecraft.js`, `entry.js` + `entry-art.js` (pantalla TAP TO ENTER) |
| Ícono de la pestaña | `assets/favicon.png` (respaldo) + tu avatar de Discord en vivo (`script.js`, `setFavicon`) |
| Perfil público de Discord | `api/profile.js` → `GET /api/profile` |
| Historial "Recently Played" | `api/recent.js` → `GET /api/recent` |
| Registro opcional sin visitas | `api/track.js` → `GET /api/track` (protegido, 404 si no lo activas) |
| Utilidades | `api/_lib/` (`lanyard.js`, `history.js`, `storage.js`, `sync.js`, `badges.js`, `http.js`; el `_` evita que sean rutas públicas) |
| Seguridad / Vercel | `vercel.json`, `.gitignore`, `.vercelignore`, `.env.example` |
| Pruebas (no se despliegan) | `tests/api.test.js`, `tests/client.test.js`, `tests/e2e/v2_check.py` |

## Qué información de Discord se puede obtener (y cuál no)

| Dato | Estado | Fuente |
|---|---|---|
| Avatar, usuario, nombre visible | ✅ | Lanyard (y API oficial si hay bot token) |
| Estado online / ausente / no molestar / offline | ✅ tiempo real | Lanyard |
| Estado personalizado (texto + emoji Unicode) | ✅ | Lanyard |
| Actividad actual (juego, app) | ✅ | Lanyard |
| Canción de Spotify (título, artista, álbum, portada, enlace, progreso) | ✅ | Lanyard |
| Decoración del avatar | ✅ si tienes una | Lanyard / API oficial |
| Insignias públicas que Discord incluye en `public_flags` (HypeSquad, Active Developer, Early Supporter, Bug Hunter, etc.) | ✅ solo las que tengas | Lanyard / API oficial |
| **Banner real** (animado si es GIF) y color de acento | ✅ **requiere un bot token** (ver paso 2) | API oficial `GET /users/{id}` |
| **Biografía ("Sobre mí")** | ⚠️ **no la expone ni Lanyard ni la API oficial** | Comprobado: el objeto de Lanyard no trae biografía ni banner, y la API oficial de Discord tampoco da la biografía. Solo se obtiene con endpoints internos o token de usuario, que no se usan. **Opción soportada:** guardarla tú en el KV de Lanyard (ver abajo). Sin eso, el bloque no aparece. |
| Insignias de Nitro, Boost, Quests, Orbs, nombre de usuario antiguo | ❌ no disponibles | No están en `public_flags`; no se muestran ni se adivinan. |

Si el banner no está disponible (sin bot token, sin banner en tu perfil o error de Discord), la tarjeta muestra un fondo discreto con tu color de acento si se conoce. **Nunca** se usa una imagen de ejemplo.

## Qué tienes que configurar tú (pasos manuales)

### 1. Base de datos del historial (obligatorio para "Recently Played")
Vercel no permite guardar datos en archivos locales (se pierden), así que el historial vive en **Upstash Redis**.
- Coste: tiene plan gratuito. No he podido comprobar los límites y precios actuales desde aquí: revísalos en https://upstash.com/pricing antes de crear la base. El uso de esta web es muy pequeño (unos pocos comandos Redis por consulta, y el CDN de Vercel cachea `/api/recent` 8 s). Alternativa: Vercel Marketplace también ofrece otras bases Redis/KV; el código usa la API REST de Upstash.
- Pasos: Vercel → tu proyecto → **Storage** → **Upstash Redis** (Marketplace) → crear base (plan Free) → conectar al proyecto. Vercel añade `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` (o `KV_REST_API_URL` / `KV_REST_API_TOKEN`, que también se aceptan). Haz Redeploy.
- Sin esta base, `/api/recent` responde `storage_not_configured` y el carrusel muestra el mensaje de error.

### 2. Banner real (necesita un bot token tuyo)
Discord solo entrega el banner a su API oficial con la credencial de un **bot** (no tu cuenta). No se usa tu token de usuario ni tu contraseña.
1. https://discord.com/developers/applications → **New Application** → pestaña **Bot** → **Reset Token** → copia el token.
2. No hace falta darle permisos ni invitarlo a ningún servidor.
3. En Vercel añade `DISCORD_BOT_TOKEN` (Production) y haz Redeploy. El token solo existe en el servidor.
4. Sin él, todo funciona salvo el banner y el color de acento. Coste: gratis.

### 2b. Biografía ("Sobre mí") — opcional, la guardas tú
Discord no entrega tu biografía a ninguna API legítima. Lo que sí está soportado es el **KV de Lanyard**: un almacén de pares clave/valor que Lanyard devuelve junto a tu presencia.
1. Guarda una clave llamada `bio` con tu texto, con el comando de Lanyard en su servidor (`discord.gg/lanyard`, comando `/set`) o con su API REST y tu `apikey` (documentación: https://github.com/Phineas/lanyard, sección KV; compruébala porque puede cambiar).
2. La web la muestra debajo del usuario. Para saltos de línea escribe `\n` en el texto; se respetan. Admite un subconjunto seguro de formato de Discord: `**negrita**`, `*cursiva*`, `~~tachado~~` y `` `código` `` (nunca se interpreta HTML). Máximo 600 caracteres.
3. **Es una copia que mantienes tú**, no una lectura automática de tu perfil: si cambias la biografía en Discord, hay que actualizar también la clave. Sin la clave `bio`, no se muestra ningún bloque vacío.

### 3. Registrar canciones aunque nadie visite la web (opcional)
El servidor registra una canción cuando alguien llama a `/api/recent` (la web lo hace cada 15 s con la pestaña visible). **Si no abre la web nadie mientras escuchas música, esas canciones no se registran.** Para cubrir ese hueco:
- Añade la variable `TRACK_SECRET` (16+ caracteres aleatorios) y programa en un servicio externo gratuito de cron (p. ej. cron-job.org) una llamada cada 1–2 minutos a `https://whoismatheo.vercel.app/api/track` con la cabecera `Authorization: Bearer <TRACK_SECRET>`.
- No uso Vercel Cron: en el plan gratuito solo permite ejecuciones diarias, insuficiente para esto.
- Es opcional y gratis, pero consume algunas invocaciones de Vercel y comandos Redis; revisa los límites de tu plan.

## Variables de Vercel

**Nuevas** (ver `.env.example`): `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (las crea Upstash), `DISCORD_BOT_TOKEN`, y opcionales `TRACK_SECRET`, `DISCORD_USER_ID`.

**Antiguas de Spotify que puedes retirar manualmente** (Vercel → Settings → Environment Variables). Ningún código las usa ya. Yo no tengo acceso a tu producción: no he comprobado ni borrado nada allí.
- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REDIRECT_URI`
- `SPOTIFY_REFRESH_TOKEN`
- `SPOTIFY_SETUP_ENABLED`

Opcional: puedes borrar también la app del Spotify Developer Dashboard y revocar su acceso en tu cuenta de Spotify (Cuenta → Aplicaciones).

## Cómo se guarda el historial

- Una clave de Redis (`whoismatheo:recent-plays`) con un JSON de **como máximo 10** entradas, de la más reciente a la más antigua. Persiste entre recargas, cierres del navegador, reinicios y despliegues.
- Cada entrada: portada, título, artistas, álbum, enlace a Spotify y fecha/hora de detección. Solo el servidor escribe, y solo con datos que él mismo lee de Lanyard: un visitante no puede añadir ni modificar entradas (el endpoint público es solo GET).
- Reglas: la misma canción mientras sigue sonando (incluida una pausa y reanudación) no se repite; si vuelve tras otras canciones, se registra como evento nuevo; si se reinicia tras acabar la anterior reproducción, también. Si no se detecta música, las entradas se conservan. Un cerrojo breve evita duplicados por peticiones simultáneas.
- El historial **empieza desde que lo despliegues**. No existe una fuente legítima para recuperar reproducciones anteriores y no se inventa nada.
- Granularidad: se detecta lo que Lanyard/Discord reporta en el momento de la consulta; una canción que dure menos que el intervalo entre consultas y no coincida con ninguna puede no registrarse (por eso el paso 3 es útil).

## Si el banner sigue saliendo como un fondo oscuro

El fondo oscuro con puntos es el **respaldo**: significa que el servidor no recibió ningún banner de Discord. Comprueba, en este orden, abriendo `https://whoismatheo.vercel.app/api/profile`:
- `"bannerSource":"no_token"` → falta la variable `DISCORD_BOT_TOKEN` en Vercel (o añadiste la variable pero no hiciste **Redeploy**). Es la causa más probable.
- `"bannerSource":"bad_token"` → el token es incorrecto o se reinició; genera otro en el Developer Portal.
- `"bannerSource":"error"` → Discord no respondió; reintenta.
- `"bannerSource":"ok"` y `"banner":null` → tu perfil de Discord no tiene banner. Si tienes color de acento, la tarjeta lo muestra liso, como hace Discord.
- `"bannerSource":"ok"` y `"banner":{...}` → debe verse; si no, abre la URL de `banner.url` directamente.
Yo no puedo consultar tu producción, así que no he podido confirmar cuál de estos casos es el tuyo. Las respuestas de `/api/profile` se cachean 1 min.

## Banner, animación y actualización

- El banner se pide a `/api/profile` (cacheado 1 min en el CDN) y la web lo recarga cada 1 min. Si cambias el banner en Discord, aparece solo, sin tocar código.
- Se muestra tal cual, **sin degradado ni capa oscura encima**, con la proporción 5:2 de los banners de Discord (en móvil se ve completo; en pantallas anchas se limita a 200 px de alto y se recorta con `object-fit: cover`, sin deformar). Si es GIF animado se conserva la animación; con "reducir movimiento" activado en el dispositivo se usa el fotograma estático. Si la imagen no carga, se muestra el respaldo en vez de una imagen rota.
- Avatar, nombre y datos van debajo del banner, nunca encima del texto, para mantener la legibilidad.

## Pruebas

```
node tests/api.test.js      # 38 pruebas: Lanyard, API de Discord y Redis SIMULADOS (registro, deduplicación, límite de 10, orden,
                            # persistencia tras "reiniciar", errores de red, datos incompletos, seguridad, ausencia de código de Spotify API)
node tests/client.test.js   # 30 pruebas: script.js con DOM y WebSocket simulados (canción desde Discord, banner, insignias, carrusel,
                            # 5 idiomas, estados vacío/error)
```
Son pruebas **automatizadas y offline con mocks**. No demuestran que tu cuenta real funcione.

Opcional, en navegador real (Chromium con Playwright, datos simulados, sin red ni cuenta): `python3 tests/e2e/v2_check.py` comprueba escritorio (ventanas, arrastrar, cerrar/reabrir, temas Dark/Light/System), pantalla de entrada, móvil a 320/360/390 px (lista, paneles a pantalla completa, botón atrás, sin desplazamiento horizontal), idioma, movimiento reducido, y guarda capturas. Requiere `pip install playwright && playwright install chromium`.

## Probarlo desde tu teléfono Android (después de desplegar una vista previa)

1. Sube los cambios a una **rama** de GitHub (no a `main`): Vercel crea una URL de *Preview*. En Preview/Production tienen que estar las variables nuevas, y haz Redeploy tras añadirlas.
2. Abre `<url-preview>/api/profile` en Chrome del móvil: debe mostrar tu nombre y `"bannerSource":"ok"` y un `banner` con URL (si es `no_token`, falta `DISCORD_BOT_TOKEN`).
3. Abre `<url-preview>/api/recent`: debe responder `{"items":[...],"live":true}` (si responde `storage_not_configured`, falta la base de datos).
4. Abre la web de preview. Debes ver: banner arriba, avatar, nombre, insignias (solo las que tengas), estado.
5. En Spotify (Android) pon una canción con Discord abierto: en unos segundos aparece en la tarjeta y, ~15 s después, en el carrusel. Cambia de canción 2–3 veces: aparecen ordenadas, la más reciente primero. Deja la misma canción sonando: no se duplica.
6. Desliza el carrusel con el dedo, usa las flechas, cambia de idioma (EN/ES/RU/DE/FR) y comprueba que no hay desplazamiento horizontal de la página ni títulos desbordados.
7. Recarga y cierra/abre el navegador: el historial sigue ahí.

## Limitaciones

- La presencia depende de Lanyard (servicio público de terceros) y de que Discord la reporte. Si Discord no informa de la actividad (p. ej. Spotify no vinculado a Discord o actividad desactivada), no hay canción.
- En pausa, Discord suele quitar la actividad de Spotify tras un tiempo: se muestra como "nada sonando".
- Sesiones privadas de Spotify no se ocultan en Discord si la actividad está visible; si la ocultas en Discord, no se detecta.

## Despliegue en Vercel
Raíz del repo: `index.html`, `style.css`, `script.js`, `desktop.js`, `minecraft.js`, `entry.js`, `entry-art.js`, `api/`, `assets/`, `vercel.json`. Framework "Other", sin build command. `api/` usa el runtime Node por defecto (sin `package.json` ni dependencias). Cada push a la rama de producción redespliega: **no hagas merge hasta haber probado la vista previa**.

## Dedicatoria, avatar y carrusel (v11)

- **Dedicatoria** (corazón del pie de página): texto a la izquierda y video en bucle (sin sonido, como un GIF) a la derecha, en dos áreas iguales y centrada; en móvil, una columna con el texto primero y el video debajo. Sin título. El texto está traducido a los 5 idiomas (clave `dedication` en `T`, `script.js`) y cambia al cambiar de idioma; si escribes algo en `CONFIG.dedicationMessage`, ese texto reemplaza a todos los idiomas. **El video debe estar en `assets/dedication.mp4`** (`object-fit: contain`; si el archivo no existe, el área se oculta y el texto queda centrado).
- **Avatar de Discord**: se sube la altura del avatar + la mitad de su tamaño respecto al borde del banner, así el borde inferior del banner cruza siempre el centro del avatar (50 % / 50 %) en escritorio y móvil.
- **Carrusel "escuchado recientemente"**: sección propia sin caja, estilo **coverflow**: la canción activa va grande al centro y las vecinas se solapan a los lados (5 visibles en escritorio, 3 en móvil). Gira sin fin (tras la 10.ª vuelve la 1.ª) con flechas, puntos, deslizando con el dedo/ratón o tocando una portada lateral. Cada tarjeta mantiene portada, canción, artistas y `duración · álbum`; no se muestra la hora.
- **Historial**: cada canción nueva guarda además `durationMs` (fin − inicio de los timestamps de Discord). Las canciones guardadas antes de esta versión no la tienen y se muestran sin duración; no hace falta migrar nada.

## Si Spotify deja de aparecer
La web y el servidor leen el estado de Spotify de **Lanyard** (que lo copia de Discord). Abre `https://api.lanyard.rest/v1/users/TU_ID` en el navegador mientras escuchas una canción y mira:
- `"success": false` / error 404 → Lanyard no te ve: vuelve a entrar a discord.gg/lanyard.
- `"listening_to_spotify": false` y tu Discord tampoco lo muestra → el problema está en Discord: Ajustes → Conexiones → Spotify → activar "Mostrar Spotify como tu estado" (si pide reconectar, reconéctalo) y en Privacidad de actividad dejar activado "Compartir tu actividad". No estar en modo invisible.
- `"listening_to_spotify": true` y la web no lo muestra → ahí sí es un fallo del sitio.
La web también lee la actividad "Spotify" cruda de Discord (`activities`) si Lanyard no trae su objeto `spotify`. El carrusel solo se actualiza cuando alguien abre la web (o `/api/track`) mientras suena la canción.

## Segunda fuente opcional: Last.fm (sin Premium, sin API de Spotify)
Si Discord no manda tu actividad de Spotify, el servidor puede preguntar a Last.fm qué estás escuchando. Solo se usa cuando Discord no reporta Spotify; si no configuras nada, todo funciona como antes.
1. Crea una cuenta gratis en last.fm y conecta Spotify (Ajustes → Aplicaciones → Spotify). Si va con retraso, instala en el móvil un scrobbler (por ejemplo Pano Scrobbler) para que Last.fm sepa la canción al instante.
2. Crea una clave de API gratis en https://www.last.fm/api/account/create (solo lectura; el nombre y la descripción da igual).
3. En Vercel → Settings → Environment Variables añade `LASTFM_API_KEY` (la clave) y `LASTFM_USER` (tu usuario de Last.fm), y vuelve a desplegar.
Notas: Last.fm no da el id de Spotify, así que el enlace de la canción abre una búsqueda en Spotify; no da la hora de inicio, así que la tarjeta no muestra barra de progreso; la duración se pide a Last.fm solo para canciones nuevas (si no la conoce, no se muestra).
- Línea de actividad de la tarjeta de Discord: ya no dice "sin actividad actual" mientras suena una canción (de Discord o de Last.fm). Si la música es lo único que haces, la línea muestra solo un logo pequeño y monocromático de Spotify con las barras de ritmo (las palabras "escuchando spotify" salen una sola vez, en el bloque de Spotify). Si hay otra actividad real (un juego, un programa), esa tiene prioridad.
