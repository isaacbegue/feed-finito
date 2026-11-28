# Feed Finito — Límite de Scroll Infinito

Elimina el **scroll infinito** en redes sociales sin bloquear el sitio completo: te permite ver hasta **N publicaciones o videos** en un feed y luego pausa la carga de contenido nuevo durante **X minutos** (por defecto 30 min), dejando completamente utilizables los mensajes/DMs, búsquedas, perfiles, comentarios y videos individuales.

Funciona en:
- **PC (Google Chrome / Chromium):** extensión nativa **Manifest V3** (`chrome-extension/`).
- **Android (Firefox Android):** userscript para **Violentmonkey** (`userscript/feed-finito.user.js`).

> **¿Vas a reinstalar todo con un agente de IA después de formatear tu PC o celular?**  
> Apunta al agente directamente a **[`AGENTS.md`](./AGENTS.md)** — contiene el runbook técnico paso a paso, automatizable y con todas las validaciones.

---

## Redes soportadas (configurables de forma independiente)

| Red / Sección | Límite por defecto | Qué vigila | Qué NO bloquea |
|---|---:|---|---|
| **YouTube (Inicio / Suscripciones)** | 12 | `/`, `/feed/subscriptions`, `/feed/explore`, `/feed/trending` | Reproductor, búsquedas, canales |
| **YouTube (Videos sugeridos)** | 10 | Barra lateral / lista de sugeridos en `/watch?v=...` | El video actual, descripción, comentarios |
| **YouTube Shorts** | 8 | `/shorts/*` (pausa video y bloquea siguientes) | Resto de YouTube |
| **Instagram (Inicio / Explorar)** | 15 | `/`, `/explore*` | Mensajes (`/direct/`), perfiles |
| **Instagram Reels** | 8 | `/reels*`, `/reel/*` | Mensajes, perfiles |
| **Facebook (Inicio / Watch)** | 15 | `/`, `/home.php`, `/watch*`, `/feeds*` | Messenger, Marketplace, perfiles |
| **Facebook Reels** | 8 | `/reel/*`, `/reels*` | Messenger, perfiles |
| **X / Twitter** | 20 | `/`, `/home`, `/explore*` | DMs, búsquedas, hilos individuales |
| **Reddit** | 15 | `/`, `/r/*` | Hilos (`/comments/*`), mensajes, búsquedas |
| **TikTok** | 10 | `/`, `/foryou*`, `/following*`, `/explore*` | Mensajes, búsquedas |
| **Threads** | 15 | `/`, `/following*` | Perfiles, búsquedas |

---

## Cómo usar y editar configuración

- **Pastilla flotante:** en cualquier feed vigilado verás una pastilla discreta abajo a la derecha (`📜 4/15` durante la sesión, o `⏸ 24:10` durante la espera).
- **Abrir configuración:**
  - **Chrome (PC):** haz clic en el ícono de **Feed Finito** en la barra de herramientas, o en la pastilla flotante.
  - **Firefox (Android):** toca la pastilla flotante `📜 X/Y` (o menú **⋮ → Extensiones → Violentmonkey → ⚙️ Configurar Feed Finito**).
- Desde el panel puedes:
  - Editar los **minutos de espera**.
  - Activar/desactivar cada red y ajustar su **límite exacto de publicaciones/videos**.
  - Activar **enfriamiento compartido entre redes** o mostrar/ocultar la pastilla flotante.
  - **Exportar / Importar** tu configuración en JSON para sincronizar PC y celular.

---

## Instalación manual rápida

### Chrome (PC)
1. Abre `chrome://extensions/`.
2. Activa **Modo desarrollador** (arriba a la derecha).
3. Haz clic en **Cargar descomprimida** y selecciona la carpeta `chrome-extension/` de este repositorio.
4. Fija el ícono de **Feed Finito** en la barra de herramientas.

### Firefox (Android)
1. En Firefox Android instala la extensión **Violentmonkey** desde [Mozilla Add-ons](https://addons.mozilla.org/android/addon/violentmonkey/).
2. Con tu celular conectado por USB con depuración activa, ejecuta:
   ```bash
   python3 scripts/install-android-adb.py
   ```
   *(O bien abre/importa `userscript/feed-finito.user.js` desde el panel de Violentmonkey).*

---

## Estructura del repositorio

```text
feed-finito/
├── README.md                       # Guía general de uso
├── AGENTS.md                       # Runbook completo para agentes de IA (reinstalación y ajustes)
├── chrome-extension/               # Extensión nativa Manifest V3 para Chrome / Chromium
│   ├── manifest.json
│   ├── content.js
│   ├── popup.html
│   ├── popup.js
│   ├── icon48.png
│   └── icon128.png
├── userscript/                     # Userscript para Firefox Android (Violentmonkey)
│   └── feed-finito.user.js
└── scripts/
    └── install-android-adb.py      # Instalador automatizado vía ADB para Firefox Android
```
