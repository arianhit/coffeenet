const storageKey = 'painting-admin-language';
let language = 'en';
let dictionary = {};

export async function setAdminLanguage(next) {
  if (next === 'fa') dictionary = (await import('./admin-fa.js?v=20261110-sidebar')).default;
  language = next === 'fa' ? 'fa' : 'en';
  document.documentElement.lang = language === 'fa' ? 'fa-IR' : 'en-GB';
  document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
}

export function adminPreference() {
  try { return localStorage.getItem(storageKey) === 'fa' ? 'fa' : 'en'; }
  catch { return language; }
}

export const adminLocale = () => language === 'fa' ? 'fa-IR-u-ca-gregory' : 'en-GB';

export function t(text, values) {
  const message = language === 'fa' && Object.hasOwn(dictionary, text) ? dictionary[text] : text;
  return values ? message.replace(/\{(\w+)\}/g, (placeholder, key) => values[key] ?? placeholder) : message;
}

export function adminLanguageSwitch() {
  return `<div class="admin-language" role="group" aria-label="${t('Workspace language')}">
    <button type="button" lang="en" data-admin-language="en" aria-pressed="${language === 'en'}">English</button>
    <button type="button" lang="fa" dir="rtl" data-admin-language="fa" aria-pressed="${language === 'fa'}">فارسی</button>
  </div>`;
}

export function bindAdminLanguage(root, rerender) {
  const group = root.querySelector('.admin-language');
  group?.addEventListener('click', async event => {
    const button = event.target.closest('[data-admin-language]');
    if (!button || button.dataset.adminLanguage === language) return;
    const next = button.dataset.adminLanguage;
    try {
      await setAdminLanguage(next);
      try { localStorage.setItem(storageKey, next); } catch { /* The current workspace can still switch. */ }
      await rerender();
      root.querySelector(`[data-admin-language="${next}"]`)?.focus();
    } catch {
      group.setAttribute('aria-label', t('Language change failed. Please try again.'));
    }
  });
}
