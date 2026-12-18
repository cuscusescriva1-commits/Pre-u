# Pre$u — Plan de rendimiento PWA y resultados (18/12/2026)

## Objetivo y límites
Respuesta instantánea al toque, arranque sin depender de cobertura tras instalar, estabilidad de animaciones, bajo uso de CPU y datos locales íntegros. Mantener el presupuesto exacto (céntimos, cuotas, ciclos de cobro), no añadir servidor, SDK analítico, cuenta ni servicio de pago. La rama candidata 2.3 incorpora las mejoras, no se publica sobre producción sin revisión.

## Investigación y decisión técnica

| Área | Recomendación verificada | Decisión en Pre$u |
| --- | --- | --- |
| Arranque y actualizaciones | [web.dev: estrategias de caché](https://web.dev/learn/pwa/serving), [actualizaciones](https://web.dev/learn/pwa/update), [precache](https://web.dev/learn/pwa/caching) | App shell *cache-first* para las dos rutas válidas, sin duplicar la raíz y el HTML. Actualización mediante nueva versión del SW; instalación con caché HTTP renovada. Aviso de nueva versión sin recarga forzada. |
| Carga inicial | [LCP](https://web.dev/articles/optimize-lcp/) | Mantener fuente de sistema, imagen de guía diferida y con dimensiones, JS vendorizado local. No dividir/minificar a ciegas: medir primero y añadir construcción determinista si LCP muestra retraso. El HTML bruto supera 500 KB pero su gzip local ronda 146 KB; no se ha medido la compresión HTTP real de Pages. |
| Interacción | [INP](https://web.dev/articles/optimize-inp), [tareas largas](https://web.dev/articles/optimize-long-tasks) | Evitar recalcular periodos y recorrer todos los movimientos en cada periodo. Buscar por intervalos agrupados temporalmente sin cambiar su orden; usar búsqueda normalizada por pantalla; obtener tres recientes sin ordenar todo. |
| DOM y layout | [DOM grande](https://web.dev/articles/dom-size-and-interactivity), [layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing) | Construir filas del historial bajo demanda; conservar navegación del cambio anterior; evitar lecturas de geometría en cada paso del arrastre y actualización redundante de hidden. Si las métricas de volúmenes anómalos lo requieren, paginar el periodo manteniendo búsqueda global. |
| Animaciones | [animaciones de alto rendimiento](https://web.dev/articles/animations-guide), [MDN](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Animation_performance_and_frame_rate) | Mantener el feedback de 2.3 con transformaciones y opacidad, sin animar filtros o sombras globalmente en todos los botones. Respetar movimiento reducido y no promover todos los elementos con will-change. Objetivo 60 fps, pendiente iPhone físico. |
| Persistencia de datos | [WebKit storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/), [MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API), [cuotas/evicción](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) | No cambiar la clave, esquema ni origen localStorage. Nuevo control opcional Ajustes → Copia: solicitar persistencia si el navegador lo soporta; no garantiza permanencia ni sustituye copia externa. No solicitar al abrir. |
| Seguridad y privacidad | [OWASP HTML5](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html), [CSP MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/CSP) | Sin telemetría ni dependencias runtime nuevas. Revisar XSS y restauración de copias; localStorage no equivale a cifrado y una misma origin comparte storage con otras páginas. Plan futuro: CSP con hashes regenerados y pruebas de Apple Pay, importación/exportación, offline; separar origen solo con migración segura. |
| iOS instalado | [WebKit web apps](https://webkit.org/blog/17333/), [Web Inspector](https://webkit.org/web-inspector/enabling-web-inspector/) | Mantener manifest, iconos, safe areas, tema y modo standalone; probar Safari y modo instalado en iPhone 12, incluso al volver de segundo plano. |
| Medición | [Core Web Vitals](https://web.dev/articles/vitals), [Playwright emulation](https://playwright.dev/docs/emulation) | Objetivos de campo p75: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. No confundir con laboratorio. Nueva auditoría local CPU 4× en viewport iPhone con datos ficticios; no recopila telemetría. |

## Mejoras implementadas
1. Índice efímero por intervalo (búsqueda binaria de límites, conserva orden y filtros originales y cae al método anterior para formatos no textuales). No hay cachés financieras persistentes ni modificación de matemática.
2. Calendario usa el historial ya calculado y construye las filas anteriores solo al pedirlas. Índice de movimientos por día y reutilización del saldo de la vista en objetivos. No cambia avisos ni resultados.
3. Búsqueda: términos una vez por consulta, representación normalizada por movimiento en la vista, evita normalización si búsqueda vacía. Últimos movimientos: top 3 de coste lineal y ties estables.
4. Menos trabajo de pintado de botones; evitar layout forzado en nuevas animaciones y geometría repetida durante arrastre.
5. Arranque desde Cache Storage en visitas controladas, incluso si internet está lento o no está. Una única copia HTML; assets esperados, cacheado validado, sin interceptar otras páginas del repositorio. Aviso si se activa nueva versión. El primer arranque requiere conexión; tras una actualización, cerrar y reabrir cuando se termine de usar. Nunca borrar localStorage.
6. Control opcional de persistencia del navegador en Copia de seguridad (no hace backup, no pide permiso al abrir).

## Benchmark reproducible: JS puro, no iPhone real
Mediana de cinco ejecuciones en Node; perfiles artificiales, comparación de los mismos resultados serializados por SHA-256. Los 12 resultados de cálculo y HTML de calendario fueron idénticos. Las muestras cortas tienen ruido; no se extrapola a todos los dispositivos.

| Perfil | Cálculo antes / después | Calendario inicial antes / después | Calendario con 8 periodos anteriores antes / después |
| --- | ---: | ---: | ---: |
| 40 movimientos, 0,15 años, semanal | 1,16 / 1,20 ms | 11,41 / 11,18 ms | 8,44 / 4,21 ms |
| 1.500 mov., 2 años, semanal, cobro 27 | 18,02 / 10,35 ms | 110,37 / 33,53 ms | 78,89 / 24,41 ms |
| 6.000 mov., 5 años, semanal, cobro 31 | 75,47 / 26,64 ms | 653,08 / 62,99 ms | 659,22 / 52,58 ms |
| 6.000 mov., 5 años, mensual, cobro 31 | 18,96 / 3,56 ms | 296,84 / 48,34 ms | 288,63 / 19,11 ms |

Calendario semanal largo: alrededor de 10,4× más rápido en esta prueba. No son mediciones de tiempo de navegación, fotogramas, INP real ni velocidad de red.
Para repetir: `npm run benchmark:perf`, o `node scripts/benchmark-performance.cjs /ruta/index-anterior.html`; los resultados llevan SHA de salida. La base anterior era el commit b16d8dfa7ac260f48f32e73aa68bcee7021c844b de la rama 2.3.

## Control continuo
- `npm test`: 41 comprobaciones lógicas y suite de SW determinista. Pruebas de límites semanales/mensuales, fechas raras, orden de recientes, búsqueda, historial, instalación/caché/offline/aislamiento.
- `npm run test:e2e`: Chromium y WebKit, incluida carga de historial, datos offline y control de persistencia. Pruebas de SW offline Chromium; la instalación física Safari es pendiente.
- `npm run audit:ux` / `npm run audit:raven`: 35 estados y análisis local de 8 pantallas.
- `npm run audit:perf`: arranque frío, arranque con SW sin conexión, tiempos de interacción, elementos DOM, LCP de laboratorio, turnos largos y desplazamiento visual en Chromium con CPU ralentizada. Resultados sintéticos en audit-results/performance.json y logs. No son p75 de campo.
- CI de PR ejecuta todo con runner estándar público; sin APIs/modelos adicionales ni servicios de pago.

## Siguiente fase, no aplicada automáticamente
- Perfilar en un iPhone 12 físico con Safari Web Inspector. Abrir/cerrar en modo instalado, probar red lenta, modo avión, teclado, cambio de tema, varios miles de movimientos, importación, exportación y consulta con 1/5 años de datos. Probar actualización con borrador abierto y verificar copia de seguridad antes de pruebas.
- Si LCP/long tasks apuntan al parsing, separar código no crítico (juegos, exportación, guías) en módulos versionados y cargar al necesitarlos; precache para seguir offline. Generar/minificar con esbuild y comparar tamaños; no reescribir en otro framework.
- Si el problema es DOM muy grande, paginación accesible o virtualización con pruebas de búsqueda completa, foco, VoiceOver y scroll; no ocultar filas sin acceso.
- Si las escrituras completas demuestran bloqueo o acercamiento a cuota, diseñar migración de localStorage a IndexedDB con copia verificable, operación atómica, compatibilidad del esquema, recuperación y pruebas de actualización. No migrar sin evidencia. No guardar secretos/credenciales; preparar CSP.
- Si un cálculo sigue creando tareas largas bajo carga, valorar Web Worker para proyecciones (misma función pura, resultado comprobado y control de obsolescencia). No aumentar complejidad antes de medir.
