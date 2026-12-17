# Pre$u 2.0 — auditoría y revisión técnica

## Alcance
Rama de desarrollo `redesign-ios`, sin desplegar ni fusionar en producción. La revisión inicial abarca el árbol del repositorio, el manifiesto, el service worker y las áreas relevantes del HTML/JS monolítico (más de 6.000 líneas). No es una auditoría exhaustiva de todas las ramas de ejecución ni de los recursos binarios.

### Inventario
- `index.html`: interfaz, estilos, cuestionario, motor financiero, movimientos, calendario, resumen, objetivos, huchas, deudas, cuentas, ajustes, importación de Apple Pay, copias, juegos y datos locales.
- `manifest.webmanifest`: instalación standalone, orientación vertical e iconos.
- `sw.js`: caché y modo sin conexión.
- `iconos/`, `img/` y archivos PNG: recursos existentes.
- No hay compilación, dependencias de ejecución ni backend identificados.
- Almacenamiento: `presu`, `presu_borrador`, `presu_tema`, `presu_rescate`, `presu_antes_de_recuperar`. Se mantienen las claves y esquema.
- Se ha detectado un contador de aperturas GoatCounter preexistente. Se desactiva en esta rama; se conserva el enlace voluntario al atajo de iCloud.

## Diseño
Verde de marca; fondo y tarjetas claros u OLED oscuro, tipografía del sistema y cifras tabulares. Escala principal: texto 14–17 px, títulos 23–26 px, importe adaptable 34–52 px; paneles 24 px, controles 16 px. Verde accesible más oscuro en modo claro; gris secundario con mayor contraste. Cristal limitado a la barra inferior, con fallback opaco y respeto de las preferencias del sistema. Objetivo táctil 44 px en controles principales.

### Inicio
Orden: saludo, importe disponible real y periodo, barra consumida y detalle desplegable, indicadores de disponible por día y próximo cobro previsto, acción Apuntar gasto, avisos originales, movimientos recientes y formulario existente.
Los ingresos no confirmados se distinguen del disponible; no se añade una valoración optimista automática. El indicador diario incluye hoy y no promete saldo bancario. El acceso rápido mantiene el formulario original para no duplicar sus reglas de cuentas, huchas y gastos grandes. La estimación tras gasto se limita al gasto normal dentro del periodo.

### Otras secciones
- Historial: controles de búsqueda (texto sin distinguir acentos) y tipo dentro del periodo, sin modificar los datos ni los totales; mantiene los gastos fijos y el histórico anterior.
- Objetivos: porcentaje visible y progreso reforzado; se mantiene el modelo de aportaciones.
- Navegación: cuatro secciones reales, indicador accesible de página activa, barra flotante.
- Hojas: ajustes de apariencia, títulos accesibles, no iniciar arrastre sobre controles, cancelación de arrastre sin cierre.
- Cuestionario, deudas, resumen, calendario, Apple Pay y ajustes: reciben estilos comunes; conservan flujos existentes, no constituyen todavía un rediseño específico.
- Se conserva el teclado decimal nativo. No se afirma que el flujo dure cinco segundos sin medirlo en iPhone.

## Riesgos y protección
- No se cambia `calcular()`; tampoco se modifica el modelo financiero ni se introducen migraciones.
- Se valida que los importes de nuevos movimientos sean finitos, representables en céntimos y no redondeen a cero.
- Se elimina el bloqueo de zoom y se añade movimiento reducido y etiquetas seleccionadas; VoiceOver no está validado.
- El service worker ahora utiliza su propio espacio de caché por scope y no elimina caches ajenas. Conserva las antiguas caches no identificables por scope en vez de borrarlas indiscriminadamente.
- IMPORTANTE: una ruta diferente en el mismo dominio no garantiza datos locales aislados. Para una prueba con datos ficticios usar un origen distinto o un perfil aislado. No copiar datos reales.
- No se configura GitHub Pages ni se modifica main. Antes de publicar: exportar copia, probar actualización desde versión anterior con una copia ficticia, comprobar modo offline y probar en dispositivo físico.

## Pruebas ejecutadas
19 comprobaciones de JavaScript y generación de HTML, con DOM simulado y datos ficticios, pasadas en el entorno de revisión. Sintaxis de los scripts y service worker validada. Ejecutar localmente `node tests/redesign-smoke.cjs` (Node.js, sin dependencias).
Incluyen decimales, reparto de céntimos, presupuesto de 200 €, gasto de 75,50 €, ingreso, déficit, traspaso, hucha, deuda de 21,50 € con abono de 10 € y deshacer, persistencia simulada, generación de pantallas, filtros presentes, saldo pendiente separado, modo mensual y contador desactivado.
No equivalen a pruebas end-to-end: no se ha interactuado con el DOM real, teclado, VoiceOver, gestos, Service Worker activo ni importación/exportación real en Safari.

## Pendiente antes de considerar versión 2.0 terminada
- Capturas reales comparativas en 390 × 844 y otros tamaños, modo claro/oscuro.
- Pruebas de toque, scroll, teclado, rendimiento, PWA instalada y offline.
- Pruebas de regresión de gastos recurrentes, importación/recuperación, Apple Pay, migración con copias ficticias y casos de deuda de grupo.
- Evaluar rediseños específicos de ajustes, onboarding, Apple Pay y deudas, y nuevas estadísticas según la revisión humana.
- Configurar un despliegue de prueba en origen separado con autorización del propietario.
- Solicitar aprobación explícita antes de fusionar en main.

## Vista previa local
Descargar o clonar la rama y servir la raíz con `python3 -m http.server 8000`. Abrir `http://localhost:8000` desde el ordenador con un perfil limpio. Para iPhone, usar un servidor HTTPS de pruebas separado, no el origen de producción. No ejecutar desde una ruta del mismo dominio con datos reales.
