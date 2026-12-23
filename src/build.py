import base64
r=lambda p:open(p).read()
js=r('app.js').replace('@@VS@@',r('vs.glsl').strip()).replace('@@WORLD@@',r('world.json').strip()).replace('@@ZONES@@',r('zones.json')).replace('@@IMG@@',base64.b64encode(open('p.jpg','rb').read()).decode())
open('../index.html','w').write(r('src.html').replace('@@JS@@',js))
