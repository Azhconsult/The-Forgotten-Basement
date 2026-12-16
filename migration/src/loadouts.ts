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
 game.configure('elements',element?[element]:[])
 if(fit==='troll')game.action('shield')
}
