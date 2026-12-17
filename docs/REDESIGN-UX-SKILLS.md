# Pre$u 2.1 — diseño y flujos UX (18/12/2026)

## Objetivo y alcance
Mejorar la PWA existente orientada al iPhone, sin migrar de tecnología ni duplicar el motor financiero. Se aplican las skills AppLlama App Design (criterios de plataforma, controles, interacción y verificación) y UI/UX Pro Max (búsqueda de sistema visual, interacción móvil, accesibilidad y diseño responsive); no se integra ningún servicio MCP de pago ni API externa. La referencia de patrones de apps financieras es abstracta, sin copiar pantallas, marcas ni recursos. Esta rama no sustituye el despliegue de producción.

### Cambios
- Inicio: saldo disponible y periodo en panel verde claro/oscuro de marca, alineado a la izquierda; cifra fluida, contraste, progreso y desglose original. La acción principal precede a métricas y avisos.
- Entrada: el mismo formulario de gasto, ingreso y traspaso ahora se despliega junto al botón. Conserva el borrador al cerrarlo o navegar; conserva importe, fecha y concepto al cambiar tipo, reiniciando confirmaciones específicas. Teclado decimal, validación junto al campo y selección accesible. Al guardar normalmente vuelve al saldo actualizado. Las advertencias y reglas originales siguen funcionando.
- Historial: botón Nuevo, búsqueda de palabras sin distinguir tildes/mayúsculas, filtro por tipo y cuenta de origen/destino; recuento y limpieza de filtros. Los filtros se mantienen al revisar movimientos y cambiar de periodo. Solo se filtra lo apuntado en el periodo; los fijos y el histórico anterior conservan su propio bloque. Últimos movimientos permiten abrir su detalle.
- Resumen: el análisis de gastos por categorías pasa inmediatamente después del total; lista de categorías con botones seleccionables y control de vuelta al total. Se mantiene la fórmula de cada gráfico y los paneles de ahorros, objetivos y cuentas.
- Navegación: Ajustes vuelve a la sección desde la que se abrió. Se mejoran targets táctiles, foco, títulos, segmentos, contraste, textos largos y diálogo modal con Escape, retorno de foco y alternativa al gesto. Se retienen los iconos de categoría elegidos por el usuario.
- PWA: versión de caché propia actualizada, sin tocar las claves ni esquema de localStorage.

## Protección de datos y coste
No se cambia `calcular()`, ni el formato de movimientos, cuentas, huchas y deudas, ni las claves de almacenamiento. No se añade backend, cuenta, librerías, imágenes externas, rastreo, suscripciones ni dependencias de ejecución. Las pruebas utilizan exclusivamente datos ficticios. El coste incremental de estas mejoras es 0 €, aparte de la infraestructura y plan que ya utilice el propietario. El borrador de entrada y filtros son estados de la sesión, no almacenamiento nuevo.

## Validación realizada
`node tests/redesign-smoke.cjs`: 31 comprobaciones pasadas, incluidas las 19 existentes y 12 nuevas. Se comprobaron sintaxis de JavaScript y service worker, preservación de cálculos, borradores, validación, guardado de un gasto y saldo resultante, filtros combinados y escapado de nombres, recientes, prioridad analítica y generación de pantallas. Se empleó DOM simulado: no equivale a interacción en un navegador real. No se ejecutó el navegador local porque no tenía binario operativo y el navegador remoto no pudo conectar con localhost.

## Pendiente antes de publicar
- Comparar capturas y probar en Safari/iPhone 12 (390 × 844), modo claro/oscuro, texto grande, modo movimiento reducido, teclado, gestos y hojas, 375 px y landscape.
- Probar PWA instalada, offline, renovación del service worker, y regresión con una copia ficticia de la versión anterior; Apple Pay, deudas grupales y recurrentes.
- Para prueba local en un ordenador: clonar esta rama, `python3 -m http.server 8000`, abrir `http://localhost:8000` en perfil aislado. No utilizar datos personales en pruebas ni desplegar la rama en otra ruta del mismo origen de producción: localStorage se comparte por origen.
- Exportar copia de seguridad antes de actualizar la PWA real. Fusionar en main solamente tras aprobación del propietario y comprobaciones en su dispositivo.

No se afirman tasas de rendimiento, ausencia global de errores, conformidad WCAG completa ni equivalencia con interfaz nativa Apple sin mediciones en dispositivo.
