# Poly Haven (CC0) varliklarini assets/polyhaven/ altina indirir: python3 tools/polyhaven_indir.py Sofa_01 wall_clock ...
import json,sys,urllib.request,os
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'shorts-atolyesi/1.0'}),timeout=60).read()
for a in sys.argv[1:]:
    f=json.loads(get(f'https://api.polyhaven.com/files/{a}'))
    if 'gltf' in f:
        g=f['gltf']['1k']['gltf']; os.makedirs(a,exist_ok=True)
        open(f'{a}/{a}.gltf','wb').write(get(g['url']))
        for rel,inc in g.get('include',{}).items():
            p=os.path.join(a,rel); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(get(inc['url']))
        print('model',a)
    else:
        os.makedirs(a,exist_ok=True)
        for m in ['Diffuse','nor_gl','Rough']:
            if m in f and '1k' in f[m]:
                u=f[m]['1k'].get('jpg',f[m]['1k'].get('png'))['url']; open(f'{a}/{a}_{m}.jpg','wb').write(get(u))
        print('tex',a)
