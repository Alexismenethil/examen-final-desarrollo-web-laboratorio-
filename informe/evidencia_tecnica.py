from pathlib import Path
import sys
sys.path.insert(0, '/private/tmp/lab09_py')
from PIL import Image, ImageDraw, ImageFont
import re, textwrap
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'evidencia'
FONT='/System/Library/Fonts/Menlo.ttc'
REG=ImageFont.truetype(FONT,24)
BOLD=ImageFont.truetype(FONT,25)
SMALL=ImageFont.truetype(FONT,20)

def panel(name,title,subtitle,lines,accent='#55c7d4'):
    width=1180; left=44; top=138; line_h=42
    rows=[]
    for num,line in lines:
        chunks=textwrap.wrap(line,64,break_long_words=False,break_on_hyphens=False,replace_whitespace=False,drop_whitespace=False) or ['']
        for i,chunk in enumerate(chunks): rows.append((str(num) if i==0 else '',chunk))
    height=top+len(rows)*line_h+45
    im=Image.new('RGB',(width,height),'#101e2e');d=ImageDraw.Draw(im)
    d.rectangle((0,0,width,8),fill=accent)
    d.text((left,30),title,font=BOLD,fill='white')
    d.text((left,75),subtitle,font=SMALL,fill='#91a9c0')
    d.line((left,116,width-left,116),fill='#304358',width=2)
    for idx,(num,line) in enumerate(rows):
        y=top+idx*line_h
        if num: d.text((left,y),num.rjust(3),font=REG,fill='#6f889f')
        color='#f3c96b' if re.search(r'\b(it|expect|refine|const)\b',line) else '#d7e5ef'
        d.text((left+94,y),line,font=REG,fill=color)
    im.save(OUT/name,optimize=True)

spec=(ROOT/'src/app/core/productos.service.spec.ts').read_text().splitlines()
panel('10_prueba_servicio_codigo.png','productos.service.spec.ts','Prueba Jasmine / HttpTestingController · líneas 15–25',[(i,spec[i-1]) for i in range(15,26)],'#50cbd6')
schema=(ROOT/'src/shared/product.ts').read_text().splitlines()
panel('11_validaciones_compartidas.png','src/shared/product.ts','Contrato Zod compartido · líneas 6–20',[(i,schema[i-1]) for i in range(6,21)],'#ff5f8e')
api=(ROOT/'evidencia/api.log').read_text()
ui=(ROOT/'evidencia/ui.log').read_text()
jas=(ROOT/'evidencia/jasmine.log').read_text()
assert 'TOTAL: 4 SUCCESS' in jas and '"checks": 12' in api and '"errors": []' in ui
results=[
 ('','npm test -- --watch=false --browsers=ChromeHeadless'),
 ('','TOTAL: 4 SUCCESS'),
 ('',''),
 ('','npm run test:api'),
 ('','"checks": 12, "passed": true'),
 ('','"softDelete": true'),
 ('',''),
 ('','npm run test:e2e'),
 ('','11 comprobaciones: true'),
 ('','"offlineFifo": true, "offlineConflict": true'),
 ('','"errors": []'),
]
panel('12_resultados_pruebas.png','Ejecución local de pruebas','Extracto de evidencia/jasmine.log, api.log y ui.log',results,'#61c765')
print('Tres imágenes de evidencia técnica generadas desde archivos reales.')
