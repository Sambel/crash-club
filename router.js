const route=location.hash.slice(1)
const screenId=location.hostname==='sambel.github.io'&&top!==self?'blocked':['heat','salon','tokyo','times','miami','highway'].includes(route)?'club':
 route==='sky'||route==='foot'||route==='pocket'||route==='raid'?route:'arcade'
addEventListener('hashchange',()=>location.reload())
if(screenId==='blocked'){
 document.body.replaceChildren(document.createTextNode('Ouvre Pixel Club directement pour jouer.'))
}else{
 const screen=document.getElementById('tpl-'+screenId)
 document.body.prepend(screen.content)
 if(screenId!=='arcade'){
  document.title=({club:'Crash Club',sky:'Sky Bandits',foot:'Super Strike',pocket:'Pocket GP',raid:'Robo Raid'})[screenId]+' · Pixel Club'
 }
}
