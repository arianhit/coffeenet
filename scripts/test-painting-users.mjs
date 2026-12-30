import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
await mkdir(path.join(root,'.local'),{recursive:true})
const data=await mkdtemp(path.join(root,'.local','painting-users-'))
const origin='http://127.0.0.1:5196', ownerPassword=randomBytes(24).toString('hex')
const temporary=randomBytes(18).toString('hex'), personal=randomBytes(18).toString('hex'), nextPersonal=randomBytes(18).toString('hex'), reset=randomBytes(18).toString('hex')
let server,logs='',checks=0
function check(value,label){assert.ok(value,label);checks++;console.log('PASS '+label)}
async function boot(){
  server=spawn('dotnet',[process.env.TEST_API_DLL||path.join(root,'.local/team-api/CoffeeNet.Api.dll')],{cwd:path.join(root,'backend/CoffeeNet.Api'),stdio:['ignore','pipe','pipe'],env:{...process.env,ASPNETCORE_ENVIRONMENT:'Testing',ASPNETCORE_URLS:origin,DataDirectory:data,Admin__Username:'owner',Admin__Password:ownerPassword,Admin__LoginAttemptLimit:'100',BookingEmail__Enabled:'false'}})
  server.stdout.on('data',chunk=>{logs+=chunk});server.stderr.on('data',chunk=>{logs+=chunk})
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error(logs);try{if((await fetch(origin+'/api/health')).ok)return}catch{}await new Promise(resolve=>setTimeout(resolve,100))}
  throw Error('Local test server did not start: '+logs)
}
async function stop(){if(server&&server.exitCode===null){const done=once(server,'exit');server.kill();await done}}
function client(source){
  const cookies=new Map(source?.cookies||[]);let csrf=source?.csrf||''
  return {
    cookies,get csrf(){return csrf},
    async call(route,method='GET',body,noCsrf=false){
      const headers={'Content-Type':'application/json',Cookie:[...cookies].map(([key,value])=>key+'='+value).join('; ')}
      if(csrf&&!noCsrf)headers['X-CSRF-TOKEN']=csrf
      const response=await fetch(origin+route,{method,headers,body:body===undefined?undefined:JSON.stringify(body)})
      for(const cookie of response.headers.getSetCookie()){const part=cookie.split(';')[0],position=part.indexOf('=');cookies.set(part.slice(0,position),part.slice(position+1))}
      const text=await response.text();let json;try{json=JSON.parse(text)}catch{json={}}
      if(json.csrfToken)csrf=json.csrfToken
      return {status:response.status,json}
    },
    async ok(route,method='GET',body){const result=await this.call(route,method,body);assert.ok(result.status>=200&&result.status<300,route+' '+result.status+' '+JSON.stringify(result.json));return result.json},
    async login(username,password){await this.ok('/api/auth/session');const result=await this.call('/api/auth/login','POST',{username,password});if(result.status===200)return await this.ok('/api/auth/session');return result}
  }
}
const base='/api/painting/admin', owner=client(), member=client()
try{
  await boot()
  check((await client().call(base+'/users')).status===401,'user management requires authentication')
  const ownerSession=await owner.login('owner',ownerPassword)
  check(ownerSession.canManageUsers&&ownerSession.accessScope==='owner','existing owner retains CoffeeNet administration')
  check((await owner.call(base+'/users','POST',{username:'painter',displayName:'Painting teammate',temporaryPassword:temporary},true)).status===400,'creating accounts requires CSRF protection')
  check((await owner.call(base+'/users','POST',{username:'OWNER',displayName:'Reserved',temporaryPassword:temporary})).status===409,'team usernames cannot impersonate the owner')
  const added=await owner.ok(base+'/users','POST',{username:'painter',displayName:'Painting teammate',temporaryPassword:temporary})
  const id=added.user.id
  check(added.user.enabled&&added.user.mustChangePassword,'new team account requires its own password before business access')
  check(!JSON.stringify(added).includes(temporary)&&!Object.keys(added.user).some(key=>key.toLowerCase()==='passwordhash'),'account responses omit passwords and password hashes')
  check((await owner.call(base+'/users','POST',{username:'PAINTER',displayName:'Duplicate',temporaryPassword:temporary})).status===409,'usernames are unique regardless of letter case')
  let session=await member.login('painter',temporary)
  check(session.authenticated&&session.accessScope==='painting'&&!session.canManageUsers&&session.mustChangePassword,'team login is scoped only to MT decoration')
  check((await member.call(base+'/state')).status===403,'temporary-password account cannot read business records')
  check((await member.call(base+'/users')).status===403,'team users cannot list or manage other users')
  await member.ok('/api/auth/password','POST',{currentPassword:temporary,newPassword:personal,confirmPassword:personal})
  check((await member.call(base+'/state')).status===401,'changing a password signs out the changed account')
  check((await owner.call(base+'/users')).status===200,'team password changes preserve the owner session')
  check((await member.login('painter',temporary)).status===401,'temporary password stops working after the first change')
  session=await member.login('painter',personal)
  check(!session.mustChangePassword&&(await member.call(base+'/state')).status===200,'personal team password opens the MT workspace')
  for(const route of ['/api/admin/quotes','/api/admin/call-slots','/api/admin/booking-notifications']){
    check((await member.call(route)).status===403,'MT team cannot read '+route)
  }
  check((await member.call('/api/admin/call-slots','POST',{date:'2026-11-12',time:'12:00',minutes:30})).status===403,'MT team cannot modify CoffeeNet bookings')
  check((await member.call(base+'/users','POST',{username:'escalated',displayName:'Not allowed',temporaryPassword:temporary})).status===403,'team user cannot create another account')
  check((await member.call(base+'/users/'+id,'PATCH',{enabled:false})).status===403,'team user cannot change user permissions')
  const enquiry=await member.ok('/api/painting/enquiries','POST',{name:'User test customer',email:'team-customer@example.test',description:'A retained painting enquiry.'})
  const appointment=await member.ok(base+'/events','POST',{title:'Team appointment',type:'appointment',start:'2026-11-20T09:00',end:'2026-11-20T10:00'})
  check(appointment.event.id&&(await member.ok(base+'/state')).enquiries.some(item=>item.id===enquiry.id),'team users can manage MT requests and scheduling')
  await member.ok('/api/auth/password','POST',{currentPassword:personal,newPassword:nextPersonal,confirmPassword:nextPersonal,username:'owner',userId:'owner'})
  check((await owner.call('/api/admin/quotes')).status===200,'self-service password changes cannot target the owner account')
  await member.login('painter',nextPersonal)
  const stale=client(member)
  await owner.ok(base+'/users/'+id,'PATCH',{enabled:false})
  check((await member.login('painter',nextPersonal)).status===401,'disabled user cannot sign in')
  await owner.ok(base+'/users/'+id,'PATCH',{enabled:true})
  check((await stale.call(base+'/state')).status===401,'re-enabling an account does not revive its revoked session')
  await member.login('painter',nextPersonal)
  const resetResult=await owner.ok(base+'/users/'+id,'PATCH',{temporaryPassword:reset})
  check(resetResult.user.mustChangePassword&&(await member.call(base+'/state')).status===401,'owner password reset revokes existing team sessions')
  session=await member.login('painter',reset)
  check(session.mustChangePassword&&(await member.call(base+'/state')).status===403,'reset password must be changed before reopening business records')
  await member.ok('/api/auth/password','POST',{currentPassword:reset,newPassword:personal,confirmPassword:personal})
  const disk=await readFile(path.join(data,'coffeenet.db'))
  check(!disk.includes(Buffer.from(temporary))&&!disk.includes(Buffer.from(reset)),'plain-text temporary passwords are not stored in the database')
  await stop();await boot()
  await owner.login('owner',ownerPassword);session=await member.login('painter',personal)
  check(session.authenticated&&!session.mustChangePassword,'team account and personal password survive server restart')
  await owner.ok(base+'/users/'+id,'DELETE')
  check((await member.call(base+'/state')).status===401&&(await member.login('painter',personal)).status===401,'removing a user revokes their session and login')
  const state=await owner.ok(base+'/state')
  check(state.enquiries.some(item=>item.id===enquiry.id)&&state.events.some(item=>item.id===appointment.event.id),'removing access preserves the business records')
  console.log('\n'+checks+' team-account checks passed using an isolated database.')
}finally{await stop()}
