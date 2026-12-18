# Rendimiento de navegación (18 diciembre 2026)

Base: `6cd023c03cb2653d9f8bce9e5aa1aa82b646e7f9`. Datos exclusivamente sintéticos. No se toca localStorage, su esquema ni el motor de guardado; no hay dependencias nuevas.

## Causas y cambios
- El cambio de menú volvía a calcular los periodos desde el inicio. Cada cuota iteraba de nuevo por todos los periodos anteriores: se sustituye por aritmética para fechas canónicas, con el algoritmo anterior como fallback.
- Las vistas reutilizan cálculos de solo lectura y el calendario derivado en memoria. La identidad de los datos, su JSON exacto y el día local deben coincidir; guardar invalida la caché. Máximo ocho entradas. Las operaciones de dinero y las simulaciones externas siempre recalculan.
- Una estimación de ingresos pendientes se calculaba dos veces y clonaba toda la copia. Ahora se calcula una vez y solo se copian los cambios hipotéticos.
- La barra inferior pasa a una superficie sólida del mismo tema, sin desenfoque continuo. Conserva el indicador animado, toque, focus y accesibilidad; se anima solo la cabecera en lugar de la pantalla completa. El modo de movimiento reducido sigue disponible.
- El service worker cambia de versión para servir la nueva app offline sin borrar datos ni recargar durante una operación.

## Mediciones
Tiempo JS de generar HTML en Node, primera visita en secuencia y mediana de cuatro visitas posteriores, en ms. No son FPS, INP ni tiempo de interacción real en iPhone o Android. Fixtures con 40 movimientos simples y 300/1500 con ingresos fijos, gastos mensuales/anuales, ahorros, objetivos y repartos. 20/20 hashes HTML iguales a la base y HTML estable al repetir.

| Perfil | Menú | Primera antes → después (ms) | Repetida antes → después (ms) |
|---|---|---:|---:|
| 40-1-false-semana | inicio | 14.25 → 9.28 | 6.42 → 0.79 |
| 40-1-false-semana | movimientos | 7.24 → 1.24 | 5.99 → 0.28 |
| 40-1-false-semana | calendario | 34.78 → 11.28 | 17.4 → 0.78 |
| 40-1-false-semana | resumen | 14.76 → 2.55 | 5.32 → 0.3 |
| 40-1-false-semana | ajustes | 6.78 → 1.04 | 5.79 → 0.07 |
| 300-1-true-semana | inicio | 286.83 → 40.37 | 194.25 → 1.76 |
| 300-1-true-semana | movimientos | 58.24 → 1.55 | 45.16 → 0.69 |
| 300-1-true-semana | calendario | 169.16 → 21.99 | 125.28 → 3.06 |
| 300-1-true-semana | resumen | 55.68 → 1.95 | 54.09 → 1.13 |
| 300-1-true-semana | ajustes | 39.86 → 0.3 | 46.18 → 0.46 |
| 1500-3-true-semana | inicio | 1116.63 → 60.04 | 1407.1 → 3.23 |
| 1500-3-true-semana | movimientos | 266.65 → 2.37 | 306.04 → 2.58 |
| 1500-3-true-semana | calendario | 656.81 → 83.7 | 730.42 → 6.14 |
| 1500-3-true-semana | resumen | 294.4 → 3.08 | 387.77 → 2.63 |
| 1500-3-true-semana | ajustes | 260.91 → 2.04 | 329.84 → 1.65 |
| 1500-3-true-mes | inicio | 125.06 → 24.62 | 84.05 → 4.06 |
| 1500-3-true-mes | movimientos | 31.13 → 2.73 | 23.77 → 3.69 |
| 1500-3-true-mes | calendario | 62.94 → 15.57 | 51.77 → 3.85 |
| 1500-3-true-mes | resumen | 29.92 → 1.93 | 19.54 → 2.05 |
| 1500-3-true-mes | ajustes | 25.26 → 1.74 | 20.27 → 2.17 |

Repetir: `node scripts/benchmark-navigation-js.cjs /ruta/index-anterior.html index.html`.
Pruebas: `npm test` (regresiones financieras, SW y navegación); `npm run test:e2e` (Chromium/WebKit). En el entorno local no estaba disponible el binario de Chromium; los resultados de JS y las pruebas unitarias no reemplazan las pruebas de navegador y la comprobación física en iPhone 12 y Android de gama media/baja.
