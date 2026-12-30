import { api, esc, icon, toast } from './app.js?v=20261110-sidebar';
import { adminLocale, t } from './admin-language.js?v=20261110-sidebar';

export async function renderEmailSettings(root, canManage) {
  try {
    const status = await api('/api/admin/email-notifications'), s = status.delivery, q = status.queue;
    const label = !s.enabled ? t('Paused') : !s.configured ? t('Gmail setup required') : s.lastTestAccepted === false ? t('Check the app password') : t('Sending enabled');
    root.innerHTML = `<section class="card admin-settings-section admin-email-settings"><div><h2>${t("Quote email alerts")}</h2><p>${t("Receive an email whenever a customer sends a new quote request.")}</p><span class="badge">${esc(label)}</span></div><div>
      <dl class="admin-email-addresses"><div><dt>${t("From")}</dt><dd>${esc(s.sender)}</dd></div><div><dt>${t("To")}</dt><dd>${esc(s.recipient)}</dd></div></dl>
      <p class="admin-help">${q.sent} ${t("accepted for delivery ·")} ${q.pending} ${t("waiting")}${q.retrying?` · ${q.retrying} ${t('retrying')}`:''}${t(". New requests are saved before email is sent. Failed deliveries retry automatically while email alerts are enabled.")}</p>
      ${s.lastTestAt?`<p class="admin-help">${t("Last test:")} ${s.lastTestAccepted?t('accepted by Gmail'):t('not accepted')} · ${esc(new Date(s.lastTestAt).toLocaleString(adminLocale(),{timeZone:'Europe/London'}))} ${t("UK time.")}</p>`:''}
      ${canManage?`<form id="admin-email-form"><label class="admin-check"><input type="checkbox" name="enabled" ${s.enabled?'checked':''}> ${t("Send email for every new quote request")}</label>
        <label class="field"><span>${s.hasCredential?t('Replace Gmail app password (optional)'):t('Gmail app password')}</span><input type="password" name="appPassword" aria-label="${t("Gmail app password")}" autocomplete="new-password" maxlength="128" placeholder="${s.hasCredential?t('Leave blank to keep the saved password'):t('Enter the app password for the sending account')}"><small>${t("Enter the app password for")} ${esc(s.sender)}${t(", not your normal Google password. It is encrypted on the server and is never shown again.")}</small></label>
        <a class="admin-text-link" href="https://support.google.com/accounts/answer/185833" target="_blank" rel="noopener noreferrer">${t("How to create a Google app password")} ${icon('external',14)}</a>
        <p role="alert" hidden></p><div class="admin-email-actions"><button type="submit" class="button primary">${t("Save email settings")}</button><button type="button" id="admin-email-test" class="button secondary" ${s.configured?'':'disabled'}>${t("Send test email")}</button></div>
      </form>`:`<p class="admin-help">${t("The CoffeeNet owner can configure or change the sending account credential.")}</p>`}
      <p class="admin-help">${t("Emails cover newly submitted customer requests. Private tracking links, internal notes and photo attachments are not included.")}</p>
    </div></section>`;
    const form = root.querySelector('form'); if (!form) return;
    const error = form.querySelector('[role=alert]');
    form.addEventListener('submit', async event => {
      event.preventDefault(); const button = form.querySelector('[type=submit]'); button.disabled=true;error.hidden=true;
      try {
        await api('/api/admin/email-notifications',{method:'PATCH',body:{enabled:form.elements.enabled.checked,appPassword:form.elements.appPassword.value}});
        form.elements.appPassword.value='';toast(t('Email settings saved. Use Send test email to check delivery.'));await renderEmailSettings(root,canManage);
      } catch(problem) { error.textContent=problem.message;error.hidden=false; }
      finally { if(button.isConnected)button.disabled=false; }
    });
    root.querySelector('#admin-email-test').addEventListener('click', async event => {
      const button=event.currentTarget;button.disabled=true;button.textContent=t('Sending test…');error.hidden=true;
      try { await api('/api/admin/email-notifications/test',{method:'POST'});toast(t('Gmail accepted the test email for delivery. Check the recipient inbox.'));await renderEmailSettings(root,canManage); }
      catch(problem) { error.textContent=problem.message;error.hidden=false; }
      finally { if(button.isConnected){button.disabled=false;button.textContent=t('Send test email');} }
    });
  } catch(problem) { root.innerHTML=`<section class="card admin-email-settings"><h2>${t("Quote email alerts")}</h2><p role="alert">${esc(problem.message)}</p></section>`; }
}
