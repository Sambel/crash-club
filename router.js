const route=location.hash.slice(1)
const screenId=location.hostname==='sambel.github.io'&&top!==self?'blocked':['heat','salon','tokyo','times','miami','highway','mars','docks','nova'].includes(route)?'club':
 route==='slide'||route==='sky'||route==='foot'||route==='pocket'||route==='raid'||route==='monster'||route==='lanterne'?route:'arcade'
addEventListener('hashchange',()=>{
 const delay=MenuSound.routeDelay
 if(delay)setTimeout(()=>location.reload(),delay)
 else location.reload()
})
if(screenId==='blocked'){
 document.body.replaceChildren(document.createTextNode('Ouvre Pixel Club directement pour jouer.'))
}else{
 const screen=document.getElementById('tpl-'+screenId)
 document.body.prepend(screen.content)
 if(screenId!=='arcade'){
  document.title=({slide:'Splash World',club:'Crash Club',sky:'Sky Bandits',foot:'Super Strike',pocket:'Pocket GP',raid:'Robo Raid',monster:'Monster Truck',lanterne:'Gardiens de la Lanterne'})[screenId]+' · Pixel Club'
 }
}
