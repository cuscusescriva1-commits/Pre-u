# Motion Mint Turbo

Revisión de rendimiento de Motion Mint sin cambiar las preguntas ni las operaciones de dinero.

- Las cuatro pestañas principales montan sus controles una vez. Al cambiar entre ellas puede reutilizarse un nodo desconectado, si coinciden exactamente el objeto de datos, su JSON, la fecha local y el estado visual de la pestaña. Se descartan pantallas de más de 900 elementos y se retienen como máximo tres; no se mantienen pantallas ocultas dentro del documento. Los cambios de datos, el cambio de día y la salida al fondo invalidan las pantallas guardadas.
- Las conversiones UTC se memoizan únicamente durante el render con tope de 4.096 entradas por mapa. Las funciones originales de conversión se ejecutan sin modificación ante un fallo de caché. Los cálculos financieros y las acciones de guardado no reutilizan estos resultados fuera del render.
- Los paneles y la barra mantienen su apariencia. Transiciones más breves, apertura sin layout forzado y arrastre desde el asa mediante eventos Pointer con máximo una escritura visual por frame. Se desplaza el contenido de forma nativa, sin un listener touchmove que pueda cancelar el scroll sobre toda la hoja. La elección de cuenta en Apuntar cambia solo las marcas necesarias, sin desmontar el formulario.
- Se preservan `presu`, `presu_borrador`, el origen de la PWA y el cuestionario. El service worker renueva solo el caché del shell. No se modifica la función calcular ni los manejadores de guardado de movimientos.
- `npm test`: regresiones de finanzas, navegación, almacenamiento y cuestionario. `npm run test:e2e`: Chromium y WebKit, reutilización de nodos, invalidación al guardar y cambiar fecha, búsqueda, borrador, asas de paneles y prueba de carga repetida.
- El benchmark Turbo compara reconstrucción y reutilización en el mismo navegador y mide JavaScript + layout sincronizado; no mide FPS reales ni representa automáticamente un modelo concreto de móvil. Requiere validación física en iOS y Android.
