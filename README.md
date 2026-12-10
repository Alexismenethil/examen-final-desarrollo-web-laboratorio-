# FarmaVista · Laboratorio 14 (IS-882)

[![FarmaVista CI/CD](https://github.com/Alexismenethil/examen-final-desarrollo-web-laboratorio-/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Alexismenethil/examen-final-desarrollo-web-laboratorio-/actions/workflows/ci-cd.yml)

Panel de catálogo y abastecimiento para farmacia. Angular 22 y Angular Material en el frontend; Express REST en el backend; modelos y reglas Zod compartidos. El diseño usa un lenguaje de aplicación de escritorio: Roboto autohospedada, paneles planos, bordes definidos, tablas de lectura rápida y gráficos construidos con datos reales.

## Ejecutar localmente

Se necesita Node.js 26 o una versión compatible con Angular 22. En dos terminales:

```bash
npm ci
npm run api
```

```bash
npm start
```

Abrir `http://localhost:4200`. La API escucha en `http://localhost:3000`; Angular envía `/api` por proxy. En el primer inicio se genera `server/data.json` con 12 productos y entradas de apertura. Ese archivo se puede eliminar para reiniciar los datos de demostración.

## Funciones

- Resumen con valor de inventario, unidades, alertas y distribución por categoría.
- Catálogo Material con paginación; búsqueda RxJS `debounceTime(350)`, `distinctUntilChanged`, `combineLatest` y `switchMap`.
- Modal reutilizable de creación y edición; SKU inmutable al editar; verificación asíncrona de unicidad; confirmación de cierre con cambios sin guardar.
- Reglas compartidas Zod: SKU, código de barras, nombre, precios, margen, stock mínimo, vencimiento condicional.
- API REST con unicidad de SKU y barras, borrado lógico, stock calculado desde movimientos, rechazo de stock negativo e inmutabilidad del Kardex.
- Entradas, salidas, mermas y ajustes inversos. El operador de demostración puede consultar y registrar operaciones ordinarias; el supervisor también puede editar y ajustar.
- Cola local para movimientos sin conexión. Se reintenta secuencialmente y un conflicto permanece en la cola con mensaje para revisión.
- Conteo rápido por código o SKU: una lectura repetida incrementa la misma fila.

La selección de rol es **de demostración** mediante un encabezado HTTP, sin autenticación real. El conteo de códigos acepta texto o lector tipo teclado; no se incorporó una cámara nativa React Native en este proyecto Angular.

## Verificaciones

```bash
npm test -- --watch=false --browsers=ChromeHeadless
npm run test:api
npm run test:e2e
npm run build -- --configuration=production
docker build -t farmavista:lab14 .
```

`test:e2e` requiere ambos servidores locales; crea una copia de seguridad temporal de los datos y los restaura al terminar. Las capturas están en `evidencia/`. El workflow también levanta ambos servidores para ejecutar este recorrido en GitHub Actions.

## Contenedores y CI

`Dockerfile` compila el frontend en una etapa Node y lo sirve desde Nginx con fallback SPA. `server/Dockerfile` y `docker-compose.yml` levantan también la API en `http://localhost:8080`. `.github/workflows/ci-cd.yml` define pruebas Jasmine, API y Playwright, compilación Angular, artefactos descargables y Docker Build para `main`.

La guía propone `node:20-alpine`; Angular 22 requiere una versión posterior compatible, por lo que los Dockerfiles y el workflow usan Node 26. No se publican imágenes ni se envían datos a un servicio externo.

## Informe y evidencia

El [informe APA 7 en PDF](informe/Informe_Laboratorio_14_IS882_Alexis_Huamani_Rivera_APA7.pdf) reúne la portada, metodología, capturas reales de escritorio y móvil, pruebas y la ejecución verde de GitHub Actions. Los PNG y registros originales se conservan en `evidencia/`. Para regenerarlo: `python3 -m pip install -r informe/requirements.txt` y `python3 informe/generar.py`. Por defecto se guarda en `~/Downloads`; `FARMAVISTA_REPORT_PATH` permite elegir otra ruta.
