import json
root = '/home/claude/billing-app/'
head = open(root+'src/head.html').read().replace('</style>', '#goodsBox { display: grid; gap: 10px; }\n</style>')
body = open(root+'src/body.html').read()
eng = open(root+'src/engine.js').read()
app = open(root+'src/app.js').read()
app = app.replace('/*LOGOS*/{}', open(root+'src/logos.json').read())
app = app.replace('/*SEALS*/{}', open(root+'src/seals.json').read())
app = app.replace('__FONT_REG__', open(root+'fonts/Carlito-Regular.b64').read().strip()).replace('__FONT_BOLD__', open(root+'fonts/Carlito-Bold.b64').read().strip())
assert '</script>' not in eng and '</script>' not in app and '__FONT' not in app and '/*LOGOS*/' not in app and '/*SEALS*/' not in app
out = head + body + '\n<script>\n' + eng + '\n</script>\n<script>\n' + app + '\n</script>\n</body>\n</html>\n'
open(root+'index.html','w').write(out)
print('built', len(out))
