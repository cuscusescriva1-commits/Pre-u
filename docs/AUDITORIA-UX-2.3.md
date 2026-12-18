# Pre$u 2.3 — Auditoría de experiencia de usuario (candidata)

## Cómo repetir la auditoría gratis
En un entorno de desarrollo, usar Node 24, `npm ci --ignore-scripts` y `npx playwright install chromium webkit`.
- `npm test`: reglas y regresiones existentes.
- `npm run test:e2e`: flujos en navegador móvil.
- `npm run audit:ux`: 35 estados con datos ficticios, capturas, DOM sin scripts y métricas en `audit-results/`.
- `npm run audit:raven`: RavenMCP local revisa ocho muestras de HTML y aporta patrones de navegación.
Los dos últimos comandos se ejecutan también en la comprobación de cada PR a main. Para revisar visualmente, un asistente puede abrir las capturas y contrastar el JSON de ambas auditorías. Los resultados son locales y están excluidos del repositorio. No hay un modelo de IA automático en GitHub Actions ni se añade ninguna IA, API, cuenta o suscripción a la PWA. No se conectan cuentas reales: el navegador de auditoría tiene un origen local nuevo, service worker bloqueado y solicitudes externas bloqueadas.

## Comparación 2.2 → candidata
| Muestra | 2.2 | Candidata |
|---|---:|---:|
| Estados visitados | 35 | 35 |
| Excepciones JS detectadas | 0 | 0 |
| Estados con desbordamiento horizontal | 0 | 0 |
| Observaciones de controles sin nombre (heurística) | 9 | 0 |
| Observaciones de cajas menores a 44 px | 11 | 4 |
| Mismo nodo de navegación al cambiar de pestaña | No | Sí |
| Foco de navegación conservado | No | Sí |
| RavenMCP, puntuación de reglas, 8 muestras | 94–95 (B) | 94–95 (B) |

Las cuatro cajas pequeñas restantes corresponden a dos interruptores en los dos temas; su pseudo-elemento de interacción amplía la zona, pendiente de verificar con toque real. Las cifras cuentan observaciones repetidas, no fallos únicos. Raven aplica heurísticas de código, no mide satisfacción ni garantiza WCAG. Playwright local se ejecutó en Chromium con viewport móvil, no en un iPhone físico; 37 pruebas Node y 5 pruebas de Chromium aprobadas. WebKit queda en el flujo de GitHub. No se han probado todas las rutas o situaciones de datos posibles. La auditoría inicial cubre el inicio del onboarding, no su recorrido completo.

## Cambios de la candidata
- Barra inferior persistente; indicador de selección que se desplaza, reacción de los iconos y transición breve de pantalla. Se respeta la preferencia de movimiento reducido y se conserva el foco del teclado.
- Mejoras puntuales de etiquetas accesibles, filas de ajustes navegables, altura/tamaño de controles y botón de limpiar filtros.
- Nueva prueba de navegación: nodo persistente, foco, pestaña actual, datos intactos y movimiento reducido.
- Cache de PWA renovada. No se han modificado los cálculos financieros ni el formato de almacenamiento.

## Próximas mejoras (no implementadas aún)
1. Movimientos: jerarquía de importes y conceptos largos, filas más legibles, acciones rápidas con alternativa accesible.
2. Calendario: distinguir un déficit previsto de una falta de datos de ingresos futuros; revisar avisos repetidos y hacer más clara la línea temporal.
3. Resumen: priorizar conclusiones locales comprensibles, comparación por categorías y una exploración táctil de gráficos.
4. Sistema visual: contrastar tamaños de texto, paleta y espaciado; aplicar tokens coherentes y revisar estados vacíos.
5. Onboarding y ajustes: evaluar el flujo entero, progresión y elementos secundarios, verificar accesibilidad y Safari/iPhone real.
No se publican estos cambios adicionales sin revisar el diseño y los casos financieros afectados.

## Segunda iteración de movimiento (misma candidata 2.3)
- Respuesta inmediata a presión con una pequeña contracción en botones; filas y enlaces responden con un resaltado. La navegación mantiene su animación propia. El gesto de desplazamiento cancela únicamente la respuesta visual, no intercepta la interacción.
- Los selectores segmentados conservan continuidad visual incluso si el contenido original recrea sus nodos: el indicador se desplaza a la nueva selección y desaparece al terminar.
- Categorías, chips, opciones e interruptores tienen feedback de selección; los formularios resaltan el foco y el desglose se revela al abrirlo.
- El saldo real se muestra sin demora: se anima solo su cambio visual y el progreso, sin números ficticios. El resumen reacciona al elegir una categoría; los avisos y los cambios de título dentro de una hoja reciben feedback breve.
- Se respeta `prefers-reduced-motion`; no se añaden animaciones en bucle, vibraciones, dependencias, solicitudes de red ni modificaciones al cálculo, almacenamiento o flujo de confirmación.
- Nuevas pruebas de navegador para presión/cancelación, selección segmentada tras recreación del DOM, movimiento reducido y guardado/deshacer con saldo correcto. Se deben validar en CI y después en Safari/iPhone real.
