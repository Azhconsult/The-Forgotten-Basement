"""C09 character construction, in metres. Front and side landmarks from
migration/art/c09/masters/{1,3,5,7,9}.webp. One skinned surface per outfit."""
ink='281816'
sides=(-1,1)
def block(s,c,p,r,curve=.61,R=I,n=14,m=9):
    # Rounded quadrangular sections, including the flat plane of the face.
    def soft(pt,t,j):
        return V(tuple(math.copysign(abs(q/r[i])**curve*r[i],q) for i,q in enumerate(pt)))
    s.egg(c,p,r,R,n,m,.20,soft)

def build(kind,female=False):
    dead=kind=='Undead'
    s=Skin(kind+("F" if female else ""))
    E,T,B=s.egg,s.tube,s.band
    skin={'Undead':'c5be96','Elf':'ffba71','Orc':'a5aa48','Goblin':'bec954'}.get(kind,'ffbc78')
    coat='8c5336' if dead else 'edc88d'
    sleeve={'Undead':'785344','Orc':'50553b','Elf':'45645a','Goblin':'516141'}.get(kind,'636b4e')
    leather='87482a'; trim='aa612f'; red='ce4424'
    s.joint('Tunic',(0,1.14,0))
    def hem(p,t,j):
        if j==0:
            p.y+=.045*(1-abs(sin(t)))**8
            if dead: p.y-=.12*(1+cos(10*t+.7))*(.22+.78*abs(cos(t)))
        return p
    s.rings(coat,[(.86 if dead else .777,.395 if dead else .446,.28 if dead else .338),(.89,.39,.286),(1.05,.34,.25),(1.36,.41,.285),(1.57,.376,.219),(1.64,.18,.16)],32,None if dead else hem)
    if dead:
        s.rings('e1bb82',[(.78,.469,.358),(.88,.404,.304),(1.02,.36,.25)],32,hem)
        T('e5c28c',[(-.28,1.05,.145),(-.11,1.15,.269),(.17,1.34,.274),(.32,1.52,.194)],.148,10,.23,Y)
    B('67321e',(0,1.04,0),.398,.31,.173,26)
    block(s,'4a251b',(0,1.035,.311),(.153,.126,.055),.46)
    block(s,'ffb728',(0,1.04,.351),(.132,.103,.04),.43)
    block(s,'66371d',(0,1.042,.388),(.078,.055,.014),.48)
    if not dead:
        for k in sides:
            block(s,'c57c37',(k*.212,1.04,.267),(.079,.071,.036),.52,rot(0,k*.46))
    s.joint('Scarf',(0,1.62,0))
    # Cut the bib into a V on both sides, with an ochre lit fold.
    def point(p,t,j):
        p.y+=(.235 if j<=2 else .082)*abs(sin(t))
        return p
    s.rings(red,[(1.32,.529,.36,0,0,.54),(1.362,.561,.38,0,0,.95),(1.49,.491,.384,0,0,1.25),(1.574,.456,.354,0,0,.56),(1.654,.454,.355),(1.714,.398,.303)],32,point)
    s.joint('Tails',(0,1.615,-.321))
    if dead:
        T('b23621',[(0,1.66,-.304),(-.012,1.52,-.4),(.018,1.23,-.453),(.055,.988,-.49)],[.139,.201,.16,.012],10,.24,X)
        T(red,[(.035,1.63,-.32),(.11,1.44,-.414),(.236,1.18,-.483)],[.084,.145,.009],9,.23,X)
    else:
        T(red,[(-.16,1.65,-.28),(-.246,1.575,-.435),(-.286,1.55,-.623),(-.335,1.498,-.83),(-.39,1.409,-.887)],[.084,.18,.151,.093,.003],10,.27,X)
    for k in sides:
        s.joint('Boot'+str(k),(k*.19,.865,0))
        T('483233',[(k*.164,.822,0),(k*.237,.668,0),(k*.291,.426,0)],[.123,.173,.162],14)
        s.frame((k*.307,.127,.026),rot(0,k*.20,k*.02))
        block(s,'522719',(0,-.061,.053),(.222,.062,.28),.48)
        block(s,leather,(0,.043,.048),(.217,.136,.278),.69)
        B(leather,(0,.168,-.016),.171,.184,.284)
        B(trim,(0,.269,-.021),.211,.216,.185,R=rot(0,0,k*.085))
        s.joint('Arm'+str(k),(k*.396,1.47,0))
        T(skin,[(k*.453,1.39,0),(k*.575,1.19,.022),(k*.631,1.008,.109)],[.171,.161,.152],14)
        s.frame((k*.476,1.391,.005),rot(-.08,0,k*.495))
        B(sleeve,(0,0,0),.192,.21,.376)
        if dead:
            B('573325',(0,-.077,0),.207,.212,.118)
            s.rings('bc9670',[(-.033,.247,.241),(.018,.255,.25,0,0,1.4),(.061,.244,.24),(.22,.15,.16),(.256,.061,.055)],18)
            B('f2cf98',(0,.017,0),.258,.256,.052)
            for x in [-.114,.114]:
                E('734528',(x,.079,.208),(.027,.027,.02))
            B('ccad85',(0,-.165,0),.189,.206,.068)
        if kind=='Orc':
            B('504834',(0,.09,0),.245,.24,.254)
            B('88603c',(0,.012,0),.25,.25,.056)
        s.frame((k*.64,.986,.128),rot(-.293,0,k*.177))
        B(trim,(0,.075,0),.211,.211,.195)
        block(s,leather,(0,-.114,0),(.194,.176,.189),.72)
        E('904c28',(-k*.122,-.116,.122),(.084,.1,.103))
        # Broad silver throwing blade, brass bolster, leather grip.
        h=V((k*.127,-.09,.135))
        a=unit((k*.85,.27,.54)); edge=unit((-k*.34,.97,.125))
        T('4a2820',[h-.27*a,h+.04*a],.041)
        T('e69a27',[h-.14*edge,h,h+.14*edge],[.031,.048,.031],8)
        T('f4e3c9',[h+.019*a,h+.07*a,h+.32*a,h+.49*a+edge*.025],[.074,.095,.082,.003],4,.31,edge,[.56,1,1.12,1.5])
    head(s,dead,skin,female)
    # Allometry in authored Y-up space, including the attachment pivots.
    if female or kind in ('Orc','Elf','Goblin','Undead'):
        width,height,depth,head_scale={
            'Rogue':(1.,1.,1.,1.),'Orc':(1.19,1.05,1.11,1.12),'Elf':(.90,1.04,.93,.97),
            'Goblin':(.81,.79,.87,.96),'Undead':(.94,1.,.96,.98)}[kind]
        if female:
            width*=.87; depth*=.94; height*=.946; head_scale*=.96
        def shape(p,part):
            if part in ('Head','Pony'):
                return V((p.x*head_scale,(p.y-1.712)*head_scale+1.712*height,p.z*head_scale))
            if part.startswith('Arm') and kind=='Orc':
                return V((p.x*(1.06 if female else 1.25),1.48*height+(p.y-1.48)*(1.02 if female else 1.18),p.z*1.18))
            return V((p.x*width,p.y*height,p.z*depth))
        for key,(pivot,ids) in s.bones.items():
            s.bones[key]=(shape(pivot,key),ids)
            for i in ids:
                s.v[i]=C@shape(C.inverted()@s.v[i],key)
    write(s,motion)

def head(s,dead,skin,female=False):
    E,T=s.egg,s.tube
    kind=s.name.removesuffix("F")
    s.joint('Head',(0,1.712,0))
    s.frame((0,1.992,0),rot(-.31))
    block(s,skin,(0,.009,.05),(.359,.337,.327),.78,n=32,m=20)
    block(s,'bb8058' if female and dead else '442725',(0,.112,-.096),(.408,.365,.36),.79,n=24,m=16)
    for k in sides:
        if kind in ('Elf','Orc','Goblin'):
            span,tip,inner={'Elf':(.69,.149,'dd7d42'),'Orc':(.527,.163,'737338'),
                            'Goblin':(.794,.139,'859234')}[kind]
            # Raised rim and recessed coloured inner fold, visible in profile.
            T(skin,[(k*.294,-.106,.02),(k*.406,-.069,.015),
                    (k*(.406+span)*.5,.043,-.021),(k*span,tip,-.095)],
                    [.08,.146,.1,.004],12,.51,Y)
            T(inner,[(k*.351,-.089,.094),(k*.41,-.059,.091),
                    (k*(.398+span)*.5,.043,.031),(k*span*.935,tip*.85,-.057)],
                    [.027,.073,.042,.002],9,.22,Y)
        else:
            E(skin,(k*.361,-.075,.045),(.094,.112,.075),n=14,m=10)
            E('97835b' if dead else 'e78146',(k*.381,-.072,.106),(.048,.059,.02))
        # The C09 face has two narrow ink marks and no mouth or nose.
        if dead:
            block(s,ink,(k*.13,-.033,.354),(.084,.106,.019),.78,rot(0,k*.27,0))
            block(s,'fff12b',(k*.13,-.033,.372),(.056,.076,.015),.75,rot(0,k*.27,0))
        else:
            block(s,ink,(k*.13,-.03,.36),(.037,.082,.015),.85,rot(0,k*.27,0))
        block(s,ink,(k*.151,.058,.36),(.101,.034,.026),.39,rot(0,k*.31,k*.351))
    if kind=='Orc':
        for k in sides:
            T('ffe5ad',[(k*.18,-.247,.249),(k*.19,-.194,.309),(k*.184,-.117,.342)],[.06,.046,.006],10)
    if kind=='Goblin':
        T(ink,[(-.095,-.182,.327),(.015,-.19,.338),(.133,-.188,.32)],.013,7)
        T('fff1c1',[(.085,-.184,.337),(.085,-.148,.35),(.078,-.118,.357)],[.045,.027,.005],8)
    if dead:
        for base,a,b in [((-.235,-.144,.309),(.124,-.047,.042),(.009,.054,.005)),((.163,.237,.305),(-.041,-.137,.064),(.05,-.012,-.01))]:
            p=V(base); d=V(a); cross=V(b)
            T('614437',[p,p+d],.012,7)
            for u in [.22,.69]:
                T('614437',[p+u*d-cross*.5,p+u*d+cross*.5],.011,7)
    if female:
        pony(s,kind)
        return
    # Sculpted swept locks. Keep each stroke broad near the part and curl the tip.
    main={'Undead':'513937','Goblin':'633c2c','Orc':'442625','Elf':'643a2b'}.get(kind,'713e2e')
    def lock(pts,widths,c=main,axis=Y,depth=.68):
        T(c,pts,widths,12,depth,axis,[.62]+[1.13]*(len(pts)-2)+[.74])
    for k in sides:
        lock([(k*.215,.313,.144),(k*.31,.205,.164),(k*.326,.098,.195),(k*.312,-.02,.204),(k*.295,-.115,.2)],[.092,.106,.066,.048,.005],'482921',X)
        for j in range(2 if kind in ('Rogue','Undead') else 1):
            h=.208-j*.127
            lock([(k*.236,h+.086,.01),(k*.355,h,.034),(k*.463,h-.018,.07),(k*(.55-j*.041),h+.052,.054)],[.119,.135,.086,.005],'593225',Y,.96)
        for j in range(3):
            h=.355-.148*j
            lock([(k*.024,h+.039,-.244),(k*.22,h,-.285),(k*.379,h-.018,-.22),(k*(.478-.026*j),h+.067,-.138)],[.126,.165,.102,.006],main,Y,.89)
    # Split the crown into overlapping arcs, including the rear view.
    lock([(.192,.33,-.234),(.094,.316,-.42),(-.055,.231,-.503),(-.186,.16,-.475),(-.253,.161,-.413)],[.122,.145,.143,.078,.006],main)
    lock([(-.036,.397,-.206),(-.112,.372,-.364),(-.278,.311,-.382),(-.42,.335,-.288)],[.138,.118,.089,.004],main)
    lock([(-.18,.283,-.143),(-.068,.428,-.119),(.122,.503,-.121),(.304,.599,-.084)],[.174,.158,.092,.008],main,Y,1.2)
    lock([(.156,.292,.01),(.052,.447,.086),(-.068,.526,.104),(-.204,.59,.057)],[.148,.142,.094,.003],main,Y,1.36)
    lock([(.104,.307,.183),(-.074,.401,.214),(-.265,.388,.18),(-.419,.505,.129)],[.143,.156,.132,.007],main,Y,1.04)
    if kind=='Orc':
        for k in sides:
            lock([(k*.021,.233,.234),(k*.143,.364,.336),(k*.321,.403,.256),(k*.466,.52,.132)],[.053,.14,.123,.007],main)
        lock([(.19,.328,.315),(.107,.412,.322),(-.082,.475,.275),(-.312,.577,.198)],[.078,.119,.132,.003],'5a362a')
        return
    if kind in ('Elf','Goblin'):
        lock([(.297,.189,.156),(.218,.342,.254),(.038,.39,.322),(-.198,.271,.336),(-.396,.263,.236),(-.549,.399,.172)],[.08,.136,.154,.132,.095,.005],main)
        if kind=='Elf':
            lock([(.147,.334,.244),(.053,.32,.377),(-.038,.232,.397),(-.159,.162,.384),(-.28,.157,.335)],[.086,.092,.073,.038,.002],main)
            lock([(.20,.298,.128),(.334,.245,.201),(.419,.153,.104),(.399,.013,.043)],[.11,.104,.074,.004],main)
        else:
            lock([(.21,.328,.207),(.132,.285,.37),(.055,.218,.384),(.02,.127,.398)],[.112,.1,.077,.003],main)
            lock([(-.09,.371,.244),(-.246,.258,.306),(-.318,.199,.297),(-.326,.054,.25)],[.112,.081,.057,.003],main)
        return
    lock([(0,.318,.15),(.18,.334,.254),(.322,.265,.257),(.393,.222,.187),(.508,.306,.108)],[.104,.118,.112,.074,.005],main)
    lock([(.13,.317,.231),(.06,.333,.339),(-.026,.298,.381),(-.118,.21,.392),(-.23,.154,.354),(-.338,.186,.305)],[.082,.124,.119,.097,.06,.003],main,Y,.77)
    if dead:
        lock([(.166,.339,.252),(.028,.335,.411),(-.104,.255,.438),(-.257,.16,.399),(-.39,.191,.275)],[.094,.126,.118,.086,.004],'55403d')
        lock([(.111,.293,.123),(.285,.336,.258),(.438,.309,.203),(.532,.172,.12)],[.131,.144,.097,.012],'52362f')
        lock([(-.137,.33,.083),(-.346,.277,.243),(-.441,.183,.21),(-.538,.049,.119),(-.599,.033,.048)],[.094,.14,.121,.058,.004])
        return
    lock([(.028,.387,.221),(-.106,.358,.32),(-.252,.281,.335),(-.372,.237,.274),(-.535,.274,.221),(-.6,.367,.191)],[.084,.126,.135,.105,.06,.004],main)

def pony(s,kind):
    # C09 plates 2/4/6/8/10. Tie pivots separately from the fringe.
    hair={'Rogue':'6e3924','Undead':'ffdfa6','Goblin':'512d29','Orc':'512127','Elf':'763e28'}[kind]
    tie='ffb132' if kind in ('Elf','Rogue','Undead') else 'db4825'
    T=s.tube
    T(hair,[(.18,.21,.23),(.07,.328,.307),(-.079,.282,.374),(-.25,.182,.345),(-.4,.175,.256),(-.492,.237,.139)],[.122,.141,.129,.114,.079,.006],12,.89,Y)
    T(hair,[(.041,.258,.205),(.242,.303,.251),(.347,.165,.191),(.386,.0,.184),(.392,-.142,.214),(.317,-.266,.256)],[.123,.125,.089,.059,.046,.006],12,.83,X)
    T(hair,[(-.277,.18,.232),(-.354,.08,.189),(-.373,-.053,.183),(-.329,-.185,.173)],[.085,.054,.04,.004],10)
    for k in sides:
        T(hair,[(k*.318,.069,.119),(k*.308,.28,-.04),(k*.21,.362,-.199),(0,.373,-.323)],[.093,.138,.14,.121],12)
        if kind=='Goblin':
            T('ffc745',[(k*.438+.053*cos(j*tau/14),-.159+.056*sin(j*tau/14),.09) for j in range(15)],.016,6)
    s.egg(tie,(0,.382,-.329),(.157,.162,.148))
    s.joint("Pony",(0,2.25,-.43))
    s.frame((0,1.992,0),rot(-.31))
    for k in [-1,0,1]:
        T(hair,[(0,.4,-.342),(k*.129,.505,-.506),(k*.201,.373,-.708),(k*.193,.113,-.785),(k*.238,-.04,-.846),(k*.285,.009,-.933)],[.115,.145,.158,.121,.064,.005],12,.88,X)
    T(hair,[(0,.437,-.44),(-.052,.608,-.599),(-.167,.531,-.726),(-.241,.449,-.793)],[.143,.106,.081,.002],11)

def motion(key,t):
    b=.028*(1-cos(2*t))
    if key.startswith('Boot'):
        phase=t+(pi if '-' in key else 0)
        # Plant through the backward swing. The low point moves from
        # heel to toe, with clearance only on the forward recovery.
        angle=.535*sin(phase)
        lift=.148*max(0,-cos(phase))**2
        sole=max(0,(.31 if angle>0 else .19)*abs(sin(angle))-.84*(1-cos(angle)))
        return (0,sole+lift,-.026*sin(phase)),rot(angle)
    if key.startswith('Arm'):
        k=-1 if '-' in key else 1
        return (0,b,0),rot(-.59*k*sin(t),.075*sin(t),k*.045*cos(2*t))
    if key=='Pony':return (0,b,0),rot(.12*sin(t*2+.38),.22*sin(t-.7),0)
    if key=='Tails':return (0,b,0),rot(-.27+.18*cos(2*t),.25*sin(t))
    if key=='Root':return (0,0,0),I
    return (0,b,0),rot(0,.1*sin(t) if key!='Head' else .035*sin(t),.037*sin(t))
if not globals().get("definitions_only"):
    for character in ('Rogue','Undead','Elf','Orc','Goblin'):
        if 'women' in sys.argv:
            build(character,True)
        elif not (character=='Rogue' and 'keep-human' in sys.argv):
            build(character)
