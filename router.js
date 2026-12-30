const route=location.hash.slice(1)
const screenId=location.hostname==='sambel.github.io'&&top!==self?'blocked':['heat','salon','tokyo','times','miami','highway','mars','docks','nova'].includes(route)?'club':
 ['slide','sky','sea','foot','pocket','raid','monster'].includes(route)?route:'arcade'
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
  document.title=({slide:'Splash World',club:'Crash Club',sky:'Sky Bandits',sea:'Sea Bandits',foot:'Super Strike',pocket:'Pocket GP',raid:'Robo Raid',monster:'Monster Truck'})[screenId]+' · Pixel Club'
 }
}
