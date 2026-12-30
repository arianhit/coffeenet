import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, mkdir } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(path.join(root, '.local'), {recursive:true})
const data = await mkdtemp(path.join(root, '.local', 'painting-api-'))
const password = randomBytes(24).toString('hex')
const port = 5194
const origin = `http://127.0.0.1:${port}`
let server, logs = '', csrf = '', cookieJar = new Map(), checks = 0
function boot() {
  server = spawn('dotnet', [process.env.TEST_API_DLL || path.join(root,'backend/CoffeeNet.Api/bin/Debug/net10.0/CoffeeNet.Api.dll')], {
    cwd:path.join(root,'backend/CoffeeNet.Api'), stdio:['ignore','pipe','pipe'],
    env:{...process.env,ASPNETCORE_ENVIRONMENT:'Testing',ASPNETCORE_URLS:origin,DataDirectory:data,Admin__Username:'painting-test',Admin__Password:password,Admin__LoginAttemptLimit:'100',BookingEmail__Enabled:'false'}
  })
  server.stdout.on('data',c=>{logs+=c});server.stderr.on('data',c=>{logs+=c})
  return ready()
}
async function ready() {
  for(let i=0;i<100;i++) {
    if(server.exitCode!==null) throw new Error('Test server exited: '+logs)
    try {if((await fetch(origin+'/api/health')).ok) return} catch {}
    await new Promise(r=>setTimeout(r,100))
  }
  throw new Error('Test server did not start: '+logs)
}
async function stop() { if(server && server.exitCode===null) {const done=once(server,'exit');server.kill();await done} }
async function call(route, {method='GET', body, owner=false, noCsrf=false}={}) {
  const headers = {'Content-Type':'application/json'}
  if(owner) headers.Cookie=[...cookieJar].map(([k,v])=>`${k}=${v}`).join('; ')
  if(owner && csrf && !noCsrf) headers['X-CSRF-TOKEN']=csrf
  const response=await fetch(origin+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)})
  if(owner) for(const cookie of response.headers.getSetCookie()) {const [pair]=cookie.split(';');const i=pair.indexOf('=');cookieJar.set(pair.slice(0,i),pair.slice(i+1))}
  const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}
  return {status:response.status,json,response}
}
function check(condition,label) {assert.ok(condition,label);checks++;console.log(`PASS ${label}`)}
async function ok(route,options={}) {const result=await call(route,options);assert.ok(result.status>=200&&result.status<300,`${options.method||'GET'} ${route}: ${result.status} ${JSON.stringify(result.json)}`);return result.json}
async function login() {
  cookieJar.clear(); const session=await ok('/api/auth/session',{owner:true});csrf=session.csrfToken
  await ok('/api/auth/login',{method:'POST',owner:true,body:{username:'painting-test',password}})
  csrf=(await ok('/api/auth/session',{owner:true})).csrfToken
}
const base='/api/painting'
try {
  await boot()
  check((await call(base+'/admin/state')).status===401,'owner records require CoffeeNet authentication')
  await login()
  check((await call(base+'/admin/settings',{method:'PATCH',owner:true,noCsrf:true,body:{settings:{name:'Unsafe'}}})).status===400,'owner mutations require CSRF token')
  const initial=await ok(base+'/site')
  check(initial.settings.name==='MT decoration' && initial.reviews.length===0,'real business identity and no invented customer reviews')
  check((await call(base+'/enquiries',{method:'POST',body:{name:'Test',description:'Paint the room'}})).status===400,'enquiry needs a contact method')
  const photo={name:'room.png',type:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aS9sAAAAASUVORK5CYII='}
  const invalid=await call(base+'/enquiries',{method:'POST',body:{name:'Test',email:'test@example.test',description:'Paint room',photos:[{name:'bad.png',type:'image/png',data:Buffer.from('<script>alert(1)</script>').toString('base64')}]}})
  check(invalid.status===400,'uploaded content checked beyond the file extension')
  const enquiry=await ok(base+'/enquiries',{method:'POST',body:{name:'Integration Customer',email:'paint@example.test',phone:'07700 900123',description:'Prepare walls and paint the living room.',service:'Interior painting',address:'Private address',photos:[photo]}})
  check(enquiry.reference && enquiry.token?.length>=32 && enquiry.tracking_url.includes('/painting/track/'),'quote saved with reference and unguessable private tracking link')
  const state=await ok(base+'/admin/state',{owner:true})
  const record=state.enquiries.find(e=>e.id===enquiry.id)
  check(record && record.photos.length===1 && state.notifications.length>0,'quote photographs and owner notification persisted')
  await ok(base+'/admin/settings',{method:'PATCH',owner:true,body:{settings:{notifications:false}}})
  const other=await ok(base+'/enquiries',{method:'POST',body:{name:'Another customer',email:'another@example.test'}})
  const edited=await ok(base+'/admin/enquiries/'+other.id,{method:'PATCH',owner:true,body:{status:'Under Review'}})
  check(edited.enquiry.description==='' && edited.enquiry.status==='Under Review','a quote with no work description can be saved and managed')
  check((await ok(base+'/admin/state',{owner:true})).notifications.length===state.notifications.length,'disabled workspace notifications suppress new alerts')
  check((await call(base+'/photos/'+record.photos[0].id+'?token='+other.token)).status===404,'one customer tracking token cannot open another customer photograph')
  await ok(base+'/admin/enquiries/'+other.id,{method:'DELETE',owner:true})
  await ok(base+'/admin/settings',{method:'PATCH',owner:true,body:{settings:{notifications:true}}})
  let tracking=await ok(base+'/track/'+enquiry.token)
  check(tracking.status==='Request Received' && !tracking.can_review,'received enquiry tracked; reviews locked before completion')
  await ok(base+'/admin/enquiries/'+record.id,{method:'PATCH',owner:true,body:{notes:[{id:'test-note',text:'SECRET PRIVATE NOTE',date:new Date().toISOString()}],price:'1234',public_message:'Your quote is being prepared.',status:'Under Review'}})
  tracking=await ok(base+'/track/'+enquiry.token)
  check(tracking.public_message==='Your quote is being prepared.' && !JSON.stringify(tracking).includes('SECRET') && !('price'in tracking) && !('email'in tracking) && !('address'in tracking),'customer tracking excludes notes, prices and private customer details')
  const imageUrl=record.photos[0].url
  check((await call(imageUrl)).status===401 || (await call(imageUrl)).status===404,'private customer photographs cannot be opened anonymously')
  check((await call(base+'/track/not-a-real-token')).status===404,'invalid tracking links reveal no record')
  check((await call(base+'/track/'+enquiry.token+'/review',{method:'POST',body:{rating:5,text:'Too early',display_name:'Tester',consent:true}})).status>=400,'server enforces completed-job review eligibility')
  await ok(base+'/admin/enquiries/'+record.id,{method:'PATCH',owner:true,body:{is_job:true,status:'Job Scheduled',start:'2026-11-16T09:00',end:'2026-11-16T17:00',dates_confirmed:true}})
  let scheduled=await ok(base+'/admin/state',{owner:true});const linked=scheduled.events.find(e=>e.enquiry_id===record.id)
  check(linked && linked.start.startsWith('2026-11-16'),'scheduling a job creates linked calendar entry')
  const linkedTypeChange=await call(base+'/admin/events/'+linked.id,{method:'PATCH',owner:true,body:{type:'appointment'}})
  check(linkedTypeChange.status===400,'linked job events cannot silently detach their calendar reservation')
  const conflict=await call(base+'/admin/events',{method:'POST',owner:true,body:{title:'Blocked time',type:'blocked',start:'2026-11-16T10:00',end:'2026-11-16T11:00'}})
  check(conflict.status===409,'calendar detects overlapping appointments')
  const intentional=await ok(base+'/admin/events',{method:'POST',owner:true,body:{title:'Intentional overlap',type:'appointment',start:'2026-11-16T10:00',end:'2026-11-16T11:00',allow_overlap:true}})
  await ok(base+'/admin/enquiries/'+record.id,{method:'PATCH',owner:true,body:{notes:[{id:'overlap-note',text:'Private note after overlap approval',date:new Date().toISOString()}]}})
  check(true,'unchanged intentionally overlapping job remains editable')
  await ok(base+'/admin/events/'+(intentional.event||intentional.entry).id,{method:'DELETE',owner:true})
  await ok(base+'/admin/events/'+linked.id,{method:'PATCH',owner:true,body:{start:'2026-11-17T09:00',end:'2026-11-17T16:00'}})
  tracking=await ok(base+'/track/'+enquiry.token)
  check(tracking.start.startsWith('2026-11-17'),'calendar edits update confirmed customer job dates')
  check(tracking.appointments.some(e=>e.type==='job' && e.start==='2026-11-17T09:00'),'confirmed job reservation appears on its customer tracking page')
  const visit=await ok(base+'/admin/events',{method:'POST',owner:true,body:{title:'Colour consultation',type:'appointment',enquiry_id:record.id,start:'2026-11-18T10:00',end:'2026-11-18T11:00',notes:[{text:'PRIVATE VISIT NOTE'}]}})
  tracking=await ok(base+'/track/'+enquiry.token)
  check(visit.event.customer_visible && visit.event.customer_id===record.customer_id && tracking.appointments.some(e=>e.title==='Colour consultation'),'linking an appointment shares its dates with the correct customer by default')
  check(!JSON.stringify(tracking).includes('PRIVATE VISIT') && tracking.appointments.every(e=>!('notes' in e) && !('customer_id' in e) && !('enquiry_id' in e)),'appointment projection includes only customer-safe fields')
  await ok(base+'/admin/events/'+visit.event.id,{method:'PATCH',owner:true,body:{customer_visible:false}})
  check(!(await ok(base+'/track/'+enquiry.token)).appointments.some(e=>e.title==='Colour consultation'),'turning sharing off removes the appointment from tracking')
  await ok(base+'/admin/events/'+visit.event.id,{method:'PATCH',owner:true,body:{type:'personal',customer_visible:true}})
  check(!(await ok(base+'/track/'+enquiry.token)).appointments.some(e=>e.title==='Colour consultation'),'personal entries remain private even if a sharing flag is submitted')
  await ok(base+'/admin/events/'+linked.id,{method:'PATCH',owner:true,body:{customer_visible:false}})
  tracking=await ok(base+'/track/'+enquiry.token)
  check(!tracking.dates_confirmed && !tracking.start && !tracking.appointments.some(e=>e.type==='job'),'making a job reservation private also hides its confirmed dates')
  await ok(base+'/admin/events/'+linked.id,{method:'PATCH',owner:true,body:{customer_visible:true}})
  await ok(base+'/admin/enquiries/'+record.id,{method:'PATCH',owner:true,body:{status:'Completed',public_message:'Your room is ready.',review_requested:true}})
  tracking=await ok(base+'/track/'+enquiry.token)
  check(tracking.can_review && tracking.status==='Completed','completion enables customer review invitation')
  await ok(base+'/track/'+enquiry.token+'/review',{method:'POST',body:{rating:2,text:'The finish could have been better.',display_name:'Integration C.',consent:true}})
  const duplicate=await call(base+'/track/'+enquiry.token+'/review',{method:'POST',body:{rating:5,text:'Duplicate',display_name:'Someone',consent:true}})
  check(duplicate.status===409,'one review per completed job')
  let reviewed=await ok(base+'/admin/state',{owner:true});const review=reviewed.reviews.find(r=>r.enquiry_id===record.id||r.job_id===record.id)
  assert.ok(review,'Submitted review is linked to its real job')
  await ok(base+'/admin/reviews/'+review.id,{method:'PATCH',owner:true,body:{status:'published',response:'Thank you for your honest feedback.'}})
  const published=await ok(base+'/site')
  check(published.reviews.some(r=>r.rating===2),'honest low-rating review can be published')
  check(!JSON.stringify(published.reviews).includes('paint@example.test') && !JSON.stringify(published.reviews).includes('Private address'),'published reviews omit private contact details')
  const galleryUpload=await ok(base+'/admin/gallery',{method:'POST',owner:true,body:{title:'Consented project',category:'Interior painting',consent:true,photo}})
  const galleryImage=galleryUpload.gallery.at(-1)
  check((await call(galleryImage.image)).status===200,'consented gallery image can be viewed publicly')
  const imageReads=await Promise.all(Array.from({length:24},()=>call(galleryImage.image)))
  check(imageReads.every(r=>r.status===200),'gallery images do not consume quote submission rate limit')
  await ok(base+'/admin/settings',{method:'PATCH',owner:true,body:{gallery:[{...galleryImage,image:'/painting/assets/interior.jpg'}]}})
  check((await call(galleryImage.image)).status===404,'replacing gallery image revokes its obsolete public media URL')
  const secondGallery=await ok(base+'/admin/gallery',{method:'POST',owner:true,body:{title:'Before photograph',category:'Interior painting',consent:true,photo}})
  const beforePhoto=secondGallery.gallery.find(g=>g.id!==galleryImage.id)
  await ok(base+'/admin/settings',{method:'PATCH',owner:true,body:{gallery:[{...galleryImage,image:'/painting/assets/interior.jpg',before:beforePhoto.image,after:'/painting/assets/interior.jpg'},beforePhoto]}})
  await ok(base+'/admin/gallery/'+beforePhoto.id,{method:'DELETE',owner:true})
  check((await call(beforePhoto.image)).status===200,'deleting a gallery card preserves a photograph reused in another before-and-after pair')
  await ok(base+'/track/'+enquiry.token+'/review',{method:'PATCH',body:{rating:3,text:'Updated after the issue was resolved.',display_name:'Integration C.',consent:true}})
  check(!(await ok(base+'/site')).reviews.some(r=>r.id===review.id),'review corrections return to moderation')
  await ok(base+'/admin/enquiries/'+record.id,{method:'PATCH',owner:true,body:{rotate_token:true}})
  check((await call(base+'/track/'+enquiry.token)).status===404,'tracking-link replacement revokes old access')
  const customerId=record.customer_id
  await stop();await boot();await login()
  const persisted=await ok(base+'/admin/state',{owner:true})
  check(persisted.enquiries.some(e=>e.id===record.id) && persisted.customers.some(c=>c.id===customerId),'jobs and customer histories survive server restart')
  await ok(base+'/admin/enquiries/'+record.id,{method:'DELETE',owner:true})
  const deleted=await ok(base+'/admin/state',{owner:true})
  check(!deleted.enquiries.some(e=>e.id===record.id) && !deleted.reviews.some(r=>r.id===review.id) && !deleted.events.some(e=>e.enquiry_id===record.id),'privacy deletion removes project, reviews and linked events')
  console.log(`\n${checks} painting integration checks passed. Isolated database: ${data}`)
} finally {await stop()}
