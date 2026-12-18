# Pre$u 2.2 — experiencia de uso y herramientas gratuitas

## Integración
- **Motion 15.0.3** (MIT): paquete fijado; se compila localmente con esbuild a un IIFE mini de ~9 KB en `assets/vendor/motion-mini.js`, con licencias de sus componentes. El service worker almacena ese archivo junto con la app. Sin CDN. Entradas, respuesta a presets y confirmación de guardado; respeta movimiento reducido. La app funciona aunque la animación no esté disponible.
- **Raven MCP 3.1.0** (Apache-2.0): servidor local, lanzado por `npm run design:raven`. Se consultaron principios móviles, patrón de hoja modal, checklist de formularios y auditoría estática HTML. Se aplicaron los controles táctiles, feedback, cierre explícito y foco; la auditoría marcó tamaños pequeños y dispersión de colores/espaciados históricos. No equivale a aprobación de accesibilidad global. No se conectó un servidor externo ni se le pasaron cuentas o gastos de usuarios. No se redistribuye código Raven: npm lo descarga como herramienta de desarrollo, con su LICENSE/NOTICE.
- **Impeccable 4.13.16** (Apache-2.0): dependencia de desarrollo fijada. Se definió `DESIGN.md` con reglas de jerarquía, color, movimiento y privacidad; revisión manual basada en su documentación pública. No se habilitaron hooks, inicio de sesión ni instalación de skill que contacta con un servicio externo no verificado. La ejecución completa de su detector/hook queda pendiente de comprobar su comportamiento de red; no se ejecuta en CI ni en el navegador de un usuario.
- **Animshelf** (MIT): biblioteca web de ejemplos, sin instalación. Referencia de composición independiente en HTML/CSS/JS para confirmación animada; la marca de éxito y las microinteracciones son implementación propia, no copia de un espécimen.
- **Playwright 1.66.1** (Apache-2.0): pruebas reproducibles con datos inventados; configuración 390×844, Chromium y WebKit. Un workflow de PR con runner estándar público puede verificar ambos motores, sin servicios adicionales de pago.

## Nuevas experiencias
- Simular una compra normal de hoy: resta hipotética del disponible real, muestra euros restantes/faltantes y media diaria durante los días que quedan. Presets de 10, 25 y 50 euros y entrada libre. No registra ni modifica ningún gasto, previsión, cuenta o estado persistido. No es una simulación de financiación, hucha ni gasto repartido.
- Confirmación visual breve al guardar gasto o ingreso normal; Deshacer durante 8 segundos. Solo se quita el movimiento si el estado actual y el persistido siguen idénticos al momento de guardarlo. No se restaura todo el presupuesto ni se borra un movimiento editado. Las operaciones con efectos especiales (descuadre, reparto, objetivo, hucha) conservan la confirmación existente.
- No se cambia el motor de cálculo ni el esquema/clave de localStorage. La transición de caché es independiente de los datos.

## Pruebas
Instalar dependencias de desarrollo sin scripts de instalación: `npm ci --ignore-scripts --no-audit --no-fund`. Regenerar bundle: `npm run motion:vendor`. Pruebas lógicas: `npm test`. Navegador: `npx playwright install chromium webkit`, `npm run test:e2e`.

Se han pasado 37 comprobaciones Node, y cuatro pruebas Playwright con Chromium de dispositivo emulado: simulación sin persistencia, guardado/deshacer y recarga, oscuro/reducir movimiento/ancho de 375px y paisaje, y apertura offline. Se inspeccionaron capturas con datos ficticios en temas claro y oscuro. La descarga local habitual de WebKit estaba bloqueada; queda la verificación CI o en Safari y, especialmente, en la PWA de iPhone física, incluido teclado y gestos reales. No se afirma que todas las funciones históricas hayan sido verificadas con navegador.

## Fuentes
- https://impeccable.style/ y https://github.com/pbakaus/impeccable
- https://motion.dev/docs/animate
- https://github.com/rhinocap/raven-mcp
- https://animshelf.dev/
- https://playwright.dev/docs/ci

Solo herramientas de código abierto o recursos gratuitos; el proyecto no solicita cuentas, suscripciones, tarjetas o claves API. El único código de terceros servido al usuario es el bundle local MIT de Motion.
