// Coordinates in the original PNGs, not in scaled game space.
// X is the support point between the boots, independent of the head/tool bounds.
module.exports = {
  'ANIM-002': {
    name:'forge', phases:['ready','lift','swing','impact','rebound','recover'],
    durations:[180,215,85,115,100,165], event:{phase:3,type:'impact',effect:'sparks'},
    xs:[0,195,370,558,747,925,1086],ys:[0,186,368,548,730,911,1093,1275,1448],
    footX:[[122,300,483,659,844,1027],[115,297,478,636,838,1020],
      [102,288,452,624,821,1005],[102,286,450,624,821,1006],
      [109,290,457,625,824,1010],[112,289,481,668,844,1021],
      [120,296,489,681,847,1026],[114,293,480,674,843,1022]],
    ground:[172,354,535,717,897,1078,1259,1439],
    // Tip of hammer at impact, for binding particles and positioning the workpiece.
    touch:[[653,175],[665,356],[688,535],[690,713],[687,887],[598,1077],[605,1260],[608,1441]],
    scale:1
  },
  'ANIM-003': {
    name:'mine', phases:['ready','lift','impact','recover'],
    durations:[185,240,155,210], event:{phase:2,type:'impact',effect:'chips'},
    xs:[0,222,426,650,887],ys:[0,239,459,678,894,1116,1340,1563,1774],
    footX:[[115,337,556,769],[111,326,532,762],[110,326,523,756],[113,324,521,755],
      [115,329,534,765],[122,335,568,768],[123,330,567,768],[125,328,557,765]],
    ground:[218,438,660,881,1104,1327,1550,1766],
    touch:[[556,227],[585,446],[604,666],[609,876],[603,1093],[487,1326],[478,1552],[474,1766]],
    scale:0.845
  },
  'ANIM-004': {
    name:'skin', phases:['kneel','reach','draw','rise'],
    durations:[195,230,200,220], sequence:[0,1,2,1,2,3],event:{phase:2,type:'stroke'},
    xs:[0,216,442,670,887],ys:[0,240,460,685,906,1130,1350,1570,1774],
    footX:[[110,330,550,775],[108,310,530,773],[101,303,520,760],[101,301,526,762],
      [103,309,534,766],[119,352,582,790],[119,356,582,785],[117,349,574,785]],
    ground:[215,435,659,880,1101,1323,1548,1766],scale:0.895
  },
  'ANIM-005': {
    name:'eat', phases:['sit','rest','bite','chew','rise'],
    durations:[205,315,245,325,195], sequence:[0,1,2,3,2,3,1,4],event:{phase:2,type:'bite'},
    xs:[0,210,405,591,780,992],ys:[0,216,411,610,809,1003,1203,1401,1586],
    ground:[202,399,596,793,990,1189,1385,1580],scale:0.90
  },
  workshop:{
    names:['anvil','hot_ingot','sparks','ore','copper','chips','hammer','pickaxe','steel'],
    xs:[0,451,854,1289],ys:[0,465,817,1221]
  }
}
