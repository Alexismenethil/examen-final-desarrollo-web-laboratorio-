import os, html
from pathlib import Path
from PIL import Image as PILImage
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Image, Table, TableStyle, KeepTogether, Preformatted
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parents[1]
FIG=ROOT/'informe'/'figuras';FIG.mkdir(exist_ok=True)
OUT=Path(os.environ.get('FARMAVISTA_REPORT_PATH',str(Path.home()/'Downloads'/'Informe_Laboratorio_14_IS882_Alexis_Huamani_Rivera_APA7.pdf')))
OUT.parent.mkdir(parents=True,exist_ok=True)
for name,file in [('TNR','Times New Roman.ttf'),('TNR-Bold','Times New Roman Bold.ttf'),('TNR-Italic','Times New Roman Italic.ttf'),('TNR-BoldItalic','Times New Roman Bold Italic.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(Path('/System/Library/Fonts/Supplemental')/file)))
pdfmetrics.registerFontFamily('TNR',normal='TNR',bold='TNR-Bold',italic='TNR-Italic',boldItalic='TNR-BoldItalic')

for dest,source,box in [
 ('01_resumen.png','01_dashboard_desktop.png',(250,90,1412,360)),
 ('02_analisis.png','01_dashboard_desktop.png',(250,370,1412,823)),
 ('03_catalogo.png','02_catalogo_desktop.png',(250,185,1412,973)),
 ('04_modal.png','03_modal_producto.png',(380,105,1060,795)),
 ('05_criticos.png','09_catalogo_critico.png',(250,185,1412,860)),
 ('06_kardex.png','08_kardex_y_conteo.png',(250,185,1412,690)),
 ('07_movil.png','04_dashboard_movil.png',(55,70,390,960)),
 ('08_jasmine.png','10_prueba_servicio_codigo.png',(0,0,1180,771)),
 ('09_contrato.png','11_validaciones_compartidas.png',(0,0,1180,1300)),
 ('10_pruebas.png','12_resultados_pruebas.png',(0,0,1180,645)),
 ('11_ci.png','13_github_actions_verde.png',(355,275,1415,625)),
]:
    with PILImage.open(ROOT/'evidencia'/source) as im: im.crop(box).save(FIG/dest,optimize=True)

ST={
 'body':ParagraphStyle('body',fontName='TNR',fontSize=12,leading=24,firstLineIndent=36),
 'noindent':ParagraphStyle('noindent',fontName='TNR',fontSize=12,leading=24),
 'h1':ParagraphStyle('h1',fontName='TNR-Bold',fontSize=12,leading=24,alignment=TA_CENTER,spaceBefore=12,keepWithNext=True),
 'h2':ParagraphStyle('h2',fontName='TNR-Bold',fontSize=12,leading=24,spaceBefore=8,keepWithNext=True),
 'coverhead':ParagraphStyle('coverhead',fontName='TNR-Bold',fontSize=12,leading=17,alignment=TA_CENTER),
 'coverbold':ParagraphStyle('coverbold',fontName='TNR-Bold',fontSize=12,leading=21,alignment=TA_CENTER),
 'coverline':ParagraphStyle('coverline',fontName='TNR',fontSize=12,leading=20,alignment=TA_CENTER),
 'coverlabel':ParagraphStyle('coverlabel',fontName='TNR-Bold',fontSize=12,leading=20,alignment=TA_CENTER),
 'figlabel':ParagraphStyle('figlabel',fontName='TNR-Bold',fontSize=12,leading=16,spaceBefore=2),
 'figtitle':ParagraphStyle('figtitle',fontName='TNR-Italic',fontSize=12,leading=16,spaceAfter=8),
 'note':ParagraphStyle('note',fontName='TNR',fontSize=10,leading=14,spaceBefore=6),
 'table':ParagraphStyle('table',fontName='TNR',fontSize=9.4,leading=12.7),
 'ref':ParagraphStyle('ref',fontName='TNR',fontSize=12,leading=24,leftIndent=36,firstLineIndent=-36),
 'code':ParagraphStyle('code',fontName='Courier',fontSize=8.4,leading=12,leftIndent=18,spaceBefore=6,spaceAfter=8),
}
S=[]
def P(t,style='body'):S.append(Paragraph(t,ST[style]))
def H(t,level=1):P(t,'h'+str(level))
def code(t):S.append(Preformatted(t.strip('\n'),ST['code']))
def table(num,title,headers,rows,widths):
    P(num,'figlabel');P(title,'figtitle');cell=lambda t:Paragraph(html.escape(str(t)),ST['table'])
    t=Table([[cell(c) for c in headers]]+[[cell(c) for c in row] for row in rows],colWidths=widths,hAlign='CENTER',repeatRows=1)
    t.setStyle(TableStyle([('LINEABOVE',(0,0),(-1,0),.8,colors.black),('LINEBELOW',(0,0),(-1,0),.5,colors.black),('LINEBELOW',(0,-1),(-1,-1),.8,colors.black),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)]))
    S.append(t);S.append(Spacer(1,15))
def figure(n,title,name,note,width=468):
    path=FIG/name
    with PILImage.open(path) as im:w,h=im.size
    block=[Paragraph(f'Figura {n}',ST['figlabel']),Paragraph(title,ST['figtitle']),Image(str(path),width=width,height=width*h/w),Paragraph('<i>Nota.</i> '+note,ST['note'])]
    S.append(KeepTogether(block));S.append(Spacer(1,16))
def header(canvas,doc):
    canvas.saveState();canvas.setFont('TNR',12);canvas.drawRightString(letter[0]-72,letter[1]-36,str(doc.page));canvas.restoreState()

# Carátula institucional con el escudo original; cuerpo y referencias en APA 7.
S.append(Spacer(1,4));P('UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA<br/>FACULTAD DE INGENIERÍA DE MINAS, GEOLOGÍA Y CIVIL','coverhead')
S.append(Spacer(1,8));P('ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS','coverhead')
S.append(Spacer(1,23));S.append(Image(str(ROOT/'informe'/'escudo_unsch.png'),width=108,height=120,hAlign='CENTER'))
S.append(Spacer(1,14));P('FarmaVista: panel de inventario y abastecimiento con Angular, RxJS y API REST<br/>Laboratorio 14 de IS-882','coverbold')
S.append(Spacer(1,21));P('ASIGNATURA:','coverlabel');P('DESARROLLO WEB','coverline')
P('ESTUDIANTE','coverlabel');P('ALEXIS HUAMANI RIVERA','coverline')
P('DOCENTE','coverlabel');P('OSCAR MENESES YARANGA','coverline')
P('Semestre académico 2026-II','coverline')
S.append(Spacer(1,30));P('AYACUCHO, PERÚ','coverline');P('10 de diciembre de 2026','coverline')
S.append(PageBreak())

H('Resumen')
P('Se desarrolló FarmaVista, una aplicación web de inventario para farmacia conforme al caso práctico del laboratorio 14. El frontend usa Angular 22, Angular Material y RxJS; una API REST Express conserva productos y movimientos en un archivo JSON local. El catálogo ofrece búsqueda con espera de 350 ms, filtros combinados, cancelación de consultas previas y paginación. Un cuadro de diálogo reactivo permite crear y editar productos con validaciones síncronas, verificación asíncrona de SKU, margen de precio y vencimiento condicional. El Kardex calcula existencias desde movimientos inmutables, impide el stock negativo, marca el punto de reorden y conserva registros al descontinuar productos. La interfaz responsiva incorpora conteo rápido por código y una cola FIFO para movimientos sin conexión. Cuatro pruebas Jasmine, 12 verificaciones aisladas de API, un recorrido funcional del navegador y la compilación de producción terminaron correctamente; también se construyó la imagen Docker. El workflow de GitHub Actions se publicó y sus tres jobs terminaron correctamente en el repositorio remoto.','noindent')
P('<i>Palabras clave:</i> Angular, inventario, RxJS, validación, API REST, Kardex, Docker.','noindent')
H('Introducción')
P('La guía del laboratorio 14 solicita un panel administrativo capaz de manejar catálogos y reglas de abastecimiento reales. El escenario combina búsqueda reactiva, formularios dinámicos, pruebas del servicio HTTP, contenedorización y automatización CI/CD. También plantea reglas de stock, identificación, uso sin conexión y permisos diferenciados (Universidad Nacional de San Cristóbal de Huamanga [UNSCH], 2026).')
P('Se eligió una farmacia de demostración con 12 productos iniciales. Tras revisar las referencias visuales aportadas y el proyecto Shawarma Wasi del estudiante, se adoptó un lenguaje de aplicación de escritorio: tipografía Roboto, navegación lateral sólida, tarjetas de cifra, paneles rectos, tablas con cabeceras visibles y gráficos basados en existencias reales. La composición funcional de FarmaVista responde al caso de farmacia. La implementación se concentra en el panel Angular que define la lista de entregables de la guía. Su adaptación móvil funciona en el navegador; no se presenta como aplicación React Native.')
H('Objetivos')
P('<b>Objetivo general.</b> Desarrollar y comprobar un panel de inventario con API REST, reglas de negocio, búsqueda reactiva y documentación técnica, manteniendo una interfaz clara en escritorio y móvil.','noindent')
P('<b>Objetivos específicos.</b> (a) Modelar productos y movimientos con validaciones compartidas; (b) implementar búsqueda, filtros y paginación; (c) crear un modal reutilizable con validaciones síncronas y asíncronas; (d) preservar la auditoría del Kardex y resolver stock crítico; (e) verificar el servicio, la API, la interfaz, la compilación y Docker.','noindent')

H('Alcance y correspondencia con la guía')
table('Tabla 1','Relación entre entregables y archivos principales',['Requisito','Implementación','Evidencia'],[
 ['Angular + Material; listado paginado','src/app/pages/catalogo.*','Figuras 3 y 5'],
 ['RxJS 350 ms; filtros; switchMap','catalogo.ts; ProductosService','Prueba de búsqueda'],
 ['Modal y formularios reactivos','dialogs/product-dialog.*','Figura 4'],
 ['Zod y API REST','src/shared/product.ts; server/index.ts','12 pruebas API'],
 ['Kardex, stock y roles','pages/movimientos.*; API','Figura 6'],
 ['Jasmine, Docker y CI','productos.service.spec.ts; Dockerfile; ci-cd.yml','4/4; CI verde'],
], [140,198,130])
P('Los nombres de servicios solicitados se conservan: <i>buscarProductos</i>, <i>verificarSku</i>, <i>crearProducto</i> y <i>actualizarProducto</i>. Se añadió una API propia en lugar de usar DummyJSON porque el servidor debía aplicar reglas de stock, unicidad y borrado lógico que una API genérica de ejemplo no garantiza.')
H('Desarrollo paso a paso')
H('Paso 1. Estructura y diseño del proyecto',2)
P('Se generó un proyecto Angular con rutas para Resumen, Catálogo y Movimientos. Un riel verde azulado sólido y un encabezado blanco identifican la aplicación y el rol de demostración. El espacio principal usa cuatro tarjetas de cifra, una comparación de existencias frente al mínimo por categoría, un gráfico circular de estado, una tabla de reorden y el Kardex reciente. Los paneles rectos, los bordes y la tipografía Roboto permiten una lectura propia de una aplicación de gestión sin animaciones. En móvil, las tarjetas se apilan y la tabla Material se transforma visualmente en fichas; se verificó la ausencia de desplazamiento horizontal global. Las rutas cargan componentes de forma diferida y el paquete inicial de producción queda alrededor de 341 kB.')
H('Paso 2. Contrato compartido de datos',2)
P('El esquema Zod de <i>src/shared/product.ts</i> es usado por el formulario y por el servidor. Exige SKU con patrón de tres letras, guion y cuatro números; barras de 8 a 13 dígitos; nombre entre 4 y 80 caracteres; costo y precio positivos; mínimo entero positivo; y fecha obligatoria solo si el producto es perecedero. Una validación cruzada exige que el precio de venta supere el costo. Este contrato permite detectar errores antes de enviar y volver a verificarlos en la API (Zod, s. f.).')
code('SKU: /^[A-Z]{3}-\\d{4}$/\nprecioVenta > costoCompra\nstockMinimo: entero positivo')
H('Paso 3. API REST y cálculo de existencias',2)
P('La API Express expone consulta de productos, verificación de SKU, creación, actualización, descontinuación, consulta de movimientos y registro de entradas o salidas. Los datos se guardan en <i>server/data.json</i> mediante reemplazo de archivo temporal. La lectura agrega <i>stockActual</i> como suma de entradas y ajustes positivos menos salidas, mermas y ajustes inversos; ese valor no se edita en el producto. El servidor responde 409 si una salida supera el stock disponible. SKU y código de barras se comprueban contra todo el catálogo, incluso productos inactivos. Un producto descontinuado deja de aparecer en la consulta activa, mientras el historial permanece.')
H('Paso 4. Búsqueda dinámica del catálogo',2)
P('El campo de búsqueda se conecta a <i>valueChanges</i>, con <i>debounceTime(350)</i> y <i>distinctUntilChanged()</i>. <i>combineLatest</i> une texto, categoría, interruptor de stock crítico y actualización tras guardar. Cada combinación desencadena una sola solicitud GET por <i>switchMap</i>; al llegar una combinación nueva, se abandona la petición anterior. Una barra Material indica carga y el servicio envía solo los parámetros no vacíos. La tabla usa paginación de 8, 16 o 24 filas y badges semánticos para stock saludable o crítico (ReactiveX, s. f.; Angular Material, s. f.).')
H('Paso 5. Modal reactivo de creación y edición',2)
P('El mismo <i>MatDialog</i> sirve para ambas operaciones. Al crear, SKU y datos parten vacíos; al editar, el registro se precarga y el control SKU se deshabilita, además de rechazar cambios de SKU en el servidor. Una validación asíncrona consulta la disponibilidad tras 350 ms. El formulario compara precio con costo en el grupo; al activar perecedero, habilita la obligación de fecha. Si hay cambios sin guardar, cerrar por Escape, clic exterior o botón pregunta antes de perderlos. El resultado del diálogo refresca el catálogo (Angular, s. f.-a).')
H('Paso 6. Kardex, alertas y permisos',2)
P('Cada movimiento confirmado registra producto, tipo, cantidad, motivo y fecha; no existe endpoint para editarlo o borrarlo. Una corrección se expresa mediante ajuste inverso, reservado al supervisor. El punto de reorden se activa si <i>stockActual ≤ stockMinimo</i>. El selector de rol permite observar permisos: el operador no puede crear ni cambiar precios, descontinuar ni aprobar ajustes; el supervisor sí. La API replica esas restricciones según el encabezado de rol. Este selector es una simulación académica y no sustituye autenticación ni autorización segura de producción.')
H('Paso 7. Conteo y modo sin conexión',2)
P('El conteo rápido busca por barras o SKU. Cuando se lee nuevamente el mismo código, aumenta la cantidad en la fila existente en vez de duplicarla. Los movimientos creados sin red se guardan localmente con orden de inserción y se envían secuencialmente al reconectar. Ante un rechazo de stock, la cola conserva la operación y muestra el mensaje de conflicto; no descuenta existencias localmente como si el servidor hubiera aprobado. Se probó con la red del navegador desactivada. El lector se representa como entrada de teclado o escáner externo; no se implementó cámara nativa React Native.')
H('Paso 8. Pruebas y empaquetado',2)
P('El archivo <i>productos.service.spec.ts</i> utiliza Jasmine y <i>provideHttpClientTesting</i> para aislar cuatro casos: parámetros de búsqueda, respuesta de SKU existente/disponible, error 500 controlado y omisión de filtros vacíos (Angular, s. f.-b). Otra prueba levanta la API en un puerto aislado y verifica 12 reglas; una prueba Playwright recorre las tres pantallas, el modal, roles, Kardex, cola FIFO y conflicto. El Dockerfile compila Angular y copia el resultado a Nginx con fallback SPA. El workflow en <i>main</i> encadena pruebas Jasmine, API y Playwright, compilación Angular y construcción Docker; la ejecución remota 48640385472 terminó en verde. Angular 22 requiere una versión Node posterior al ejemplo Node 20 de la guía; se usó Node 26 para que la construcción sea funcional.')

S.append(PageBreak());H('Resultados')
table('Tabla 2','Verificaciones ejecutadas localmente',['Prueba','Resultado observado','Estado'],[
 ['Jasmine / HTTP de Angular','4 de 4 casos correctos en ChromeHeadless','Aprobado'],
 ['Reglas de API aislada','12 comprobaciones: unicidad, permisos, stock, borrado lógico','Aprobado'],
 ['Recorrido UI Playwright','11 condiciones verdaderas; cero errores de página','Aprobado'],
 ['Cola offline y conflicto','Dos movimientos FIFO; rechazo conservado en cola','Aprobado'],
 ['Compilación de producción','Angular completó y generó rutas diferidas','Aprobado'],
 ['Imagen Docker frontend','docker build completó sin error','Aprobado'],
 ['Docker Compose','Configuración validada con docker compose config','Aprobado'],
 ['GitHub Actions remoto','Tres jobs correctos; ejecución 48640385472','Aprobado'],
 ['Cámara React Native','Fuera del panel Angular entregable','No implementado'],
], [146,260,62])
P('La API de demostración se restituyó a sus 12 productos y movimientos iniciales después de la prueba funcional. Los registros y pantallas de prueba se conservaron solo como capturas. El servidor local ejecuta la aplicación final en <i>http://localhost:4200</i> y la API en el puerto 3000. El código fuente y la evidencia se conservan en el repositorio (Huamani Rivera, 2026). La ejecución remota puede revisarse en https://github.com/Alexismenethil/examen-final-desarrollo-web-laboratorio-/actions/runs/48640385472.')
S.append(PageBreak());H('Evidencia visual')
figure(1,'Panel general con cuatro indicadores principales','01_resumen.png','Captura propia del panel Angular en escritorio; los valores provienen de la API local.')
figure(2,'Comparación por categoría y estado del catálogo','02_analisis.png','Captura propia. Las barras comparan existencias con mínimos y el gráfico circular cuenta productos saludables y críticos.')
figure(3,'Catálogo paginado con búsqueda y estados','03_catalogo.png','Captura propia del catálogo Material con filtros, precios, existencias, estados y acciones.',330)
figure(4,'Modal reutilizable de producto','04_modal.png','Recorte de captura propia. Identificación, precio e inventario se agrupan para facilitar la revisión.',365)
figure(5,'Filtro de productos críticos','05_criticos.png','Captura propia del filtro combinado que devuelve solo artículos en punto de reorden.')
figure(6,'Registro de movimiento y conteo por código','06_kardex.png','Captura propia. Dos lecturas del mismo código produjeron una sola fila de conteo con cantidad dos.',330)
figure(7,'Vista móvil del panel','07_movil.png','Recorte de captura propia a 390 píxeles de ancho; comprueba métricas y contenido adaptados.',165)
H('Evidencia técnica')
P('Las figuras 8 y 9 presentan recortes tipográficos de los archivos fuente reales, con líneas largas replegadas para su lectura. La figura 10 resume los tres registros de ejecución guardados en <i>evidencia/</i>; los archivos originales permanecen en el proyecto para auditoría.')
figure(8,'Prueba aislada del servicio HTTP','08_jasmine.png','Fuente: src/app/core/productos.service.spec.ts, líneas 15–25. Se comprueban la petición GET y los tres filtros.')
figure(9,'Reglas compartidas de validación','09_contrato.png','Fuente: src/shared/product.ts, líneas 6–20. El servidor y el formulario consumen el mismo contrato.')
figure(10,'Resultados locales de pruebas','10_pruebas.png','Extracto elaborado a partir de jasmine.log, api.log y ui.log. Los tres registros completos están adjuntos en el proyecto.')
figure(11,'Flujo de GitHub Actions completado','11_ci.png','Captura propia de la ejecución remota 48640385472: pruebas, compilación Angular e imagen Docker en estado correcto.')

H('Discusión')
P('Separar productos y movimientos evita alterar existencias sin una operación auditable. El servidor vuelve a aplicar las reglas del formulario y decide sobre cada movimiento al sincronizar. La prueba de conflicto dejó la salida rechazada en la cola para revisión, sin contarla como aprobada.')
P('La interfaz presenta una jerarquía sobria, bordes explícitos, estados legibles y gráficos construidos con registros reales; en móvil, la tabla se convierte en fichas. Los roles son una demostración sin identidad autenticada y el archivo JSON no sustituye una base de datos transaccional multiusuario. La cámara nativa no integra este panel Angular. El workflow se verificó en GitHub con los tres jobs correctos, aunque la publicación de una imagen en un registro externo queda fuera del alcance de la guía.')
H('Conclusiones')
P('FarmaVista cumple el panel Angular solicitado con búsqueda RxJS, formulario reactivo en Material, API CRUD, validaciones compartidas, Kardex auditable, alertas y adaptación móvil. Se verificaron los servicios HTTP, reglas de API, operaciones de interfaz, compilación y construcción Docker. La prueba aislada confirmó rechazo de stock negativo y conservación del historial tras el borrado lógico.')
H('Recomendaciones')
P('Para continuar, conectar identidad y permisos a un servidor autenticado, migrar la persistencia JSON a una base de datos con transacciones y mantener el workflow activo en futuras entregas. En un desarrollo móvil separado, incorporar escaneo por cámara y validar permisos y sincronización en dispositivos físicos. Antes de producción, ampliar pruebas de accesibilidad y carga con catálogos extensos.')
S.append(PageBreak());H('Referencias')
for ref in [
 'Angular. (s. f.-a). <i>Reactive forms</i>. https://angular.dev/guide/forms/reactive-forms',
 'Angular. (s. f.-b). <i>Test requests</i>. https://angular.dev/guide/http/testing',
 'Angular Material. (s. f.). <i>Table</i>. https://material.angular.dev/components/table/overview',
 'Express.js. (s. f.). <i>Routing</i>. https://expressjs.com/en/guide/routing.html',
 'Huamani Rivera, A. (2026). <i>FarmaVista: laboratorio 14 de IS-882</i> [Código fuente]. GitHub. https://github.com/Alexismenethil/examen-final-desarrollo-web-laboratorio-',
 'ReactiveX. (s. f.). <i>switchMap</i>. https://rxjs.dev/api/operators/switchMap',
 'Universidad Nacional de San Cristóbal de Huamanga. (2026). <i>Guía de prácticas de laboratorio de IS-882: Laboratorio N.º 14</i> [Material de clase].',
 'Zod. (s. f.). <i>Basic usage</i>. https://zod.dev/basics',
]:P(ref,'ref')

doc=SimpleDocTemplate(str(OUT),pagesize=letter,leftMargin=72,rightMargin=72,topMargin=72,bottomMargin=72,title='Laboratorio 14: FarmaVista',author='Alexis Huamani Rivera',subject='Informe de IS-882 en formato APA 7')
doc.build(S,onFirstPage=header,onLaterPages=header)
print(OUT)
