export function newProgress(){return {quest:"available",coins:20,skills:{mining:false,smithing:false},bag:{},hand:null}}

export function count(s,id){return s.bag[id]||0}

export function add(s,id,n){const next=count(s,id)+n;if(next<0)return false;if(next===0)delete s.bag[id];else s.bag[id]=next;return true}

export function act(s,action,id,near){
 const fail=message=>({ok:false,message}),ok=message=>({ok:true,message});
 if(action==="accept"){if(near!=="courier"||s.quest!=="available")return fail("Поговорите с гонцом.");s.quest="active";return ok("Задание принято.")}
 if(action==="learn"){if(!["mining","smithing"].includes(id)||near!==id)return fail("Нужен наставник этой профессии.");if(s.skills[id])return fail("Профессия уже изучена.");s.skills[id]=true;return ok("Профессия изучена.")}
 if(action==="buy"){const price={pickaxe:3,hammer:5}[id];if(near!=="vendor"||!price)return fail("Нужен торговец инструментами.");if(count(s,id)||s.hand===id)return fail("Инструмент уже куплен.");if(s.coins<price)return fail("Недостаточно монет.");s.coins-=price;add(s,id,1);return ok("Инструмент в сумке.")}
 if(action==="equip"){if(!["pickaxe","hammer"].includes(id)||!count(s,id))return fail("Инструмента нет в сумке.");if(s.hand)add(s,s.hand,1);add(s,id,-1);s.hand=id;return ok("Инструмент экипирован.")}
 if(action==="unequip"){if(!s.hand)return fail("Рука свободна.");add(s,s.hand,1);s.hand=null;return ok("Инструмент возвращён в сумку.")}
 if(action==="mine"){if(near!=="ore")return fail("Подойдите к медной жиле.");if(!s.skills.mining)return fail("Изучите горное дело.");if(s.hand!=="pickaxe")return fail("Экипируйте кирку.");add(s,"ore",1);return ok("Медная руда получена.")}
 if(action==="checkCraft"||action==="craft"){if(near!=="anvil")return fail("Подойдите к наковальне.");if(!s.skills.smithing)return fail("Изучите кузнечное дело.");if(s.hand!=="hammer")return fail("Экипируйте кузнечный молот.");if(!count(s,"ore"))return fail("Нужна медная руда: 1 шт.");if(action==="craft"){add(s,"ore",-1);add(s,"ingot",1)}return ok(action==="craft"?"Медный слиток создан.":"Можно изготовить.")}
 if(action==="turnIn"){if(near!=="keeper"||s.quest!=="active"||!count(s,"ingot"))return fail("Задание ещё не выполнено.");add(s,"ingot",-1);s.quest="complete";s.coins+=10;return ok("Задание выполнено. Получено 10 монет и комплект «Хранитель печати».")}
 return fail("Неизвестное действие.")
}

export function stage(s){return s.quest==="complete"?4:s.quest==="available"?0:count(s,"ingot")?3:count(s,"ore")?2:1}

export function objective(s,area){if(s.quest==="complete")return null;if(area==="lodge")return stage(s)===3?"keeper":"exit";if(s.quest==="available")return "courier";if(count(s,"ingot"))return "lodge";if(!count(s,"ore")){if(!s.skills.mining)return "mining";if(s.hand!=="pickaxe"&&!count(s,"pickaxe"))return "vendor";return "ore"}if(!s.skills.smithing)return "smithing";if(s.hand!=="hammer"&&!count(s,"hammer"))return "vendor";return "anvil"}
