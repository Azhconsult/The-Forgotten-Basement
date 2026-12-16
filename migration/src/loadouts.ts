import type {Combat} from './core'
export const styles=[
 ['Разбойник','knife','',3.15,105],
 ['Охотник','arrow','',2.8,107],
 ['Маг','orb','cold',2.6,100],
 ['Шаман','orb','storm',2.55,102],
 ['Чернокнижник','orb','shadow',2.5,102],
 ['Друид','orb','poison',2.6,106],
 ['Жрец','orb','light',2.75,103],
 ['Паладин','hammer','',2.25,99]
] as const
export function applyStyle(game:Combat,index:number,fit:'human'|'troll'){
 const [,shape,element,rate,speed]=styles[index]??styles[0]
 game.settings.rate=rate
 game.settings.speed=speed*(fit==='troll'?.96:1)
 game.configure('shape',shape)
 game.configure('pierce',index===3)
 game.configure('elements',element?[element]:[])
 if(fit==='troll')game.action('shield')
}

export const talents=[
 'Вскрытие · первый замок сокровищницы на этаже бесплатный',
 'Запас охотника · бомба за первую зачистку этажа',
 'Источник · полная мана после первого боя на этаже',
 'Оберег · щит за первую зачистку ловушек на этаже',
 'Договор · за первую зачистку ловушек на этаже +2 монеты',
 'Росток · полсердца за третью победу на этаже',
 'Спасение · после боя при 2 сердцах или меньше +1 сердце раз за этаж',
 'Клятва · щит при входе на арену босса раз за этаж'
] as const
export class FloorTalent{
 used=false
 battles=0
 style=-1
 onWin(g:Combat,trapped:boolean,bonus:(kind:'coin'|'bomb',n:number)=>void){
  if(this.used||this.style<0||g.snapshot().health.dead)return
  this.battles++
  switch(this.style){
   case 1:bonus('bomb',1);break
   case 2:g.action('refill');break
   case 3:if(!trapped)return;g.action('shield');break
   case 4:if(!trapped)return;bonus('coin',2);break
   case 5:if(this.battles<3)return;g.healDrop(.5);break
   case 6:if(g.snapshot().health.hp>2)return;g.healDrop(1);break
   default:return
  }
  this.used=true
 }
 consume(index:number){
  if(this.style!==index||this.used)return false
  this.used=true;return true
 }
}
