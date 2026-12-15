// Fixed cells and a shared foot origin. Animations never mutate simulation state.
const Atlas={
 load(meta,bytes){
  const [w,h]=meta.cell,[px,py]=meta.pivot
  const rows=1+Math.max(...meta.frames.map(f=>f.cell[1]))
  const image=new Image()
  image.src='data:image/png;'+'base64,'+bytes
  function ready(){return image.complete&&image.naturalWidth===w*meta.directions.length&&image.naturalHeight===rows*h}
  function draw(c,col,row,x,y){
   if(!ready()||row<0||row>=rows||col<0||col>=meta.directions.length)return false
   c.drawImage(image,col*w,row*h,w,h,Math.round(x)-px,Math.round(y)-py,w,h)
   return true
  }
  return {ready,draw}
 },
 at(track,t){
  for(const [row,duration] of track){if(t<duration)return row;t-=duration}
  return track.at(-1)[0]
 }
}
