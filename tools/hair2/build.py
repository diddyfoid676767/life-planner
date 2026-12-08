# 2.120: cuts the hair, beard and moustache parts out of the Quaternius Ultimate Modular Men / Women heads (CC0)
# and puts each in its source head's units (x by half-width, y by height above the head bone, z by half-depth
# around the head's middle); hero.js (HERO_HEADBOX) fits that onto each body's head.
# Steps: 1. put the 21 character GLBs (public/glb/modular_men|modular_women in github.com/trebeljahr/quaternius-showcase)
#    in um/ as men_<Name>.glb / women_<Name>.glb next to extract.html, with vendor/ (web/vendor) and hero/ (web/hero);
#    serve that folder and open extract.html in a browser; save window.RESULT as extract.json.
# 2. python3 build.py extract.json pieces.json   3. node pack.mjs pieces.json web/hero/hair2.glb
import json, sys
R=json.load(open(sys.argv[1]))
def weld(pos, idx):
    key={}; remap=[]; P=[]
    for i in range(len(pos)//3):
        k=(round(pos[i*3],4),round(pos[i*3+1],4),round(pos[i*3+2],4))
        if k not in key: key[k]=len(P); P.append(k)
        remap.append(key[k])
    T=[(remap[idx[t]],remap[idx[t+1]],remap[idx[t+2]]) for t in range(0,len(idx),3)]
    T=[t for t in T if len(set(t))==3]
    return P,T
def comps(P,T):
    par=list(range(len(P)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for a,b,c in T:
        par[f(a)]=f(b); par[f(b)]=f(c)
    G={}
    for t in T: G.setdefault(f(t[0]),[]).append(t)
    return list(G.values())
if __name__=='__main__' and False:
    import sys
    for spec in sys.argv[1:]:
        f,m=spec.split(':'); pr=R['src'][f]['prims'][m]; P,T=weld(pr['pos'],pr['idx'])
        cs=comps(P,T); print(f,m,'verts',len(P),'tris',len(T),'comps',len(cs))
        for c in sorted(cs,key=len,reverse=True)[:30]:
            vs={v for t in c for v in t}; xs=[P[v] for v in vs]
            cen=[round(sum(p[k] for p in xs)/len(xs),3) for k in range(3)]
            mn=[round(min(p[k] for p in xs),3) for k in range(3)]; mx=[round(max(p[k] for p in xs),3) for k in range(3)]
            print('   tris',len(c),'cen',cen,'mn',mn,'mx',mx)

# builds the normalized hair pieces from the extracted Quaternius Ultimate Modular Men/Women heads
SRC = {'men': dict(hx=.107, top=.238, z0=-.105, z1=.132), 'women': dict(hx=.11, top=.231, z0=-.105, z1=.134)}
def cen(P, c):
    vs = {v for t in c for v in t}; xs = [P[v] for v in vs]
    return [sum(p[k] for p in xs) / len(xs) for k in range(3)]
# key: [(file, material, component filter, group)]
low = lambda c: c[1] < .075 and c[2] > 0
PIECES = {
  'shaggy':   [('men_Adventurer', 'Hair', lambda c: not low(c), 0)],
  'b_rugged': [('men_Adventurer', 'Hair', low, 0)],
  'spiky':    [('men_Beach', 'Hair', None, 0)],
  'messy':    [('men_Casual', 'Hair', None, 0)],
  'tail':     [('men_Casual2', 'Hair', None, 0)],
  'flowing':  [('men_King', 'Hair_White', lambda c: not low(c), 0)],
  'b_wizard': [('men_King', 'Hair_White', low, 0)],
  'mohawk':   [('men_Punk', 'Red', lambda c: c[1] > .05, 0), ('men_Punk', 'Red_Dark', None, 1)],
  'swept':    [('men_Suit', 'Hair', None, 0)],
  'b_tache':  [('men_Worker', 'Moustache', None, 0)],
  'sidepart': [('women_Casual', 'Hair_Blond', None, 0)],
  'layered':  [('women_Formal', 'Red', None, 0)],
  'hooded':   [('women_Medieval', 'White', None, 0)],
  'sideshave':[('women_Punk', 'Pink', None, 0)],
  'headband': [('women_SciFi', 'Hair_Black', None, 0)],
  'straight': [('women_Soldier', 'Hair_Brown', None, 0)],
  'bob':      [('women_Witch', 'Hair_Black', None, 0)],
  'shoulder': [('women_Worker', 'DarkBrown', None, 0)],
  'pixie':    [('women_Adventurer', 'Hair_Brown', None, 0)],
}
out = {}
for key, parts in PIECES.items():
    groups = {}
    for f, mat, filt, g in parts:
        S = SRC[f.split('_')[0]]
        pr = R['src'][f]['prims'][mat]; P, T = weld(pr['pos'], pr['idx'])
        keepT = [t for c in comps(P, T) if not filt or filt(cen(P, c)) for t in c]
        used = sorted({v for t in keepT for v in t}); m = {v: i for i, v in enumerate(used)}
        zc, hz = (S['z0'] + S['z1']) / 2, (S['z1'] - S['z0']) / 2
        pos = [round(x, 5) for v in used for x in (P[v][0] / S['hx'], P[v][1] / S['top'], (P[v][2] - zc) / hz)]
        G = groups.setdefault(g, {'pos': [], 'idx': []}); o = len(G['pos']) // 3
        G['pos'] += pos; G['idx'] += [m[v] + o for t in keepT for v in t]
    out[key] = groups
    print(key, {g: (len(G['pos']) // 3, len(G['idx']) // 3) for g, G in groups.items()})
json.dump(out, open(sys.argv[2], 'w'))
