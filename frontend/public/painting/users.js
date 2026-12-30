import { api, esc, icon, modal, closeModal, toast } from './app.js?v=20261110-sidebar';
import { t } from './admin-language.js?v=20261110-sidebar';

const field=(label,name,type='text',extra='')=>`<label class="field"><span>${label}</span><input name="${name}" type="${type}" aria-label="${esc(label)}" ${extra}></label>`;
const errors='<p class="admin-form-error" role="alert" hidden></p>';
const permissions=()=>t('MT users can manage requests, private customer and job information, calendars, reviews and business settings. They cannot access CoffeeNet’s other admin tools or manage user accounts.');

export async function renderUsers(root) {
  root.innerHTML=`<div class="admin-page-heading"><div><span class="eyebrow">${t("TEAM ACCESS")}</span><h1>${t("Users")}</h1><p>${t("Give each person their own login to MT decoration.")}</p></div><button class="button primary" id="team-add">${icon('plus',17)} ${t("Add user")}</button></div><section class="card team-access-note">${icon('lock',22)}<div><h2>${t("MT-only access")}</h2><p>${permissions()}</p></div></section><section class="card team-accounts"><div class="admin-card-heading"><div><h2>${t("Your team")}</h2><p>${t("Only the owner can add, reset, disable or remove accounts.")}</p></div></div><div id="team-list"><p class="empty-state">${t("Loading accounts…")}</p></div></section><section class="team-login-help"><strong>${t("Where does the team sign in?")}</strong><a href="/painting/admin">${esc(location.origin)}/painting/admin ${icon('external',14)}</a><p>${t("Share the username and temporary password privately. Each person must choose their own password on first sign-in. No invitation email is sent.")}</p></section>`;
  let users=[], ownerName='';
  async function draw() {
    const result=await api('/api/admin/users');users=result.users||[];ownerName=result.ownerUsername||t('Owner');
    root.querySelector('#team-list').innerHTML=`<div class="team-owner-row"><span class="admin-person-avatar">${icon('lock',18)}</span><div><strong>${esc(ownerName)}</strong><small>${t("CoffeeNet owner · manages team access")}</small></div><span class="badge">${t("Owner")}</span></div>${users.length?`<div class="table-wrap"><table class="team-table"><thead><tr><th>${t("Person")}</th><th>${t("Access")}</th><th>${t("Status")}</th><th>${t("Actions")}</th></tr></thead><tbody>${users.map(user=>`<tr data-user="${esc(user.id)}"><td><strong>${esc(user.displayName)}</strong><small>${t("Username:")} ${esc(user.username)}</small></td><td>${t("MT only")}</td><td><span class="badge ${user.enabled?'':'neutral'}">${user.enabled?t('Active'):t('Disabled')}</span>${user.enabled&&user.mustChangePassword?`<small>${t("Must set own password")}</small>`:''}</td><td><div class="team-row-actions"><button class="button secondary small" data-reset="${esc(user.id)}">${t("Reset password")}</button><button class="button secondary small" data-toggle="${esc(user.id)}">${user.enabled?t('Disable'):t('Enable')}</button><button class="icon-button admin-danger" data-remove="${esc(user.id)}" aria-label="${t("Remove")} ${esc(user.displayName)}">${icon('trash',16)}</button></div></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty-state"><h3>${t("No team accounts yet")}</h3><p>${t("Add a user to give someone their own MT-only login. Your owner account stays separate.")}</p></div>`}`;
    root.querySelectorAll('[data-reset]').forEach(button=>button.addEventListener('click',()=>passwordForm(users.find(user=>user.id===button.dataset.reset))));
    root.querySelectorAll('[data-toggle]').forEach(button=>button.addEventListener('click',()=>toggleUser(users.find(user=>user.id===button.dataset.toggle))));
    root.querySelectorAll('[data-remove]').forEach(button=>button.addEventListener('click',()=>removeUser(users.find(user=>user.id===button.dataset.remove))));
  }
  async function save(form,action) {
    const error=form.querySelector('[role=alert]'), button=form.querySelector('[type=submit]');error.hidden=true;button.disabled=true;
    try{await action();}catch(problem){error.textContent=problem.message;error.hidden=false;}finally{if(button.isConnected)button.disabled=false;}
  }
  function passwordInputs() {
    return `${field(t('Temporary password'),'temporaryPassword','password','required minlength="8" maxlength="512" autocomplete="new-password"')}${field(t('Confirm temporary password'),'confirmPassword','password','required minlength="8" maxlength="512" autocomplete="new-password"')}`;
  }
  function validatePasswords(values) {
    if(values.temporaryPassword.length<8||values.temporaryPassword.length>512)throw Error(t('Use a temporary password between 8 and 512 characters.'));
    if(values.temporaryPassword!==values.confirmPassword)throw Error(t('The temporary passwords do not match.'));
  }
  function passwordForm(user) {
    const adding=!user;
    const dialog=modal(adding?t('Add a MT user'):t('Reset password for {name}', {name: user.displayName}),`<form class="team-user-form" novalidate>${adding?`<div class="form-grid">${field(t('Full name'),'displayName','text','required maxlength="100" autocomplete="off"')}${field(t('Username'),'username','text','required minlength="3" maxlength="80" autocomplete="off" spellcheck="false" autocapitalize="none"')}</div><p class="admin-help">${t("Use 3–80 letters, numbers or . _ @ + - characters for the username.")}</p><div class="team-permissions">${icon('lock',17)}<p>${permissions()}</p></div>`:`<p>${t("This signs out")} ${esc(user.displayName)} ${t("and makes them choose a new personal password at their next login.")}${user.enabled?'':t(' Their account stays disabled until you enable it.')}</p>`}<div class="form-grid">${passwordInputs()}</div><p class="admin-help">${t("Use a temporary password you can share privately. It is never shown again after saving.")}</p>${errors}<div class="modal-actions"><button class="button secondary" type="button" data-cancel>${t("Cancel")}</button><button class="button primary" type="submit">${adding?t('Add user'):t('Reset password')} ${icon('check',16)}</button></div></form>`);
    dialog.querySelector('[data-cancel]').addEventListener('click',closeModal);
    dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();void save(event.target,async()=>{
      const values=Object.fromEntries(new FormData(event.target));validatePasswords(values);
      if(adding&&(!values.displayName.trim()||!values.username.trim()))throw Error(t('Enter the person’s name and a username.'));
      const body=adding?{displayName:values.displayName.trim(),username:values.username.trim(),temporaryPassword:values.temporaryPassword}:{temporaryPassword:values.temporaryPassword};
      const result=await api('/api/admin/users'+(adding?'':'/'+user.id),{method:adding?'POST':'PATCH',body});
      event.target.reset();closeModal();await draw();toast(adding?t('User added. Share their username and temporary password privately.'):t('Password reset. Share the new temporary password privately.'));
      root.querySelector('#team-list').insertAdjacentHTML('beforebegin',`<p class="admin-account-notice" role="status">${adding?t('Account created'):t('Password reset')} ${t("for")} <strong>${esc(result.user.username)}</strong>${t(". They sign in at")} <a href="/painting/admin">/painting/admin</a> ${t("and must set their own password before opening business records. No email was sent.")}</p>`);
    });});
  }
  function toggleUser(user) {
    const enabling=!user.enabled;
    const dialog=modal(enabling?t('Enable this user?'):t('Disable this user?'),`<p>${enabling?esc(t('Allow {name} to sign in to MT decoration again.', {name: user.displayName})):esc(t('{name} will be signed out and unable to log in. Their business records will stay in the workspace.', {name: user.displayName}))}</p><form>${errors}<div class="modal-actions"><button type="button" class="button secondary" data-cancel>${t("Cancel")}</button><button type="submit" class="button primary">${enabling?t('Enable user'):t('Disable user')}</button></div></form>`);
    dialog.querySelector('[data-cancel]').addEventListener('click',closeModal);
    dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();void save(event.target,async()=>{await api('/api/admin/users/'+user.id,{method:'PATCH',body:{enabled:enabling}});closeModal();await draw();toast(enabling?t('User enabled.'):t('User disabled and signed out.'));});});
  }
  function removeUser(user) {
    const dialog=modal(t('Remove this user account?'),`<p>${t("Remove access for")} <strong>${esc(user.displayName)}</strong> (${esc(user.username)}${t(")? Their login will be deleted and existing sessions ended. Customer records, jobs and calendar entries will stay in the business.")}</p><form>${errors}<div class="modal-actions"><button type="button" class="button secondary" data-cancel>${t("Keep user")}</button><button type="submit" class="button danger">${t("Remove user")}</button></div></form>`);
    dialog.querySelector('[data-cancel]').addEventListener('click',closeModal);
    dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();void save(event.target,async()=>{await api('/api/admin/users/'+user.id,{method:'DELETE'});closeModal();await draw();toast(t('User access removed. Business records are unchanged.'));});});
  }
  root.querySelector('#team-add').addEventListener('click',()=>passwordForm(null));
  try{await draw();}catch(problem){root.querySelector('#team-list').innerHTML=`<p class="empty-state" role="alert">${esc(problem.message)}</p>`;}
}
