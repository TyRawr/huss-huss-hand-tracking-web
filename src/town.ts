import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export function town(host: HTMLElement) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  host.append(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, .1, 80)
  const sun = new T.DirectionalLight(0xffe6b8, 2.05)
  sun.position.set(-7, 12, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left:-12, right:12, top:12, bottom:-12 })
  sun.shadow.normalBias = .025
  scene.add(sun, new T.HemisphereLight(0xe4f2ff, 0xffb393, 1.65))
  const wood = '#93472d', dark = '#532f30', sand = '#f4d5a6', cream = '#fff0c0'
  const red = '#d95133', teal = '#258c89', gold = '#ffaf27'
  const materials = new Map<string,T.MeshStandardMaterial>()
  function put(parent:T.Object3D, geo:T.BufferGeometry, color:string, x:number,y:number,z:number) {
    if (!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.96}))
    const m = new T.Mesh(geo,materials.get(color))
    m.position.set(x,y,z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  function group(parent:T.Object3D,x:number,y:number,z:number) {
    const g = new T.Group()
    g.position.set(x,y,z)
    parent.add(g)
    return g
  }
  function box(p:T.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=.045) {
    return put(p,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z)
  }
  function drum(p:T.Object3D,c:string,x:number,y:number,z:number,r:number,h:number,top=r) {
    return put(p,new T.CylinderGeometry(top,r,h,16),c,x,y,z)
  }
  function ball(p:T.Object3D,c:string,x:number,y:number,z:number,r:number) {
    return put(p,new T.IcosahedronGeometry(r,1),c,x,y,z)
  }
  function sign(p:T.Object3D,text:string,c:string,x:number,y:number,z:number,w:number,h:number) {
    box(p,wood,x,y,z,w+.13,h+.13,.17)
    const canvas = document.createElement('canvas')
    canvas.width=768
    canvas.height=Math.round(768*h/w)
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle=c
    ctx.fillRect(0,0,768,canvas.height)
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font=`${canvas.height*.7}px Rye`
    ctx.fillStyle=cream
    ctx.fillText(text,384,canvas.height*.53,720)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    face.position.set(x,y,z+.09)
    p.add(face)
  }

  // Each layer steps inward below the sandstone shelf.
  for (const [i,c] of [sand,'#e99860','#bd5e43','#914335'].entries()) {
    box(scene,c,0,-.25-i*.42,0,16-i*.72,.54,9-i*.65,.27)
  }
  const doors:T.Group[]=[]
  function shop(name:string,x:number,z:number,yaw:number,c:string,trim:string) {
    const p=group(scene,x,0,z)
    p.rotation.y=yaw
    const saloon=name==='SALOON', store=name==='GENERAL STORE'
    const h=saloon?4.6:2.85
    box(p,c,0,h/2,0,4,h,2.65,.12)
    for(let i=1;i<h/.32;i++) box(p,c,0,i*.32,1.33,4,.045,.055)
    box(p,wood,0,.14,1.72,4.5,.28,1.8)
    box(p,'#cb814a',0,.12,2.72,1.9,.24,.52)
    for(const s of [-1,1]) {
      box(p,trim,s*1.93,h/2,1.36,.2,h,.18)
      box(p,wood,s*1.98,1.32,2.37,.16,2.45,.16)
      for(const y of saloon?[1.38,3.5]:[1.38]) {
        box(p,cream,s*1.28,y,1.42,.9,1.14,.13)
        box(p,'#27505a',s*1.28,y,1.5,.72,.97,.08)
        box(p,sand,s*1.28,y,1.56,.065,1,.07)
        box(p,sand,s*1.28,y,1.56,.8,.065,.07)
        box(p,trim,s*1.28,y-.57,1.55,1.04,.13,.28)
      }
    }
    box(p,wood,0,h,0,4.52,.26,3.15)
    for(let i=-5;i<=5;i++) box(p,trim,i*.39,h+.16,0,.4,.12,2.95)
    box(p,trim,0,h,1.43,4.25,.85,.28)
    sign(p,name,store?teal:saloon?'#a12e23':'#28535a',0,h+.14,1.65,3.8,.77)
    box(p,dark,0,1.22,1.41,1.27,2,.14)
    if(saloon) {
      for(const s of [-1,1]) {
        const door=group(p,s*.62,1.35,1.55)
        doors.push(door)
        for(let j=0;j<3;j++) box(door,'#df8543',-s*(.1+j*.19),0,0,.185,1.15-j*.12,.13)
        for(const y of [-.27,.27]) box(door,wood,-s*.3,y,.09,.55,.09,.06)
      }
      box(p,wood,0,3.49,1.41,1,1.72,.16)
      box(p,wood,0,2.52,1.92,4.55,.24,1.55)
      box(p,cream,0,3.19,2.59,4.48,.12,.13)
      for(let j=-8;j<=8;j++) box(p,trim,j*.26,2.89,2.59,.09,.61,.1)
      box(p,red,0,h+.66,1.42,2,.48,.28)
      box(p,wood,0,h+.94,1.42,2.25,.14,.42)
    } else {
      box(p,trim,0,1.2,1.5,1.04,1.83,.13)
      ball(p,gold,.35,1.19,1.61,.08)
      for(let i=-5;i<=5;i++) {
        const stripe=store?(i%2?cream:red):wood
        box(p,stripe,i*.4,2.36,1.99,.41,.14,1.48).rotation.x=.23
        box(p,stripe,i*.4,2.13,2.68,.41,.26,.14,.07)
      }
      if(!store) {
        const star=new T.Shape()
        for(let i=0;i<10;i++) {
          const a=i*Math.PI/5,r=i%2?.25:.54
          star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
        }
        put(p,new T.ExtrudeGeometry(star,{depth:.08,bevelThickness:.035,bevelSize:.03}),gold,0,h+.97,1.56)
        drum(p,wood,0,h+.97,1.45,.58,.16).rotation.x=Math.PI/2
      }
    }
  }
  shop('SHERIFF',-5,-.85,.42,'#e49750',teal)
  shop('SALOON',-.55,-2.55,0,'#eb9263',red)
  shop('GENERAL STORE',4.45,-.82,-.34,'#58aaa1',red)

  const tower=group(scene,2.82,0,-3.44)
  for(const s of [-1,1]) {
    for(const t of [-1,1]) box(tower,wood,s*.62,2,t*.62,.19,4,.19)
    box(tower,wood,0,3,.65,.13,2.3,.13).rotation.z=s*.58
  }
  drum(tower,wood,0,4,0,1.15,.2)
  drum(tower,'#bf7144',0,4.96,0,.94,1.85,1.04)
  for(const y of [4.3,5.56]) drum(tower,dark,0,y,0,1.055,.12)
  drum(tower,teal,0,6.22,0,1.31,.83,.04)
  ball(tower,gold,0,6.68,0,.12)
  function cactus(x:number,z:number,size:number) {
    const p=group(scene,x,0,z)
    p.scale.setScalar(size)
    const green='#699f70'
    box(p,green,0,.94,0,.45,1.95,.45,.22)
    for(const s of [-1,1]) {
      box(p,green,s*.33,.88+s*.19,0,.65,.32,.32,.15)
      box(p,green,s*.57,1.12+s*.19,0,.31,.78,.32,.15)
    }
    for(const s of [-1,0,1]) ball(p,'#ff5790',s*.12,1.95-Math.abs(s)*.05,0,.125)
  }
  cactus(-7.16,2.9,1.25)
  cactus(-3.1,3.78,.53)
  cactus(7,2.44,1.38)
  cactus(6.3,3.59,.64)
  cactus(-7.27,-3,1.55)
  cactus(6.95,-3,1.54)
  for(const [x,z] of [[-5.7,2.34],[-4.91,2.62],[2.48,1.1],[5.48,2.26],[-2.35,.54]]) {
    drum(scene,'#c27640',x,.48,z,.38,.96)
    for(const y of [.19,.76]) drum(scene,dark,x,y,z,.4,.085)
  }
  const wheel=group(scene,-4.69,.59,3.16)
  wheel.rotation.x=-.23
  put(wheel,new T.TorusGeometry(.61,.075,6,24),wood,0,0,0)
  for(let j=0;j<5;j++) box(wheel,wood,0,0,0,.066,1.19,.08).rotation.z=j*Math.PI/5
  ball(wheel,dark,0,0,.04,.15)
  for(const x of [-1.65,1.46]) {
    for(const s of [-1,1]) box(scene,wood,x+s*.53,.4,.99,.15,.8,.15)
    box(scene,'#b56836',x,.69,.99,1.51,.14,.15)
  }
  box(scene,wood,4.41,.87,3.45,.16,1.74,.18)
  sign(scene,'EAST →',teal,4.41,1.51,3.62,1.66,.49)
  sign(scene,'← WEST',red,4.32,.91,3.62,1.58,.46)
  for(let i=0;i<72;i++) {
    const x=7.65*Math.sin(i*41), z=4.17*Math.cos(i*15)
    ball(scene,i%3?'#e7ae74':'#cb8051',x,0,z,.055+(i%6)*.026).scale.set(1.45,.59,1)
  }
  const weeds=[.33,.23].map(r=>{
    const weed=group(scene,0,r,0)
    for(let j=0;j<9;j++) {
      const ring=put(weed,new T.TorusGeometry(r,.028,4,9),j%2?'#ad652d':'#d49243',0,0,0)
      ring.rotation.set(j*3,j*2,j)
    }
    return weed
  })
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let yaw=.16, target=yaw, time=0, last=0, frame=0
  function render(now:number) {
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    time+=dt
    yaw+=(target-yaw)*.08
    camera.position.set(24*Math.sin(yaw),12,24*Math.cos(yaw))
    camera.lookAt(0,1.95,0)
    weeds.forEach((w,i)=>{
      w.position.x=((time*(1.65+i*.45)+6+i*7)%18)-9
      w.visible=Math.abs(w.position.x)<7.6
      w.position.z=2.97+i*.86
      w.rotation.z=-w.position.x/w.position.y
    })
    doors.forEach((d,i)=>d.rotation.y=(i?1:-1)*(.28+.26*Math.sin(time*2)))
    renderer.render(scene,camera)
    if(!reduced.matches) frame=requestAnimationFrame(render)
  }
  host.onpointermove=e=>{
    if(!reduced.matches) target=.16+(e.clientX/window.innerWidth-.5)*.54
  }
  host.onpointerleave=()=>{target=.16}
  new ResizeObserver(()=>{
    cancelAnimationFrame(frame)
    const {clientWidth:w,clientHeight:h}=host
    if(!w||!h) return
    renderer.setSize(w,h,false)
    const height=Math.max(11.9,18.8*h/w)
    camera.top=height/2
    camera.bottom=-height/2
    camera.right=height*w/h/2
    camera.left=-camera.right
    camera.updateProjectionMatrix()
    render(performance.now())
  }).observe(host)
}
