"""Use original authored animation rows. Playback time comes from the Phaser scene."""
def gallery(js,cut):
 w=js('wolf-art')
 periods=cut(' const periods=', ' const button=',w)
 period=cut(' function period(mode)', ' function playback',w)
 body=cut("  const spider=button", "  canvas.dataset.drawn",w)
 body=body.replace("  last=now;elapsed%=cycle","  elapsed%=cycle").replace("  button('wolfTime').value=Math.floor(elapsed/cycle*1000)","")
 line=next(l for l in body.splitlines() if 'wolfFrame' in l)
 body=body.replace(line,'  const caption='+line.split('textContent=')[1]).replace('canvas.height','248')
 return (periods+period+' function gallery(c,species,mode,seconds,seek){let elapsed=seek==null?seconds:seek*period(mode);'+body+' return {caption,elapsed,cycle}}\n').replace("button('species').value",'species').replace('function period(mode)', 'function period(species,mode)').replace('period(mode)','period(species,mode)')
