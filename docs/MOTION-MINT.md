# Pre$u Motion Mint

Actualización visual sobre la versión de navegación optimizada (baa6834). No se crea una PWA distinta ni se cambia el origen, el scope, los nombres de las claves de almacenamiento, el esquema de datos o el motor financiero.

## Cambios
- Blanco puro / negro puro, verde menta luminoso, texto de alto contraste y marca tipográfica legible.
- Inicio: indicador de disponible, saldo real, días restantes, cobro previsto, actividad, avisos originales, desglose y simulador.
- Barra persistente de cinco posiciones; acción central Apuntar. Panel con botones de importe, controles existentes, cierre y desplazamiento dentro del área visible (teclado de iOS/Android).
- Se conserva el cuestionario (preguntas, pasos, condiciones, borrador y generación del presupuesto). Solo se aplica nuevo sistema de color, tipografía, controles y espaciado.
- Animaciones breves en opacidad/transformación y trazo SVG; sin filtros nuevos, dependencias, peticiones, bucles de animación continuos ni modificación de datos para simular una animación. Respeta prefers-reduced-motion.
- Una única caché visual de derivados de Inicio por snapshot/fecha; mantiene la invalidación previa y el límite de ocho entradas. No se usa en los cálculos que guardan datos.
- Service worker motion-mint-v9: conserva la instalación y scope anteriores; actualiza solo los recursos estáticos.

## Validación
- `npm test`: 41 controles smoke, verificaciones SW (offline/precarga/aislamiento), 2712 escenarios financieros / 9430 aserciones; navegación 19868 aserciones; Motion Mint 592 aserciones.
- Prueba específica con 16 €: al iniciar se conserva exactamente la cadena JSON de presu y presu_borrador; ninguna escritura adicional por el rediseño.
- Pruebas de fechas de cobro 1, 15, 27, 28, 29, 30, 31 y periodos semanal/mensual; navegación no modifica el objeto ni datos guardados.
- Se incluyen casos Playwright para 320, 375, 390 y 412 px, tema oscuro, movimiento reducido, teclado/registro y cuestionario. No ejecutados en este entorno: no está disponible un navegador funcional. Validar también en iPhone/Safari y Android/Chrome reales.
- Microbenchmark en Node de generación del HTML no mide pintura ni FPS. Se mantiene la caché existente y se eliminan cálculos duplicados en Inicio; los tiempos son variables según tamaño y ejecución.

## Actualización y recuperación
Abrir en la misma instalación/origen. No borrar datos, desinstalar ni limpiar almacenamiento. Hacer copia exportada desde Ajustes antes de cualquier intervención de recuperación. Para rollback de desarrollo, revertir el commit de esta actualización y cambiar la versión del service worker; nunca borrar localStorage.
