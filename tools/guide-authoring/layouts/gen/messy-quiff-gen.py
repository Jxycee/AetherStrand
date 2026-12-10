# Messy-quiff fork generator: forward-15 layout -> undercut-messy-quiff.json
import json,sys
src='tools/guide-authoring/layouts/undercut-swept-10-forward.json'  # forked from pass 15 (b8d7132); run from the worktree root
dst='tools/guide-authoring/layouts/undercut-messy-quiff.json'
s=json.load(open(src)); A=json.loads(sys.argv[1]) if len(sys.argv)>1 else {}
s['out']='../../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffWip.json'
s['presetId']='undercutMessyQuiffWip-01'; s['displayName']='Undercut messy quiff (forked from forward sweep pass 15)'
# "name" writes a separate layout + preset (e.g. mq07), so the frozen mq-06 files are never overwritten.
NAME=A.get('name')
if NAME:
    dst=f'tools/guide-authoring/layouts/undercut-messy-quiff-{NAME}.json'
    s['out']=f'../../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiff{NAME[0].upper()+NAME[1:]}Wip.json'
    s['presetId']=f'undercutMessyQuiffWip-{NAME}'; s['displayName']=f'Undercut messy quiff ({NAME})'
# Foundation stack (AET-59): "core" sets lockStage.body.core; "frontMid"+"frontScale" narrow the front families'
# mid widths (mid*scale clamped to [lo,hi], root capped at the new mid, tip kept); "taperStart" moves their width knot.
if 'core' in A: s['lockStage']={'body':{'core':A['core']}}
def W(root,mid,tip,hi=None):
    if 'frontMid' not in A: return [root,mid,tip]
    lo,hi=A['frontMid'][0],hi or A['frontMid'][1]; nm=round(min(hi,max(lo,mid*A.get('frontScale',1.0))),4)
    return [round(min(root,nm),4),nm,tip]
TS={'taperStart':A['taperStart']} if 'taperStart' in A else {}
# Tip-row breakup (mq-07): "vj" replaces the two-step odd/even root stagger with an uneven one (VS * vj in v), "lj"
# scales the length jitter, "pj" the pitch jitter, so neighbouring tips stop lining up in rows. Omitted = mq-06.
VS=[0,.62,.27,1,.12,.81,.43,.95,.18,.7,.33,.88,.52]
stag=lambda i,alt: round(VS[i%13]*A['vj'],4) if 'vj' in A else (alt if i%2 else 0)
Lj=lambda i: (1+(L[i%13]-1)*A['lj']) if 'lj' in A else L[i%13]
pj=A.get('pj',1)
# mq-09: "sx" = -1 mirrors the front sweep toward -x (viewer-left on the front camera): the fringe is mirrored whole
# (root u, heading x, turn), and under/crest/mid keep their symmetric fan but flip their sweep bias. "bdir" lays the
# hairline base locks along the sweep instead of straight up (x is toward the sweep side, plus a small fan).
SX=A.get('sx')
sx=lambda x: -x if SX==-1 else x
# mq-11: "asy" weights crest and mid length and height toward low u (viewer-left on the front camera):
# x (1 + asy * w), w = +1 at u 0.3 .. -1 at u 0.7. "qxc" clamps the crest heading x to +-qxc (edge locks stop leaving
# the head sideways). Crest/mid tips: "qtipk"/"mtipk" shape, "qwt"/"mwt" tip width, "qtaper"/"mtaper" taperStart,
# "qwhi"/"mwhi" lift the frontMid width cap, "mw" mid width. Fringe jitter: "fpj" pitch, "ftj" turn (default 6*pj, 6).
AS=lambda u: (1+A['asy']*max(-1,min(1,(0.5-u)/0.2))) if 'asy' in A else 1
clampx=lambda x: max(-A['qxc'],min(A['qxc'],x)) if 'qxc' in A else x
# mq-12: "qturn"/"mturn" set the crest/mid base turn (mirrored by sx, like the fringe), "qtj"/"mtj" their turn jitter
# (default 10+8j / 8+6j); "qeL" scales length and height of the outer 2 crest locks on each side so they round over
# the temples. Omitted = mq-11.
# uasy (mq-19, opt-in): under length/height scale like AS(u); true uses asy, a number is its own strength.
AU=lambda u: (1+(A['asy'] if A['uasy'] is True else A['uasy'])*max(-1,min(1,(0.5-u)/0.2))) if A.get('uasy') else 1
QE=lambda i: A['qeL'] if 'qeL' in A and (i<2 or i>=A.get('nq',13)-2) else 1
# mq-13: "qL" is a per-crest-lock length scale (list by crest index, e.g. to rein in single locks that spill past a
# temple); "bst" staggers each hairline base lock's length and height by +-bst/2 (VS pattern) so the base row stops
# reading as one flat bar. Omitted = mq-12.
QL=lambda i: A['qL'][i] if 'qL' in A else 1
BS=lambda i,k: 1+A['bst']*(VS[(i+k)%13]-0.5)
def tipk(shape,taper):
    o={}
    if taper in A: o['taperStart']=A[taper]
    else: o.update(TS)
    if shape in A: o['tip']=A[shape]
    return o
s['description']='Hand-authored guide layout against the messy-quiff 4-view reference: forward fringe that overhangs the brow, shingled mid-crown waves into a full forward crest, wide asymmetric dome over a clean fade and V-tapered back. Forked from undercut-swept-10-forward (pass 15). Authored with tools/guide-authoring.'
J=[-1,.8,-.6,1,-.8,.6,-.4,.9,-1,.7,-.5,.8,-.9]   # deterministic messy jitter
L=[1,.92,1.06,.95,1.08,.94,1.03,.9,1.05,.96,1.02,.93,1]
bias=A.get('bias',0.25)
# dpeak (mq-19, opt-in): moves the dome's peak from t = 0.5 to t = dpeak (t = 0 is the +X / viewer-left end).
DP=lambda t: (t*0.5/A['dpeak'] if t<A['dpeak'] else 0.5+0.5*(t-A['dpeak'])/(1-A['dpeak'])) if 'dpeak' in A else t
# dlo2 (mq-19, opt-in): [low at t = 0 (+X), low at t = 1 (-X)] instead of one dlo, so one end of the dome stays high.
DLO=lambda t,lo: (A['dlo2'][0] if DP(t)<0.5 else A['dlo2'][1]) if 'dlo2' in A else lo
dome=lambda t,lo=A.get('dlo',1.0): DLO(t,lo)+(1-DLO(t,lo))*(1-(2*DP(t)-1)**2)
r3=lambda x:round(x,4)
locks=[]
# fringe: few chunky clumps sweeping diagonally across the brow toward +x; the sweep side lifts and opens
nf=A.get('nf',7)
FJ=[-1,.7,-.4,.9,-.7,.5,-.2,.8,-.9]
# mq-08: "fu" places each fringe root by hand (pairs set close so they read as one fuller wave), "fl" scales each
# length, "fts" fans the heading (left edge turns toward -u, right toward +u) against the brow's pull to the centre,
# "fpi" sets each fringe lock's base pitch (jitter still added), "fstr" sets fringe strands, "fwhi" lets the fringe mid width exceed the frontMid cap. Omitted = mq-07.
for i in range(nf):
    t=i/(nf-1);u=A['fu'][i] if 'fu' in A else A.get('fu0',0.35)+A.get('fspan',0.30)*t;j=FJ[i%9]
    if SX==-1: u=1-u
    locks.append({"id":f"fringe_{i}","zone":"fringe","root":{"u":round(u,4),"v":A['fvl'][i] if 'fvl' in A else A.get('fv',0.62)+stag(i,0.025)},
      "dir":[round(sx((sx(u)-sx(0.5))*A.get('fspread',0.6)+A.get('fbias',0.85)),3),0,1],
      "length":round(A.get('flen',0.2)*(1-A.get('fshort',0.25)*t)*(1+0.06*A.get('lj',1)*j)*(A['fl'][i] if 'fl' in A else 1),3),
      "height":[A.get('froot',0.008),A.get('fmid',0.034),round(A.get('ftip',0.02)+A.get('flift',0.02)*t,4)],"release":A['frl'][i] if 'frl' in A else A.get('frel',0.65),
      "tipPitch":round((A['fpi'][i] if 'fpi' in A else A.get('fp',-10)+A.get('fpl',28)*t)+(A['fpj'] if 'fpj' in A else 6*pj)*j,1),"turn":round(sx(A.get('fturn',16)+(A['fts']*(2*t-1) if 'fts' in A else 0)+A.get('ftj',6)*j),1),"layer":A['flay'][i] if 'flay' in A else 3 if i%2 else 2,
      "width":W(0.06,A.get("fw",0.12),A.get("fwt",0.012),A.get("fwhi")),**({'taperStart':A['ftaper']} if 'ftaper' in A else TS),"tip":A.get("ftipk","blunt"),"thickness":0.6,"strands":A['fstrL'][i] if 'fstrL' in A else A.get("fstr",2)})
# hairline base: short, under the fringe, hides the roots
# nb (mq-20, opt-in): base-row lock count (0 drops the row). Omitted = 11.
nb=A.get('nb',11)
for i in range(nb):
    t=i/10 if nb==11 else (i/(nb-1) if nb>1 else 0.5);u=0.36+0.28*t
    locks.append({"id":f"base_{i}","zone":"fringe","root":{"u":round(u,4),"v":0.48 if i%2==0 else 0.5},
      "dir":[round(sx(A['bdir'][0])+(t-0.5)*A['bdir'][3],3),A['bdir'][1],A['bdir'][2]] if 'bdir' in A else [round((t-0.5)*0.9+0.5,3),1,0.25],"length":r3(A.get('blen',0.1)*BS(i,0)) if 'bst' in A else A.get('blen',0.1),"height":[0.005,r3(0.01*BS(i,3)),r3(0.012*BS(i,3))] if 'bst' in A else [0.005,0.01,0.012],"release":1,
      "layer":1,"width":[A['bw'][0],A['bw'][1],0] if 'bw' in A else W(0.055,0.09,0),**({'taperStart':A['btaper']} if 'btaper' in A else TS),"thickness":0.3})
# under-layer between fringe and crest
for i in range(10):
    t=i/9;u=0.34+0.32*t;j=J[i]
    locks.append({"id":f"under_{i}","zone":"fringe","root":{"u":round(u,4),"v":A.get('uv',0.71)+stag(i,0.02)},
      "dir":[round((u-0.5)*1.5+sx(A.get('ubias',bias)),3),0,1],"length":round(A.get('ulen',0.19)*Lj(i)*(A['uL'][i] if 'uL' in A else 1)*AU(u),3),
      "height":[0.01,r3(A.get('umid',0.034)*dome(t)*AU(u)),r3(A.get('utip',0.03)*dome(t)*AU(u))],"release":A['urlL'][i] if 'urlL' in A else A.get('urel',0.55),"tipPitch":round(A.get('up',0)+10*pj*j,1),
      "turn":round(8+6*j,1),"layer":3,"width":W(0.05,0.08,0),**TS,"thickness":0.6,"strands":2})
# crest: full forward dome, tips curl forward/down
nq=A.get('nq',13)
for i in range(nq):
    t=i/(nq-1);u=0.30+0.40*t;j=J[i%13]
    locks.append({"id":f"crest_{i}","zone":"fringe","root":{"u":round(u,4),"v":0.79+stag(i,0.015)},
      "dir":[round(clampx((u-0.5)*A.get('qspread',2.2)+sx(A.get('qbias',bias))),3),0,1],"length":round(A.get('qlen',0.26)*Lj(i)*AS(u)*QE(i)*QL(i),3),
      "height":[0.012,r3(A.get('qmid',0.046)*dome(t)*AS(u)*QE(i)),r3(A.get('qtip',0.042)*dome(t)*AS(u)*QE(i))],"release":A.get('qrel',0.6),
      "tipPitch":round(A.get("qp",-4)-A.get("qedge",0)*(2*t-1)**2+A.get("qpj",12)*min(j,A.get("qjcap",1.0)),1),"turn":round(sx(A['qturn'])+A.get('qtj',8)*j if 'qturn' in A else 10+8*j,1),"layer":4,
      "width":W(0.05,A.get('qw',0.08),A.get('qwt',0),A.get('qwhi')),**tipk('qtipk','qtaper'),"thickness":0.6,"strands":2})
# mid-crown shingle row
for i in range(7):
    t=i/6;u=0.32+0.36*t;j=J[i]
    locks.append({"id":f"mid_{i}","zone":"top","root":{"u":round(u,4),"v":0.865+(round(VS[(i+5)%13]*A['vj'],4) if 'vj' in A else 0)},
      "dir":[round((u-0.5)*1.4+sx(A.get('mbias',bias)),3),0,1],"length":round(A.get('mlen',0.25)*Lj(i)*AS(u),3),
      "height":[0.012,r3(A.get('mmid',0.038)*dome(t)*AS(u)),r3(A.get('mtip',0.044)*dome(t)*AS(u))],"release":0.7,"tipPitch":round(A.get('mp',6)+8*pj*j,1),
      "turn":round(sx(A['mturn'])+A.get('mtj',6)*j if 'mturn' in A else 8+6*j,1),"layer":4,"width":W(0.06,A.get('mw',0.085),A.get('mwt',0),A.get('mwhi')),**tipk('mtipk','mtaper'),"thickness":0.6,"strands":2})
nfl=A.get('nfl',4)
# mq-15: "flRs" is a per-lock length scale for the right flares (list by flare index) to tuck a single stray wing
# without thinning the rest of the corner tuft. Omitted = mq-14.
FR=lambda side,i: A['flRs'][i] if side>0 and 'flRs' in A else 1  # flLs (mq-20, opt-in): the same for the left flares
FL=lambda side,i: A['flLs'][i] if side<0 and 'flLs' in A else 1
for side in (-1,1):
    for i in range(nfl):
        t=i/max(1,nfl-1);u=0.5+side*(0.19+0.03*t);j=J[(i+(side>0)*5)%13]
        locks.append({"id":f"flare{'L' if side<0 else 'R'}_{i}","zone":"side","root":{"u":round(u,4),"v":round(0.72+0.08*t,4)},
          "dir":[side*1.0,-0.15,round(0.7-0.5*t,3)],"length":round(A.get('fllen',0.15)*(A.get('flrs',1.15) if side>0 else 1)*(1+0.08*j)*FR(side,i)*FL(side,i),3),
          "height":[0.01,A.get('flmid',0.03),A.get('fltip',0.04)],"release":0.55,"tipPitch":round(A.get('flp',14)+8*j,1),
          "turn":round(side*8*j,1),"layer":4,"width":[0.04,A.get('flw',0.05),0],"thickness":0.5,"strands":2})
# mq-17: head-frame flick profiles (authorGuides LockSpec.profile: [s, elevation deg] over the free arc) replace
# tipPitch. "qprof"/"uprof" give one profile for every crest/under lock; "qprofe"/"uprofe" lower each knot after the
# first by that many degrees * (2t-1)^2, so the outer locks curl up less; "fprof" is a per-fringe-lock profile list
# (by fringe index, null keeps tipPitch). "fth" sets fringe thickness; "cw" defaults.curvatureWeight; "bsl" sets
# lockGuides.blendSameLayer. Omitted = mq-16.
# qprofa (mq-18, opt-in): [low-u side, high-u side] scales of the crest edge roll-off, so one side keeps its height.
def prof(l,p,t,edge,side=(1,1)):
    l.pop('tipPitch',None); e=edge*(side[0] if t<0.5 else side[1])
    l['profile']=[[k[0],round(k[1]-(e*(2*t-1)**2 if n else 0),1)] for n,k in enumerate(p)]
for l in locks:
    fam,i=l['id'].rsplit('_',1);i=int(i)
    if fam=='crest' and 'qedgeTip' in A and (i<2 or i>=nq-2): l['tip']=A['qedgeTip'][0]; l['width'][2]=A['qedgeTip'][1]
    if fam=='crest' and 'qprof' in A: prof(l,A['qprof'],i/(nq-1),A.get('qprofe',0),A.get('qprofa',(1,1)))
    if fam=='under' and 'uprof' in A: prof(l,A['uprof'],i/9,A.get('uprofe',0))
    if fam=='fringe':
        if 'fprof' in A and A['fprof'][i]: prof(l,A['fprof'][i],0,0)
        if 'fth' in A: l['thickness']=A['fth']
keep=[l for l in s['locks'] if l['id'].startswith('crown_')]
for k,l in enumerate(keep):
    l['height'][2]=A.get('ctip',0.018); l['tipPitch']=round(A.get('cp',15)+A.get('cpj',0)*J[k],1); l['release']=A.get('crel',0.8)
s['locks']=locks+keep
if 'ctl' in A: s['defaults']['controls']=A['ctl']
if 'cw' in A: s['defaults']['curvatureWeight']=A['cw']
if 'bsl' in A: s['lockGuides']={**s.get('lockGuides',{}),'blendSameLayer':A['bsl']}
# blj (mq-20, opt-in): deterministic +-blj length jitter on the back and backLow rows, so the back hem is not one line.
BJ=[.35,-1,.7,-.45,1,-.2,-.85,.55,-.6,.9]
for r in s['rows']:
    if 'blj' in A and r['idPrefix'] in ('back','backLow'):
        k=0 if r['idPrefix']=='back' else 4
        r['lengthScale']=[round(1+A['blj']*BJ[(n+k)%10],4) for n in range(r['count'])]
    if r['idPrefix']=='top':
        r['length']=A.get('tlen',0.25); r['height']=[[0.012,0.03,0.036]]*2; r['tipPitch']=A.get('tp',12); r['release']=0.75
# mq-18: "fade" authors the layout's own barber-fade contour as a scalpFieldsPatch (authorGuides), instead of inheriting
# the base preset's length grid. Contours are periodic knot lists [[u, v], ...] over u in [0, 1] (u 0 = back centre,
# 0.25 / 0.75 = ears, 0.5 = face), linear between knots. On every grid node (u = x / width, v = y / (height - 1)) below
# "main" (where the base's long hair takes over) and outside the "keep" u-ranges (forehead), the length is:
#   "skin" (below scalpFadeStart) up to the "zero" contour, then a smoothstep from "start" to "full" over "band" above it,
#   then held at "hold" (under ribbonStyle.fadeCardKeepStart, so no fade caps root there) up to "main".
# "mask" sets follicleMask nodes [[x, y, value], ...]. "ap" is an appearancePatch. Omitted = no patch (mq-02..mq-17).
if 'fade' in A:
    import math,os
    F=A['fade']; base=json.load(open(os.path.join(os.path.dirname(dst),s['basePreset'])))['scalpFields']
    Wd,Ht=base['width'],base['height']
    # fade.grid (mq-20, opt-in): [W, H] resamples every base grid first. W must be a multiple of the base width and
    # H - 1 of the base height - 1, so the bilinear fields are reproduced exactly and only the new fade contour differs.
    GR=None
    if 'grid' in F:
        W2,H2=F['grid']; assert W2%Wd==0 and (H2-1)%(Ht-1)==0,'fade.grid must refine the base grid'
        def up(g):
            o=[]
            for y in range(H2):
                fy=y*(Ht-1)/(H2-1);y0=min(Ht-1,int(fy));y1=min(Ht-1,y0+1);ty=fy-y0
                for x in range(W2):
                    fx=x*Wd/W2;x0=int(fx)%Wd;x1=(x0+1)%Wd;tx=fx-int(fx)
                    a,b,c,d=g[y0*Wd+x0],g[y0*Wd+x1],g[y1*Wd+x0],g[y1*Wd+x1]
                    o.append((a+(b-a)*tx)+((c+(d-c)*tx)-(a+(b-a)*tx))*ty)
            return o
        GR={k:up(base[k]) for k in ('flowX','flowY','length','lift','clumpDensity','follicleMask')}
        base={**base,**GR}; Wd,Ht=W2,H2
    def knot(k,u):
        k=sorted(k); u%=1; ext=[[k[-1][0]-1,k[-1][1]]]+k+[[k[0][0]+1,k[0][1]]]
        for (u0,v0),(u1,v1) in zip(ext,ext[1:]):
            if u0<=u<=u1: return v0+(v1-v0)*((u-u0)/(u1-u0) if u1>u0 else 0)
    sm=lambda t: (lambda c: c*c*(3-2*c))(max(0.0,min(1.0,t)))
    length=list(base['length']); mask=list(base['follicleMask'])
    for y in range(Ht):
        for x in range(Wd):
            u,v=x/Wd,y/(Ht-1)
            if v>=knot(F['main'],u) or any(lo<=u<=hi for lo,hi in F.get('keep',[])): continue
            z=knot(F['zero'],u)
            L=F['skin'] if v<=z else min(F['hold'],F['start']+(F['full']-F['start'])*sm((v-z)/knot(F['band'],u)))
            length[y*Wd+x]=round(L,4)
    # fade.edge (mq-20, opt-in): the scalp hairline outside |u - 0.5| < "edgeSpan" (default 0.14, the forehead) as a knot
    # contour: follicleMask ramps 0 to 1 over "edgeSoft" in v, centred on it. Draws the ear arch, sideburn and temple.
    if 'edge' in F:
        for y in range(Ht):
            for x in range(Wd):
                u,v=x/Wd,y/(Ht-1)
                if abs(u-0.5)>F.get('edgeSpan',0.14): mask[y*Wd+x]=round(sm((v-knot(F['edge'],u))/F.get('edgeSoft',0.06)+0.5),4)
    for x,y,m in F.get('mask',[]): mask[y*Wd+x]=m
    s['scalpFieldsPatch']={**({'width':Wd,'height':Ht,**GR,'follicleMask':mask} if GR else {}),'length':length,**({'follicleMask':mask} if 'mask' in F or 'edge' in F else {})}
if 'ap' in A: s['appearancePatch']=A['ap']
json.dump(s,open(dst,'w'),indent=2); open(dst,'a').write('\n')
