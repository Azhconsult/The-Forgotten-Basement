"""C10. Build from the body, side and dorsal landmarks in migration/art/c10.
Run forge.py -- kin [Tauren|Troll|Demon|Stag|Shark|Aether] from Blender.
"""
definitions_only=True
exec(compile((folder/'scout.py').read_text(),'scout.py','exec'),globals())
gold='ffb633'
bone='ffe1ac'
hide='75371f'
hues={
    # skin, crest, ground width / height / depth, head size
    'Tauren':('b26233','54281f',1.36,1.13,1.18,.92),
    'Troll':('71b6a9','b51b42',1.03,1.12,1.,1.04),
    'Demon':('a054be','452443',.99,1.01,1.,1.02),
    'Stag':('cf7340','582522',.94,1.04,.98,1.0),
    'Shark':('586c9b','243254',1.16,.98,1.12,1.1),
    'Aether':('89bfff','5447ee',.92,1.,.95,1.04)
}

def crystal(s,p,r,c='53dfff'):
    s.frame(p)
    s.rings(c,[(-r,.001,.001,0,0,.32),(0,.62*r,.62*r),(.23*r,.51*r,.51*r,0,0,1.4),(r,.001,.001)],5)
    s.frame()

def hoop(s,p,r=.061):
    s.tube(gold,[V(p)+V((r*cos(t*tau/16),r*sin(t*tau/16),0)) for t in range(17)],.021,7)

# Individual equipment colourways keep the C10 red scarf and leather trim.
livery={
    'Demon': ('5b2943','ffad5c','ff3d49'),
    'Aether':('373783','ffcd55','60fbff'),
    'Shark': ('355571','efac63','63edf6'),
    'Troll': ('824637','ec9741','5ef7b6'),
    'Tauren':('853722','ed983b','63ded3'),
    'Stag':  ('516436','e9a43c','98f256')
}

def inlay(s,p,r,c,tilt=I):
    for radius,z,color in [(r,0,'49212a'),(.88*r,.012,'ffc558'),(.57*r,.026,c)]:
        block(s,color,V(p)+tilt@V((0,0,z)),(radius,radius,.019),.34,tilt@rot(0,0,pi/4),8,5)

def streak(s,c,path,width=.026):
    s.tube(c,path,[.004]+[width]*(len(path)-2)+[.002],6)

def cheek(s,k,kind):
    c={'Aether':'92ffff','Demon':'7e2857','Troll':'2e6c6d'}[kind]
    for j in range(2):
        x=.214+j*.036
        streak(s,c,[(k*(x-.077),-.089-j*.049,.338),(k*x,-.065-j*.057,.305-j*.032),(k*(x+.077),-.031-j*.056,.236-j*.045)],.017)

def crest(s,k,kind,f):
    E,T=s.egg,s.tube
    if kind=='Aether':
        # Tapered cyan flecks on the swept violet flame.
        for j in range(2):
            h=.235-.114*j
            streak(s,'7effff',[(k*.278,h-.005,.205),(k*.384,h+.026,.085),(k*.464,h+.161,-.12),(k*.509,h+.267,-.216)],.024)
        T('70dfff',[(k*.317,.059,.002),(k*.484,.105,.043),(k*.655,.237,-.006)],[.083,.076,.002],9,.55,Y)
        E('64fbff',(k*.427,-.097,.1),(.038,.063,.029),rot(0,0,-k*.38))
        if f:
            T(gold,[(0,.254,.369),(k*.195,.244,.382),(k*.303,.244,.299),(k*.406,.327,.164)],[.02,.024,.021,.005])
        else:
            hair(s,'524bda',[(k*.1,.347,.151),(k*.164,.49,.011),(k*.135,.605,-.142),(k*.218,.725,-.237)],.119)
    elif kind=='Demon':
        T('ffc773',[(k*.431,.417,.044),(k*.455,.447,.035)],[.151,.146],12)
        T('a8503e',[(k*.487,.574,-.001),(k*.478,.595,-.008)],[.112,.105],11)
        streak(s,'ffcca1',[(k*.426,.465,.17),(k*.449,.536,.133),(k*.43,.636,.066),(k*.359,.756,-.012)])
        streak(s,'954064',[(k*.069,.342,.335),(k*.186,.317,.404),(k*.288,.204,.347),(k*.345,.073,.225)])
        if f:
            T('532248',[(k*.226,.27,.25),(k*.35,.114,.211),(k*.34,-.13,.14),(k*.29,-.263,.188)],[.054,.088,.05,.004],9)
        else:
            hair(s,'632649',[(k*.078,.337,.036),(k*.126,.462,-.16),(k*.236,.521,-.39),(k*.347,.525,-.523)])
    else:
        E('ffcf61',(k*.51,-.066,.084),(.035,.035,.037))
        streak(s,'f74055',[(k*.311,.24,.207),(k*.371,.108,.237),(k*.37,-.115,.247),(k*.355,-.292,.253)])
        if not f:
            T('db9337',[(k*.18,-.21,.39),(k*.191,-.197,.401)],[.068,.068],9)

def shoulder(s,k,kind):
    coat,trim,gem=livery[kind]
    T,E=s.tube,s.egg
    # Plate lip and a shallow raised ridge above the gold rim.
    T('ffcd78',[(k*-.169,.099,.149),(0,.132,.209),(k*.168,.102,.155)],[.003,.022,.003])
    inlay(s,(0,.055,.24),.052,gem)
    if kind in ('Demon','Tauren'):
        for j in range(2):
            T('ffd394',[(k*(.079+.088*j),.135,-.011),(k*(.129+.091*j),.238-j*.052,-.05),(k*(.183+.099*j),.313-.052*j,-.129)],[.068,.052,.003],8)
    if kind=='Stag':
        for j in range(3):
            T(['9fba54','ceb94b','789b46'][j],[(k*.05,.112,-.01),(k*.196,.134,-.156+j*.14),(k*.32,.187,-.23+.149*j)],[.057,.096,.003],7,.41,Z)
    if kind=='Shark':
        T('7c9dd1',[(k*.122,.059,-.012),(k*.244,.148,-.088),(k*.3,.181,-.253)],[.117,.076,.006],8,.56,Z)
    if kind=='Aether':
        for j in range(2):
            T('7796ff' if j else '42eeff',[(k*.094,.136,-.13+.122*j),(k*.171,.183,-.115+.124*j),(k*(.27-.057*j),.351-j*.038,-.18+.115*j)],[.063,.089,.001],5,.76,Z)

def kit(s,kind,f,skin):
    E,T,B=s.egg,s.tube,s.band
    magic=kind=='Aether'
    hoof=kind in ('Stag','Tauren')
    coat,edge,gem=livery[kind]
    # Layered brigandine, brass-edged split tabard and red neckerchief.
    s.joint('Tunic',(0,1.14,0))
    def split(p,a,j):
        if j<2:p.y+=.16*abs(cos(a))**10
        return p
    s.rings(coat,[(.704,.478,.318,0,0,.44),(.755,.47,.322),(.972,.36,.25),(1.13,.345,.27),(1.47,.45,.297),(1.60,.36,.21)],28,split)
    s.rings(edge,[(.713,.48,.326),(.757,.47,.328)],28,split)
    for k in sides:
        T('532322',[(k*.323,1.42,.19),(k*.158,1.26,.272),(-k*.194,1.03,.256)],.084,8,.28,Y)
        E(gold,(k*.179,1.28,.302),(.029,.029,.022))
    B('492123',(0,1.015,0),.418,.312,.176,24)
    block(s,edge,(0,1.01,.336),(.141,.116,.043),.43)
    block(s,'512423',(0,1.01,.374),(.089,.065,.018),.45)
    block(s,gem,(0,1.01,.395),(.046,.046,.017),.5,rot(0,0,.785))
    s.joint('Scarf',(0,1.62,0))
    def peak(p,t,j):
        p.y+=(.235 if j<=2 else .081)*abs(sin(t))
        return p
    s.rings('ef4820',[(1.31,.514,.36,0,0,.48),(1.36,.541,.389),(1.47,.501,.396,0,0,1.35),(1.56,.453,.35,0,0,.62),(1.648,.455,.36),(1.712,.38,.32)],32,peak)
    inlay(s,(0,1.462,.398),.071,gem)
    for k in sides:
        streak(s,'ff9842',[(k*.019,1.42,.4),(k*.182,1.463,.371),(k*.369,1.568,.261),(k*.49,1.606,.1)],.014)
    s.joint('Tails',(0,1.615,-.321))
    for k in [0,1]:
        T('db3717',[(-.123,1.61,-.3),(-.21,1.528,-.523),(-.346+k*.24,1.45-k*.132,-.791),(-.447+k*.22,1.31-k*.2,-.946+k*.04)],[.083,.165,.124,.006],10,.24,X)
    for k in sides:
        if not magic and kind!='Shark':
            s.joint('Boot'+str(k),(k*.19,.865,0))
            T('382337',[(k*.163,.82,0),(k*.234,.651,0),(k*.295,.396,0)],[.129,.176,.162],12)
            s.frame((k*.303,.152,.0),rot(0,k*.18))
            B(hide,(0,.184,-.034),.176,.192,.33)
            B(coat,(0,.29,-.026),.216,.217,.151,R=rot(0,0,k*.062))
            B(edge,(0,.239,-.026),.222,.223,.037)
            B('462628',(0,.124,-.026),.196,.212,.1)
            block(s,skin if not hoof else 'b16b43',(0,.01,0),(.171,.145,.207),.72)
            for x in (-1,1) if hoof else (-1,0,1):
                if hoof:
                    block(s,'50302b',(x*.101,-.048,.084),(.094,.101,.21),.55,rot(0,x*.066))
                else:
                    E(skin,(x*.126,-.046,.134),(.095,.106,.133))
                    T(bone,[(x*.126,-.045,.211),(x*.137,-.068,.26),(x*.15,-.128,.311)],[.057,.042,.005])
        s.joint('Arm'+str(k),(k*.403,1.454,0))
        T(skin,[(k*.458,1.417,0),(k*.566,1.194,.021),(k*.647,.932,.118)],[.171,.158,.146],14)
        s.frame((k*.483,1.398,0),rot(-.084,0,k*.438))
        B('49272c',(0,.026,0),.223,.235,.275)
        s.rings(coat,[(-.048,.248,.251),(.0,.25,.256,0,0,1.2),(.153,.202,.195),(.225,.123,.131)],16)
        B(edge,(0,-.013,0),.254,.26,.042)
        for x in [-.11,.11]:
            E(gold,(x,.068,.204),(.027,.027,.02))
        shoulder(s,k,kind)
        s.frame((k*.641,.985,.124),rot(-.28,0,k*.177))
        B(coat,(0,.073,0),.207,.21,.206)
        for y in [-.009,.145]:B(edge,(0,y,0),.217,.219,.045)
        inlay(s,(0,.067,.213),.047,gem)
        block(s,skin,(0,-.122,0),(.171,.166,.178),.72)
        E(skin,(-k*.119,-.113,.121),(.087,.091,.092))
        for x in [-.066,.046]:
            E(skin,(x,-.178,.132),(.069,.081,.046))
        h=V((k*.14,-.132,.075))
        a=unit((k*.79,-.41,.63)); guard=unit((k*.49,.97,.011))
        T('462528',[h-.24*a,h+.043*a],.041)
        T(gold,[h-.134*guard,h,h+.134*guard],[.026,.052,.026])
        T('afffff' if magic else 'e3ecfe',[h+.01*a,h+.115*a,h+.33*a,h+.512*a+guard*.048],[.068,.105,.065,.003],4,.31,guard,[.48,1.,1.22,1.45])

def eyes(s,k,f,kind,z=.352,y=0,x=.147):
    glow=kind=='Aether'
    R=rot(-.35 if kind=='Shark' else 0,k*(.66 if kind=='Shark' else .28),k*(.35 if not f else .25))
    p=V((k*x,y,z))
    s.egg('301725',p,(.113,.068,.032),R,12,8)
    s.egg('d2ffff' if glow else 'ffdf37',p+V((k*.006,-.006,.019)),(.09,.046,.024),R,12,8)
    if not glow:
        s.egg('2a1419',p+V((-k*.004,-.007,.048)),(.022,.045,.009),R)
    block(s,'371327' if not glow else '5144b9',p+V((k*.005,.054,.007)),(.13,.027 if f else .038,.036),.62,R,9,6)
    if f:
        s.tube('271423',[p+V((k*.085,.039,-.014)),p+V((k*.123,.053,-.024)),p+V((k*.159,.098,-.041))],[.03,.018,.002])

def ear(s,k,skin,span=.7,rise=.133):
    for c,d,w in [(skin,0,.144),('a34e49',.063,.09)]:
        s.tube(c,[(k*.28,-.055,d),(k*.446,.018,d+.023),(k*(span-.028*d*18),rise,d+.047)],[.055,w,.006],10,.49,Y)

def hair(s,c,path,width=.13):
    s.tube(c,path,[width*.69,width,width*.74,.004],10,.83,Y,[.63,1.17,1.03,.69])

def beasts(s,kind,f,skin,mane):
    bull=kind=='Tauren'
    E,T=s.egg,s.tube
    if f:mane='ffcc84'
    block(s,skin,(0,0,0),(.377,.357,.351),.78)
    for k in sides:
        ear(s,k,skin,.668,.038 if bull else .233)
        eyes(s,k,f,kind,.32,.001,.178)
        for j in range(3):
            y=.238-.162*j
            hair(s,mane,[(k*.154,y,-.149),(k*.331,y-.03,-.214),(k*.456,y-.185,-.239),(k*.537,y-.221,-.256)],.17)
        if bull:
            T(bone,[(k*.259,.206,.026),(k*.475,.27,.055),(k*.563,.431,.058),(k*.507,.591,.049),(k*.382,.714,.043)],[.157,.143,.1,.049,.004],12,1,None,[.42,.83,1.14,1.33,1.6])
            T('d48437',[(k*.506,.292,.056),(k*.539,.337,.058)],[.143,.134],12)
            T('ad6a48',[(k*.561,.39,.057),(k*.566,.41,.057)],[.121,.119],11)
            T('ac6631',[(k*.385,.219,.03),(k*.439,.244,.042)],.164,12)
        else:
            def tine(coords,r):
                T('f8b776' if f else 'db8a50',[(k*x,y,-.039-.212*(y-.244)) for x,y in coords],r,9)
            tine([(.179,.235),(.372,.415),(.647,.463),(.777,.645),(.751,.802)],[.107,.087,.07,.044,.005])
            tine([(.392,.423),(.486,.621),(.445,.783),(.282,.905)],[.075,.063,.042,.003])
            tine([(.468,.583),(.594,.695),(.603,.825)],[.051,.033,.004])
            tine([(.344,.395),(.227,.515),(.214,.646)],[.063,.043,.005])
            for j in range(2):
                E('ffda94',(k*(.276-.035*j),-.086-.056*j,.251),(.025,.02,.025))
            T('ffce68',[(k*.237,.303,-.05),(k*.264,.33,-.055)],[.106,.102],9)
            T('699649',[(k*.352,.176,.022),(k*.489,.289,.004),(k*.62,.305,.005)],[.03,.076,.002],8,.47,Y)
        if f or bull:
            T(mane,[(k*.266,.091,.15),(k*.353,-.129,.163),(k*.356,-.315,.138),(k*.392,-.522,.17)],[.09,.106,.078,.004],10)
            E(gold,(k*.361,-.333,.145),(.084,.058,.086))
            if f:hoop(s,(k*.464,-.135,.098))
        hair(s,mane,[(0,.281,.158),(k*.139,.339,.251),(k*.279,.239,.23),(k*.36,.12,.199)],.114)
        streak(s,'fff3b7' if f else 'ab5730',[(k*.033,.328,.247),(k*.134,.402,.311),(k*.216,.328,.315),(k*.304,.236,.234)])
    for j in [-1,0,1]:
        hair(s,mane,[(.14*j,.248,-.148),(j*.209,.091,-.321),(j*.245,-.173,-.401),(j*.307,-.417+.09*abs(j),-.416)],.192)
    hair(s,mane,[(.086,.195,.16),(0,.344,.12),(-.094,.461,.015),(-.195,.479,-.131)])
    if bull and not f:hair(s,mane,[(0,-.161,.126),(0,-.267,.241),(0,-.406,.24),(0,-.506,.213)],.145)
    E('ffb565',(0,-.144,.362),(.25 if bull else .161,.148,.182),n=16,m=9)
    E('f3b472',(0,-.211,.395),(.181 if bull else .124,.087,.117))
    T(ink,[(-.134,-.204,.484),(0,-.231,.51),(.134,-.204,.484)],.014)
    if bull:
        for k in sides:
            E('482221',(k*.108,-.113,.512),(.048,.033,.019),rot(0,k*.41,k*.32))
        if not f:hoop(s,(0,-.208,.556),.098)
    else:
        E('3a1c20',(0,-.101,.531),(.089,.052,.04))
        E('f5cda9',(-.024,-.082,.564),(.028,.009,.007))
        if f:
            for j in range(6):
                E(mane,(-.331+.044*(-1)**j,-.08-.102*j,.211),(.104-.01*j,.101,.075),rot(0,0,(-1)**j*.51))
            E('de4324',(-.358,-.64,.225),(.061,.041,.067))
def shark(s,f,c):
    E,T=s.egg,s.tube
    E(c,(0,.014,-.038),(.47,.415,.513),n=18,m=12)
    s.joint('Jaw',(0,1.94,.04))
    s.frame((0,2.035,0),rot(-.299))
    E('ffdda2',(0,-.121,.178),(.444,.247,.47),n=20,m=12)
    # Smile and two rows of triangular teeth follow the curvature of the jaw.
    E('471626',(0,-.135,.35),(.396,.137 if not f else .071,.315),n=24,m=10)
    s.key='Head'
    E(c,(0,.075,.22),(.451,.231,.5),n=20,m=12)
    for k in sides:
        for j in range(1 if f else 4):
            a=.624 if f else .125+j*.236
            x=k*.383*sin(a); z=.355+.307*cos(a)
            y=(-.125 if f else -.099)+.066*a
            T('fff4cc',[(x,y,z+.016),(x*.95,y-.081,z+.021)],[.053,.004],6,.36,X)
            if not f:
                s.key='Jaw'
                T('ffedbc',[(x,-.252+.081*a,z-.052),(x*.97,-.167+.061*a,z-.009)],[.046,.003],6,.31,X)
                s.key='Head'
        eyes(s,k,f,'Shark',.556,.16,.256)
        E('352331',(k*.125,.004,.682),(.028,.014,.028))
        for j in range(3):
            T('843a43',[(k*.401,.068,.254-.08*j),(k*(.453+j*.006),-.033,.203-.08*j),(k*.412,-.147,.226-.08*j)],[.004,.024,.004])
        T(c,[(k*.289,.03,-.104),(k*.47,-.011,-.18),(k*.617,-.151,-.295),(k*.714,-.313,-.365)],[.138,.165,.103,.005],10,.71,Y)
        for j in range(3):
            E('9eadd0',(k*(.365+.044*j),.051-.043*j,-.16),(.025,.022,.028))
        streak(s,'b7c8e6',[(k*.105,.334,.212),(k*.255,.265,.247),(k*.392,.15,.252)],.018)
        if f:hoop(s,(k*.573,-.227,-.149))
    T(c,[(0,.287,-.061),(0,.475,-.17),(0,.601,-.31),(0,.744,-.557)],[.243,.199,.127,.006],14,.54,Z)
    for k in sides:
        streak(s,'acbedd',[(k*.122,.375,-.052),(k*.093,.482,-.129),(k*.072,.585,-.212),(k*.017,.719,-.471)],.026)
    tide_tail(s,c)

def tide_tail(s,c):
    # One continuous tapered belly painted around the spine. Blend the
    # adjacent controls even for the tips of the paired caudal fins.
    for i in range(8):
        s.joint("Wave"+str(i),(0,.22,-.32*i))
    s.key='Wave0'
    E,T=s.egg,s.tube
    first=len(s.v)
    s.rings(c,[(.084,.247,.231,-.124),(.226,.353,.331,-.068),(.652,.333,.295),(.918,.386,.283)],20)
    # Pale ventral scutes wrap under the belt and narrow into the bend.
    for j in range(5):
        y=.189+.109*j
        E('705548',(0,y,.211+.071*j/4),(.205+.012*j,.103,.071))
        E('e9c791',(0,y+.016,.223+.071*j/4),(.198+.012*j,.102,.069),n=14,m=8)
    n=24
    start=len(s.v)
    for j in range(29):
        t=j/28
        rad=.33*(1-t**1.45)+.058
        high=.915*rad
        bend=.48*t**3-.17*sin(t*pi)
        y=high+.012+.094*t**4
        for i in range(n):
            angle=tau*i/n
            underside=cos(angle)<-.24
            base='efd9ac' if underside else ('9baed4' if cos(angle)<.06 else c)
            color=.67 if j in (5,10,15,20,25) and underside else 1.
            s.vert((bend+rad*sin(angle),y+high*cos(angle),-t*1.94),base,color)
    s.stitch(start,n,29)
    for j in range(4):
        t=.19+j*.165
        x=.48*t**3-.17*sin(t*pi)
        high=.915*(.33*(1-t**1.45)+.058)
        y=2*high+.01
        T('324876',[(x,y-.063,-t*1.94),(x+.015,y+.096,-t*1.94-.085),(x+.063,y+.157,-t*1.94-.19)],[.105,.075,.002],9,.41,Z)
        for k in sides:
            for a in range(2):
                E('8dade0',(x+k*(high*.84-.03*a),y-high*.32+.022*a,-t*1.94-.067*a),(.039,.032,.049))
    for k in sides:
        T(c,[(.41,.148,-1.826),(.51,.196,-1.994),(.55+.165*k,.249,-2.116),(.604+.381*k,.402+.088*k,-2.305)],[.093,.138,.125,.006],12,.51,Z)
        T('8ec6e2',[(.5,.257,-1.93),(.559+.142*k,.327,-2.085),(.613+.347*k,.395+.082*k,-2.268)],[.026,.046,.006])
    s.undulation=range(first,len(s.v))
    s.bones['Wave0'][1].clear()

def swim(key,t):
    if key.startswith("Wave"):
        i=int(key[4:])
        u=i/7
        phase=t-6.1*u
        return (.36*u**.72*sin(phase),.034*u*u*sin(phase-.9),.056*u*cos(phase)),rot(0,.35*u*cos(phase))
    if key=='Root':return (0,0,0),I
    if key.startswith('Arm'):
        k=-1 if '-' in key else 1
        return (0,.021*cos(t*2),0),rot(-.39-.16*k*cos(t),.1*sin(t),k*.12)
    return (.066*sin(t),.021*cos(t*2),.016*sin(t)),rot(.018*sin(t*2),.102*sin(t),-.073*sin(t))

def wings(s,k):
    s.joint('Wing'+str(k),(k*.279,1.48,-.256))
    t=s.tube
    def p(x,y):return (k*x,y,-.294-.33*(x-.3))
    # Closed, scalloped membrane panels. Each rib carries its own highlight.
    wrist=p(.843,1.957)
    edges=[(.403,1.181),(.74,.923),(1.159,.853),(1.424,.69)]
    for j in range(3):
        a,b=edges[j:j+2]
        mid=p((a[0]+b[0])*.5,(a[1]+b[1])*.5+.169)
        start=len(s.v)
        for z in [-.034,.034]:
            for v in [wrist,p(*a),mid,p(*b)]:
                s.vert(V(v)+V((0,0,z)),'ce3455',.64 if v==wrist else 1.21)
        s.f.extend(tuple(start+i for i in tri) for tri in [(0,1,2),(0,2,3),(4,5,6),(4,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
        t('51203f',[wrist,p(*a)],[.062,.037])
        t('eb9254',[p(*a),p(a[0]+.021,a[1]-.098)],[.04,.002])
        for z in [-.049,.049]:
            offset=V((0,0,z))
            t('ff6c53',[V(p(*a))+offset,V(mid)+offset,V(p(*b))+offset],[.005,.014,.005],6)
    for z in [-.084,.084]:
        v=V(wrist)+V((0,0,z))
        s.egg(gold,v,(.085,.087,.038))
        s.egg('f8294b',v+V((0,0,z*.39)),(.048,.053,.025))

    # Fill the bows under both curved leading spars.
    for rim in [(p(.267,1.423),p(.585,1.843),wrist,p(*edges[0])),
                (wrist,p(1.165,1.791),p(1.379,1.379),p(*edges[-1]))]:
        start=len(s.v)
        for z in [-.023,.023]:
            for v in rim:s.vert(V(v)+V((0,0,z)),'942648')
        for face in [(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            s.f.append(tuple(start+i for i in face))
    t('512341',[p(.267,1.423),p(.585,1.843),wrist,p(1.165,1.791),p(1.379,1.379),p(*edges[-1])],[.13,.089,.092,.073,.064,.008],11)
    t('eb936a',[wrist,p(.8,2.053),p(.846,2.177)],[.077,.063,.002])

def people(s,kind,f,skin,c):
    E,T=s.egg,s.tube
    troll=kind=='Troll'
    demon=kind=='Demon'
    magic=kind=='Aether'
    block(s,skin,(0,-.013,0),(.368,.364,.35),.76)
    E(c,(0,.127,-.112),(.401,.356,.385),n=14,m=9)
    for k in sides:
        eyes(s,k,f,kind)
        ear(s,k,skin,.796 if troll else .638,.196 if troll else .128)
        cheek(s,k,kind)
        crest(s,k,kind,f)
        if not magic:hoop(s,(k*.448,-.137,.085))
        if demon:
            T('e88960',[(k*.202,.232,.144),(k*.358,.359,.081),(k*.494,.513,.018),(k*.462,.648,-.018),(k*.317,.803,-.047)],[.154,.159,.119,.078,.006],12,1,None,[.36,.74,1.,1.24,1.44])
            T('963c37',[(k*.33,.338,.098),(k*.358,.366,.083)],[.169,.167],12)
        if troll:
            # Bone cuffs on tusks and long drooping ears.
            T(skin,[(k*.413,.017,-.011),(k*.697,.143,.028),(k*.869,.207,.04),(k*.99,.09,-.082)],[.085,.102,.064,.002],11,.55,Y)
            hoop(s,(k*.71,.052,.066),.084)
            T('338982',[(k*.039,.098,.353),(k*.176,.148,.348),(k*.323,.189,.246)],[.031,.066,.028])
            T(c,[(k*.285,.215,.187),(k*.354,.04,.18),(k*.351,-.21,.213),(k*.379,-.524,.219)],[.087,.075,.062,.007],10)
            E(gold,(k*.369,-.399,.216),(.045,.044,.048))
            tip=.367 if f else .462
            T('ffe6b4',[(k*.134,-.238,.331),(k*.211,-.214,.475),(k*.311,-.094,.497),(k*tip,.178 if not f else .096,.37)],[.065,.083,.061,.003],12)
            T('c88130',[(k*.211,-.216,.478),(k*.238,-.191,.493)],[.089,.087],12)
            T(skin,[(k*.152,-.116,.245),(k*.209,-.199,.263),(k*.285,-.291,.159)],[.097,.105,.04])
        if magic:
            for j in range(3):
                y=.262-.124*j
                hair(s,'5669ff' if j==0 else c,[(k*.094,y,.133),(k*.312,y+.031,.064),(k*.454,y+.155,-.178),(k*.516,y+.289,-.25)],.141)
            if f:
                hair(s,'5550d7',[(k*.312,.271,.096),(k*.366,.017,.155),(k*.292,-.182,.223),(k*.377,-.371,.206)],.087)
        if f or demon:
            hair(s,c,[(k*.027,.366,.237),(k*.19,.282,.312),(k*.311,.164,.254),(k*.363,.02,.203)],.106)
        for j in range(3):
            y=.328-.143*j
            hair(s,c,[(k*.046,y,-.234),(k*.237,y,-.321),(k*.369,y-.112,-.326),(k*.49,y-.086,-.39)],.137)
    if troll:
        T('52a89b',[(0,.122,.311),(0,-.013,.435),(0,-.095,.558),(0,-.221 if not f else -.176,.627 if not f else .586)],[.079,.104,.111,.056],14)
        for k in sides:
            E('265055',(k*.069,-.138,.608 if not f else .579),(.023,.029,.017))
        # Flame-shaped dorsal crest.
        for j in range(5):
            z=.18-j*.112
            h=(.47 if f else .76)-.038*j
            T(c,[(0,.223,z),(0,.401,z-.051),(0,h-.108,z-.124),(0,h,z-.295)],[.147,.157,.106,.005],12,.91,X)
            streak(s,'ff6241',[(0,.39,z+.078),(0,h-.163,z+.011),(0,h-.047,z-.16)],.027)
    if not f and not magic:
        hair(s,c,[(0,-.225,.154),(0,-.312,.226),(0,-.379,.223),(0,-.427,.16)],.089)
    T('502344' if not magic else '4444b1',[(-.121,-.181,.312),(.01,-.19,.33),(.118,-.166,.315)],.016,6)
    if not troll:
        for i in [-1,0,1]:
            hair(s,'3aa2fc' if magic else c,[(i*.068,.239,.279),(i*.138,.394,.071),(i*.17,.5,-.172),(i*.181,.6,-.38)],.145)
    if magic and f:
        block(s,gold,(0,.232,.354),(.114,.112,.036),.38,rot(0,0,.785))
        block(s,'793aff',(0,.231,.387),(.067,.067,.028),.34,rot(0,0,.785))
    if demon:
        inlay(s,(0,.193,.342),.063,'ff4253')
    if f:
        E(gold if troll else '9c304d',(0,.404,-.292),(.223,.171,.152))
        s.joint('Pony',(0,2.361,-.424))
        s.frame((0,2.035,0),rot(-.299))
        for j in range(-2,3):
            T(c,[(0,.356,-.219),(.126*j,.51,-.463),(.181*j,.441,-.652),(.202*j,.176,-.76),(.239*j,-.076,-.817),(.244*j,-.071,-1.01)],[.078,.135,.141,.129,.072,.005],10,.91,X)
        for k in sides:
            accent={'Troll':'f94c54','Aether':'63eaff','Demon':'9c426c'}[kind]
            streak(s,accent,[(0,.492,-.391),(k*.123,.642,-.487),(k*.197,.562,-.669),(k*.194,.294,-.863)],.029)
    if demon:
        for k in sides:wings(s,k)
    if magic:
        s.joint('Crown',(0,2.405,0))
        crystal(s,(-.31,2.766,-.213),.133)
        crystal(s,(.398,2.493,.062),.082,'65aaff')
        s.joint('Mist',(0,.754,0))
        for j in range(3):
            T(['4c38e1','5485ff','54caff'][j],[(0,.876,0),(.167*cos(j*2.1),.622,.154*sin(j*2.1)),(-.094,.364,.13),(.214,.121,-.094)],[.238,.141,.1,.006],10)
        for i in [0,pi]:
            spiral=[(.4*sin(i+j*.53),.722-j*.046,.31*cos(i+j*.53)) for j in range(12)]
            T('64edff',spiral,[.015+.022*sin(pi*j/11) for j in range(12)],6,.61,Y)
        for j in range(7):
            a=tau*j/7
            crystal(s,(.403*sin(a),.404+.149*sin(2*a),.291*cos(a)),.141 if j%2 else .081,'5ccaff' if j%2 else '9164ff')

def forge_kin(kind,f):
    skin,mane,w,h,d,head_size=hues[kind]
    s=Skin(kind+('F' if f else ''))
    kit(s,kind,f,skin)
    s.joint('Head',(0,1.712,0))
    s.frame((0,2.035,0),rot(-.299))
    if kind in ('Tauren','Stag'): beasts(s,kind,f,skin,mane)
    elif kind=='Shark': shark(s,f,skin)
    else: people(s,kind,f,skin,mane)
    from tailoring import detail
    detail(s,kind,f)
    if f:
        w*=.758 if kind in ('Tauren','Troll','Shark','Demon') else .834; h*=.966; d*=.884; head_size*=.916
    def shape(p,part):
        if part in ('Head','Pony','Crown','Jaw'):
            creep=.205 if kind=='Troll' else 0
            return V((p.x*head_size,(p.y-1.712)*head_size+1.712*h-creep*.34,p.z*head_size+creep))
        if kind=='Troll' and part.startswith('Arm'):
            return V((p.x*w*1.07,1.48*h+(p.y-1.48)*(1.26 if f else 1.65),p.z*d+.076))
        return V((p.x*w,p.y*h,p.z*d))
    inv=C.inverted()
    for part,(pivot,ids) in s.bones.items():
        s.bones[part]=(shape(pivot,part),ids)
        for i in ids:s.v[i]=C@shape(inv@s.v[i],part)
    def cycle(key,t):
        b=.028*(1-cos(2*t))
        if key.startswith('Wing'):
            return (0,b,0),rot(.09*sin(t),(.27*sin(t)+.15)*(-1 if '-' in key else 1))
        if kind=='Shark':return swim(key,t)
        if kind=='Aether' and key!='Root':
            return (0,.061*sin(t),0),rot(.058*sin(t),.27*sin(t) if key=='Mist' else .06*sin(t),.08*cos(t))
        if kind=='Troll' and key.startswith('Arm'):
            return (0,b,0),rot(-.44*(-1 if '-' in key else 1)*sin(t),.114*sin(t),.07*cos(t))
        return motion(key,t)
    write(s,cycle)

for kind in hues:
    if 'kin' in sys.argv and set(hues).intersection(sys.argv) and kind not in sys.argv:continue
    for f in (False,True):forge_kin(kind,f)
