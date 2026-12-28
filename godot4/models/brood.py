"""One room, three original species. Shapes and markings from CEN05, CEN09 and CEN01."""
sides=(-1,1)
idle=((0,0,0),I)
ink='271523'
def eyes(s,k,p,scale=1,blue=False,slant=.38):
    m=rot(-.22,k*.29,-k*slant)
    c=V(p)
    for dz,rx,ry,col in [(0,.143,.098,ink),(.025,.109,.067,'268ade' if blue else 'ff6e08'),(.047,.075,.051,'63ffff' if blue else 'ffdf37'),(.067,.041,.039,'fffadc')]:
        s.egg(col,c+m@Z*(dz*scale),(rx*scale,ry*scale,.049*scale),m,n=12,m=7,shade=.14)

def weaver():
    s=Skin('Weaver'); E,T=s.egg,s.tube
    s.joint('Thorax',(0,.43,.09))
    E('673027',(0,.438,.116),(.428,.284,.436),n=18,m=12)
    s.joint('Silk',(0,.584,-.19))
    core=V((0,.628,-.311))
    E('c3793b',core,(.52,.496,.541),n=26,m=17,shade=.64)
    def shell(a,l):
        q=rot(.29)@V((sin(l)*cos(a),cos(l),sin(l)*sin(a)))
        return core+V((q.x*.522,q.y*.498,q.z*.544))
    for j in range(8):
        a=tau*j/8
        T('ffedb5',[shell(a+.04*sin(l*5),l) for l in [.02,.24,.55,.92,1.27,1.56]],[.012,.015,.017,.016,.012,.002],6)
        for f in [.39,.8,1.2]:
            T('ffe4a0',[shell(a+u*pi/4,f-.10*sin(pi*u)) for u in [0,.24,.5,.76,1]],.013 if f<1 else .009,5)
    E('ffe89b',shell(0,0),(.07,.029,.065))
    for j in range(56):
        a=j*2.39996; l=.48+(j%17)/17*1.28
        E('a55a28' if j%3 else 'efa859',shell(a,l),(.017,.017,.017),n=6,m=4)
    for k in sides:
        for i in range(4):
            anchor=V((k*.246,.44,.28-.176*i))
            knee=V((k*[.57,.745,.779,.677][i],[.64,.718,.715,.628][i],[.439,.163,-.193,-.522][i]))
            tip=V((k*[.689,.928,1.007,.855][i],.012,[.832,.416,-.167,-.695][i]))
            s.joint('Leg%d%s'%(i,'L' if k<0 else 'R'),anchor)
            T('83432a',[anchor,anchor.lerp(knee,.61)+Y*.034,knee],[.107,.127,.091],10,tones=[.46,1.13,.77])
            E('6e3925',knee,(.112,.101,.109),n=10,m=7)
            E('be743b',knee+Y*.041,(.113,.073,.106))
            def shin(u):
                return knee.lerp(tip,u)+V((k*.077,.026,.034))*sin(u*pi)
            T('935028',[shin(i) for i in [0,.14,.36,.65,.88,1]],[.084,.124,.113,.067,.029,.003],10,.92,tones=[.47,1.3,1,.62,.34,.15])
            T('d78e4c',[shin(i)+V((-.034*k,.026,.089)) for i in [.12,.2,.4]],[.009,.033,.004],6)
    s.joint('Mask',(0,.459,.389))
    s.frame((0,.468,.402),rot(-.42))
    E('9c4a24',(0,0,0),(.363,.275,.315),n=17,m=12)
    for k in sides:
        eyes(s,k,(k*.159,.021,.259),1.08)
        T('703420',[(.012*k,.066,.288),(.118*k,.139,.264),(.231*k,.16,.207),(.293*k,.165,.112)],[.02,.049,.048,.012],8)
        E('e09442',(k*.159,.168,.227),(.059,.026,.031))
        E('522025',(k*.125,-.135,.268),(.101,.09,.102))
        T('ffe3a2',[(k*.145,-.143,.297),(k*.158,-.17,.361),(k*.142,-.246,.428),(k*.092,-.302,.44)],[.059,.063,.042,.003],9,tones=[.51,1.1,1.15,.84])
    def cycle(key,t):
        if key.startswith('Leg'):
            u=t+(pi if (int(key[3])+(key[-1]=='L'))%2 else 0)
            side=-1 if key[-1]=='L' else 1
            return (0,.075*max(0,sin(u)),.074*cos(u)),rot(-.16*cos(u),0,side*.138*max(0,sin(u)))
        if key=='Root':return idle
        return (0,.029*sin(2*t),0),rot(.05*sin(t),.056*sin(t))
    write(s,cycle)

def grub():
    s=Skin('Grub'); E,T=s.egg,s.tube
    for j,(z,r,y) in enumerate([(-.60,.208,.206),(-.384,.321,.323),(-.125,.391,.397),(.147,.379,.372),(.418,.323,.32)]):
        s.joint('Ring'+str(j),(0,y,z))
        s.frame((0,y,z))
        E('894638',(0,0,-.009),(r*.995,r*.98,.207),n=16,m=11)
        E('e5b97d' if j!=4 else 'da9962',(0,.014,.028),(r,r,.247),n=18,m=12,shade=.23)
        for k in sides:
            for a,f in [(.73,1), (1.45,.64)]:
                p=V((k*r*sin(a),.014+r*cos(a),.007))
                E('a25c37',p,(.051*f,.027,.059*f),rot(0,0,-k*a))
                E('e79a56',p+V((0,.018,.014)),(.035*f,.023,.036*f),rot(0,0,-k*a))
            E('75342d',(k*r*.695,-y*.79,.04),(.064,.087,.089))
        E('fff3c1',(-.103,r*.91+.024,.081),(.036,.012,.053),rot(.31,0,.33),n=9,m=5)
        if j==4:
            s.frame((0,y,z+.124),rot(-.65))
            for k in sides:
                E('bc7747',(k*.14,.028,.065),(.14,.139,.119))
                eyes(s,k,(k*.137,.034,.151),.82,False,.67)
                E('4e2330',(k*.089,-.077,.193),(.113,.097,.089))
                T('572532',[(k*.126,-.072,.218),(k*.159,-.074,.304),(k*.14,-.146,.372),(k*.064,-.208,.363)],[.072,.089,.056,.003],10,tones=[.56,1.36,.98,.46])
                E('a96965',(k*.156,-.023,.332),(.028,.016,.034))
            E('41212d',(0,-.026,.205),(.093,.076,.112))
    def cycle(key,t):
        if key=='Root':return idle
        i=int(key[-1])
        u=t+(4-i)*.94
        return (0,.066*(.5+.5*cos(u)),.064*sin(u)),rot(.086*cos(u))
    write(s,cycle)

def fly():
    s=Skin('BlueFly'); E,T=s.egg,s.tube
    s.joint('Carapace',(0,.806,0))
    E('382440',(0,.785,-.012),(.235,.2,.38),n=16,m=10)
    E('37264f',(0,.761,-.315),(.254,.249,.273),n=16,m=10)
    E('6477ee',(0,.788,-.366),(.231,.231,.281),n=18,m=12)
    for k in sides:
        E('79e8ff',(.168*k,.824,-.418),(.067,.117,.146))
        E('d9fff8',(.191*k,.893,-.392),(.031,.041,.047))
        for j in range(3):
            T('472544',[(k*.123,.752,.182-.185*j),(k*.245,.704,.195-.185*j),(k*.316,.643,.207-.194*j),(k*.366,.502,.257-.224*j),(k*.341,.383,.332-.257*j)],[.048,.05,.034,.029,.003],8)
        E('392042',(k*.123,.784,.21),(.123,.14,.137))
    s.joint('Cap',(0,.876,.163))
    s.frame((0,.842,.24),rot(-.82))
    E('2b1938',(0,.012,.033),(.263,.172,.158))
    for k in sides:
        eyes(s,k,(k*.116,-.021,.218),.82,True,.54)
        T('7a3763',[(k*.059,-.069,.21),(k*.083,-.115,.245),(k*.059,-.196,.301),(k*.023,-.234,.324)],[.031,.041,.023,.002],7)
    s.frame((0,.914,.21),rot(-.65))
    def cap(p,a,j):
        return p+Y*(.022*sin(4*a+j*.13)+.016*cos(3*a))*(1-j/9)
    s.rings('493573',[(-.01,.421,.331),(.018,.449,.36),(.056,.434,.355)],26,cap)
    s.rings('7961cd',[(.019,.442,.361,0,0,.68),(.065,.431,.354,0,0,1.38),(.149,.323,.279),(.264,.228,.201),(.309,.14,.138),(.333,.02,.031)],26,cap)
    for x,y,z,r in [(-.139,.25,.156,.064),(.105,.18,.224,.036),(.236,.15,.15,.026),(.233,.22,-.06,.04),(-.284,.125,.139,.044),(.018,.327,-.02,.047)]:
        E('d0ceff',(x,y,z),(r,.02,r),rot(.62,0,-x*2.7),n=9,m=6)
    s.frame()
    for x,y,z in [(-.117,1.072,-.146),(.08,1.131,-.157),(.018,1.052,-.394)]:
        T('c093c6',[(x*.8,.89,z+.05),(x,y,z)],.021)
        E('8874d7',(x,y,z),(.085,.044,.061))
    for k in sides:
        s.joint('Wing'+('L' if k<0 else 'R'),(k*.11,.907,-.056))
        for j in range(2):
            origin=V((.129*k,.916,-.05))
            d=V((k*(.68-.174*j),.28-j*.055,-.23-j*.281))
            side=unit(d.cross(Y))*(.144-.044*j)
            r=unit(side.cross(d))
            center=origin+d*.54
            R=M([unit(d),r,unit(side)]).transposed()
            E('cec2ef' if not j else '9396d9',center,(d.length*.54,.021,side.length),R,n=16,m=8,shade=.21)
            for sign in sides:
                T('675489',[center+d*.54*cos(i*pi/12)+side*sign*sin(i*pi/12) for i in range(13)],.013,5)
            T('fff9ff',[origin,center+Y*.025,origin+d*1.06],[.01,.017,.003],6)
            for sign in sides:
                T('9082b9',[origin+d*.41+Y*.026,center+d*.18+side*sign*.88],.008,5)
    def cycle(key,t):
        if key.startswith('Wing'):
            return (0,0,0),rot(.14*cos(t),0,(1 if key.endswith('R') else -1)*(.49*sin(4*t)-.096))
        if key=='Root':return idle
        return (0,.038*sin(t),0),rot(.07*cos(t))
    write(s,cycle)
weaver()
grub()
fly()
