// Arena-only input history: no pixel buffers and no profile writes.
export class ArenaTimeline {
 constructor(initial){this.reset(initial)}
 reset(initial){this.targets=[{...initial}]}
 get end(){return this.targets.length-1}
 at(t){return {...this.targets[t]}}
 next(t,target){
  if(t===this.end)this.targets.push({...target})
  return this.at(t+1)
 }
 branch(t){this.targets.length=t+1}
 replay(t,reset,step){
  if(!Number.isInteger(t)||t<0||t>this.end)throw new RangeError('arena tick')
  reset(this.at(0))
  for(let i=1;i<=t;i++)step(this.at(i))
  return this.at(t)
 }
}
export function previousPoseTick(t,frameAt){
 if(t<=0)return 0
 const current=frameAt(t)
 let i=t-1
 while(i>0&&frameAt(i)===current)i--
 if(frameAt(i)===current)return 0
 const previous=frameAt(i)
 while(i>0&&frameAt(i-1)===previous)i--
 return i
}
export function nextPoseTick(t,frameAt,max=120){
 const current=frameAt(t)
 for(let i=1;i<=max;i++)if(frameAt(t+i)!==current)return t+i
 return t
}
