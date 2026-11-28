# AGENTS.md — Runbook de Reinstalación y Mantenimiento para Agentes de IA

Este documento está escrito específicamente para que un **agente de IA** (con acceso a terminal local en Ubuntu/Linux y opcionalmente `adb` para un teléfono Android conectado por USB) pueda **reinstalar, verificar y mantener toda la solución de "Feed Finito"** (más los ajustes recomendados de Android) después de formatear la PC o el celular.

---

## 1. Objetivo de la solución

- **No bloquear redes sociales completas**, sino **eliminar únicamente el scroll infinito**:
  - Cuenta publicaciones/videos realmente visibles en pantalla (`>= 600 ms`, `intersectionRatio >= 0.30 || intersectionRect.height >= 180px`).
  - Al llegar al límite `N` de cada red, mantiene visibles las `N` publicaciones ya cargadas, oculta cualquier elemento nuevo y los centinelas de carga infinita (en Reels/Shorts/TikTok pausa el video), y muestra una tarjeta con cuenta regresiva (`cooldownMinutes`, por defecto `30`).
  - Mantiene intactos DMs/mensajes, búsquedas, perfiles, comentarios y la reproducción del video actual en YouTube `/watch?v=...` (donde solo limita los videos sugeridos).
- **Dos artefactos equivalentes:**
  1. `chrome-extension/` — Extensión nativa **Manifest V3** para Google Chrome en PC.
     - **Por qué MV3 nativa y no Violentmonkey en Chrome:** Chrome retiró soporte para Manifest V2 (Violentmonkey es MV2); la extensión nativa MV3 evita dependencias de terceros, no falla por políticas MV2 y añade popup nativo en la barra de herramientas.
  2. `userscript/feed-finito.user.js` — Userscript para **Violentmonkey** en **Firefox Android**.
     - **Por qué userscript en Firefox Android:** Firefox Android estable bloquea archivos `.xpi` locales sin firmar, pero soporta **Violentmonkey** directo desde la tienda oficial de Mozilla (AMO).

---

## 2. Reglas críticas de arquitectura (NO romper al editar)

1. **CERO `innerHTML` en scripts inyectados (`chrome-extension/content.js` y `userscript/feed-finito.user.js`):**
   - YouTube (`www.youtube.com` y `m.youtube.com`) exige **Trusted Types CSP** (`require-trusted-types-for 'script'`).
   - Cualquier asignación a `innerHTML` falla silenciosamente o lanza `TypeError: This document requires 'TrustedHTML' assignment`, impidiendo que abra el modal de configuración o la tarjeta de fin de feed.
   - Construir siempre el DOM con el helper puro `h(tag, attrs, ...children)` usando `document.createElement` y `document.createTextNode`.
2. **Detección estructural en Facebook (`queryFacebookPosts`):**
   - Facebook moderno (Comet escritorio y móvil) suele omitir `role="feed"` y `role="article"` en publicaciones.
   - Mantener los 3 niveles de detección: (a) `div[aria-posinset]` / `FeedUnit` / `data-tracking-duration-id` / `article[data-ft]`, (b) hijos directos de `div[role="feed"]` con contenido de post, (c) subida estructural desde botones de reacción/comentario (`[data-ad-rendering-role="like_button"]`, `[aria-label="Me gusta"|"Like"|"Comentar"|"Comment"]`) ignorando diálogos y comentarios.
3. **Publicaciones altas en `IntersectionObserver`:**
   - Usar `threshold: [0.05, 0.2, 0.35]` y contar cuando `entry.intersectionRatio >= 0.30 || entry.intersectionRect.height >= 180` (posts altos de Facebook/Reddit nunca alcanzan 35% en pantallas pequeñas).
4. **Reels / Shorts sin doble conteo:**
   - Para `youtube_shorts`, `instagram_reels` y `facebook_reels`, usar `mode: 'reel', reelTrackBy: 'url'` (contar solo cuando cambia `location.pathname` con al menos 2 segmentos, ej. `/shorts/<id>`), sin observar los nodos DOM simultáneamente.
   - Para `tiktok_feed`, usar `mode: 'reel', reelTrackBy: 'dom'`.
5. **YouTube sugeridos (`youtube_related`):**
   - En `/watch`, observar **solo** elementos dentro de `#related` (incluyendo `yt-lockup-view-model` y `ytd-compact-video-renderer`) y `ytm-item-section-renderer[section-identifier="related-items"]` / `ytm-single-column-watch-next-results-renderer`. Nunca ocultar el reproductor, título ni comentarios.
6. **Mantener sincronizados los 3 archivos al agregar redes o cambiar defaults:**
   - `chrome-extension/content.js` (`DEFAULT_CONFIG.sites` y `SITE_DEFS`)
   - `chrome-extension/popup.js` (`DEFAULT_CONFIG.sites`)
   - `userscript/feed-finito.user.js` (`DEFAULT_CONFIG.sites` y `SITE_DEFS`)
   - Incrementar `version` en `chrome-extension/manifest.json` y `@version` en `userscript/feed-finito.user.js`.
   - Validar siempre antes de desplegar:
     ```bash
     node --check chrome-extension/content.js
     node --check chrome-extension/popup.js
     node --check userscript/feed-finito.user.js
     python3 -m json.tool chrome-extension/manifest.json >/dev/null
     ! grep -n "innerHTML" chrome-extension/content.js userscript/feed-finito.user.js
     ```

---

## 3. Procedimiento de instalación en PC (Ubuntu / Linux + Google Chrome)

> **Importante:** Nunca manipules directamente `Secure Preferences` de Chrome ni intentes eludir las comprobaciones de integridad del navegador. Carga la extensión siempre por la interfaz oficial `chrome://extensions`.

### Pasos para el agente
1. Clonar el repo en una ubicación permanente que el usuario no borre (Chrome carga la extensión descomprimida desde esa ruta en cada arranque):
   ```bash
   git clone https://github.com/isaacbegue/feed-finito.git ~/feed-finito
   ```
   *(O copiar `~/feed-finito/chrome-extension` a `~/feed-finito-chrome` si se prefiere mantener esa ruta.)*
2. Verificar qué perfiles de Chrome existen en `~/.config/google-chrome/Local State` (`profile.info_cache`) para identificar los perfiles personales del usuario (usualmente `Default` y perfiles con `Unhook` instalado).
3. Abrir Chrome en el perfil objetivo en `chrome://extensions`:
   - Activar **Modo desarrollador** (`Developer mode`) arriba a la derecha si está desactivado.
   - Hacer clic en **Cargar descomprimida** (`Load unpacked`).
   - Seleccionar la ruta absoluta de `chrome-extension/` (por ejemplo `/home/<usuario>/feed-finito/chrome-extension`).
   - *Tip X11/GTK:* si automatizas el selector de carpetas con `xdotool`, usa `Ctrl+L` → `Ctrl+A` → pegar la ruta desde el portapapeles (`xclip -selection clipboard` + `Ctrl+V`) → `Return`, para evitar que el autocompletado de GTK duplique caracteres al final del nombre.
4. **Verificación obligatoria:**
   - Confirmar en `chrome://extensions` que aparece **Feed Finito — Límite de Scroll Infinito** sin errores y con el interruptor encendido.
   - Confirmar que el ícono aparece fijado en la barra y que al abrir el popup se renderiza la lista de redes y el botón **Guardar**.

---

## 4. Procedimiento de instalación en Android (Firefox Android + Violentmonkey vía ADB)

### Prerrequisitos
- Celular conectado por USB con **Depuración USB** habilitada y pantalla desbloqueada.
- Verificar con `adb devices` que el dispositivo aparezca como `device` (si dice `unauthorized`, pedir al usuario que acepte el diálogo en pantalla).
- Tener instalado **Firefox** (`org.mozilla.firefox`).

### Pasos para el agente
1. **Instalar Violentmonkey desde Mozilla Add-ons (si aún no está instalado):**
   ```bash
   adb shell am start -a android.intent.action.VIEW \
     -d "https://addons.mozilla.org/android/addon/violentmonkey/" \
     org.mozilla.firefox
   ```
   - Inspeccionar la UI con `adb shell uiautomator dump /sdcard/ui.xml`.
   - Si el botón dice **Agregar a Firefox / Add to Firefox**, tocarlo → tocar **Agregar / Add** en el diálogo de permisos → tocar **Entendido / OK** si aparece.
   - Si el botón ya dice **Eliminar / Remove**, Violentmonkey ya está instalado.
2. **Instalar/actualizar `userscript/feed-finito.user.js` automáticamente:**
   Ejecutar el script incluido en este repositorio:
   ```bash
   python3 scripts/install-android-adb.py
   ```
   **Qué hace este script:**
   - Valida sintaxis con `node --check` (si `node` está disponible).
   - Copia un respaldo a `/sdcard/Download/feed-finito.user.js`.
   - Levanta un servidor HTTP efímero en `127.0.0.1:18768` + `adb reverse tcp:18768 tcp:18768`.
   - Abre `http://127.0.0.1:18768/feed-finito.user.js` en Firefox Android para que **Violentmonkey intercepte automáticamente la URL** y abra su pantalla nativa de confirmación.
   - Toca el botón **Instalar / Reinstalar**, cierra la pestaña y apaga el servidor + `adb reverse`.
3. **Verificación obligatoria en vivo:**
   - Abrir `https://m.youtube.com/` en Firefox Android (si aparece el aviso *"¿Abrir este enlace en la aplicación YouTube?"*, tocar **Quédate en Firefox**).
   - Confirmar que aparece la pastilla `#ff-badge` (`📜 X/12` o `⏸ MM:SS`).
   - Tocar la pastilla y confirmar mediante `uiautomator dump` o `screencap` que se abre el modal **`⚙️ Feed Finito`** con todos los controles visibles.

---

## 5. Runbook extra de ajustes recomendados en Android (tras formatear el celular)

Incluye otros dos problemas diagnosticados y resueltos para este mismo entorno (OnePlus / OxygenOS + Firefox Android + Gmail):

### A) Tirones de audio Bluetooth en Firefox Android (solo con audífonos, no con bocinas)
- **Causa:** Los audífonos con códecs HD opcionales (LHDC / LDAC / AAC) junto con *A2DP Hardware Offload* se desincronizan al pausar, adelantar o cambiar videos en GeckoView (Firefox Android), mientras que las bocinas Bluetooth básicas usan **SBC** sin problema.
- **Diagnóstico por ADB (con audífonos conectados):**
  ```bash
  adb shell dumpsys bluetooth_manager | grep -A 10 "A2dpStateMachine"
  ```
  Revisar `getOptionalCodecsEnabled` y `mCodecConfig` (`LHDC`/`LDAC`/`AAC` vs `SBC`).
- **Solución persistente por audífono:**
  1. Conectar los audífonos Bluetooth.
  2. Ir a **Ajustes → Bluetooth → (i) junto al audífono → tocar "Audio de medios" → seleccionar "Estándar (SBC)"**.
  3. Verificar que `getOptionalCodecsEnabled: 0` y `mCodecConfig: SBC` (el ajuste persiste al reconectar).
  4. Confirmar que **Holo Audio**, **Audio espacial** y **Doble conexión** (si no se usa) estén desactivados, y que Firefox esté excluido de optimización de batería (`adb shell dumpsys deviceidle whitelist | grep firefox`).

### B) Notificaciones de Gmail personal no llegan (pero las del perfil de trabajo sí)
- **Diagnóstico por ADB (compara perfil personal `u0` vs perfil de trabajo `u10`):**
  ```bash
  adb shell dumpsys activity provider com.google.android.gm/.sapi.SapiUiProvider | grep -E "PROVIDER |notification-settings:"
  ```
  Si el perfil personal muestra `notification_level=high-priority` y `(CLASSIC_INBOX_ALL_MAIL=disabled)`, el push FCM sí llega pero Gmail decide no emitir notificaciones.
- **Solución:**
  1. Abrir **Gmail** → **☰ → Configuración → cuenta personal**.
  2. Cambiar **Notificaciones** de *Solo prioridad alta* a **Todas**.
  3. Entrar a **Notificaciones de Recibidos** (o *Administrar etiquetas → Recibidos*) y activar **Notificaciones de etiquetas** y **Notificar por cada mensaje**.
  4. Re-verificar por ADB que muestre `(notification_level=all)(CLASSIC_INBOX_ALL_MAIL=enabled)`.
