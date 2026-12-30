import { adminPreference, setAdminLanguage, t } from './admin-language.js?v=20261110-sidebar';

export const STAGES = ['Request Received','Under Review','Quote Prepared or Sent','Quote Accepted','Job Scheduled','Work in Progress','Completed'];
let csrf = '';
let renderSequence = 0;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export async function api(path, options = {}) {
  let endpoint = path.startsWith('/api/') ? path.replace('/api/', '/api/painting/') : path;
  if (path === '/api/session') endpoint = '/api/auth/session';
  if (path === '/api/login') endpoint = '/api/auth/login';
  if (path === '/api/logout') endpoint = '/api/auth/logout';
  if (path === '/api/password') endpoint = '/api/auth/password';
  if (!csrf && (path === '/api/login' || options.method && options.method !== 'GET')) {
    const session = await fetch('/api/auth/session', {credentials:'same-origin'}).then(r => r.json());
    csrf = session.csrfToken || '';
  }
  const headers = new Headers(options.headers || {});
  if (csrf) headers.set('X-CSRF-TOKEN', csrf);
  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) { headers.set('Content-Type','application/json'); body = JSON.stringify(body); }
  const response = await fetch(endpoint, {...options, body, headers, credentials:'same-origin', signal:options.signal || AbortSignal.timeout(45000)});
  const text = await response.text();
  let result;
  try { result = text ? JSON.parse(text) : {}; } catch { result = {}; }
  if (!response.ok) {
    const validation = result.errors ? Object.values(result.errors).flat().join(' ') : '';
    const error = new Error(t(result.error || result.detail || validation || (response.status === 401 ? 'Please sign in to your CoffeeNet owner account.' : response.status === 429 ? 'Please wait a moment before trying again.' : 'The request could not be completed. Please try again.')));
    error.status = response.status; error.data = result; error.conflicts = result.conflicts; throw error;
  }
  if (result.csrfToken) { csrf = result.csrfToken; result.csrf = csrf; }
  if (path === '/api/login') {
    const session = await api('/api/session');
    return {...result, ...session};
  }
  if (path === '/api/logout' || path === '/api/password') csrf = '';
  return result;
}

const paths = {
  camera:'M3 6h4l2-3h6l2 3h4v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  flooring:'M3 4h18v16H3zM3 9h18M3 15h18M9 4v5m6 0v6m-6 0v5',
  tool:'m14.7 6.3 3 3 4-4a6 6 0 0 1-7.7 7.7l-7.1 7.1a2.1 2.1 0 0 1-3-3L11 10a6 6 0 0 1 7.7-7.7z',
  home:'m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  inbox:'M3 4h18v16H3zM3 13h5l2 3h4l2-3h5', briefcase:'M3 7h18v14H3zM8 7V3h8v4M3 12a24 24 0 0 0 18 0M12 12v3',
  calendar:'M3 5h18v16H3zM7 3v4M17 3v4M3 11h18M8 15h1M15 15h1',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.9M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L2 9.6l6.2-.9Z',
  settings:'m10 3-1 3-3 1-3 3 2 2-1 3 3 3 3-1 2 2 3-1 1-3 3-1v-4l-3-1-1-3h-3l-1-3Zm5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  arrow:'M4 12h16m-6-6 6 6-6 6', arrowUp:'M6 18 18 6M6 6h12v12', plus:'M12 5v14M5 12h14', search:'M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4', chevron:'m9 5 7 7-7 7', check:'m5 12 4 4L19 6', close:'m6 6 12 12M6 18 18 6', menu:'M4 6h16M4 12h16M4 18h16',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6', image:'M3 3h18v18H3zM3 16l6-6 12 11M17 7h.01', logout:'M9 3H3v18h6M10 12h11m-5-5 5 5-5 5',
  phone:'M5 3H3v5c0 7.2 5.8 13 13 13h5v-4l-6-2-2 3a16 16 0 0 1-7-7l3-2-2-6Z', mail:'M3 5h18v14H3zM3 5l9 7 9-7', clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  pin:'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  paint:'M4 3h13v7H4zM17 6h4v8H11v7M8 18h6v4H8z', external:'M14 3h7v7M21 3 10 14M10 3H3v18h18v-7', more:'M5 12h.01M12 12h.01M19 12h.01', trash:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  edit:'m15 4 5 5-11 11-6 1 1-6ZM13 6l5 5', copy:'M8 8h13v13H8zM16 8V3H3v13h5', lock:'M5 10h14v11H5zM8 10V6a4 4 0 1 1 8 0v4', filter:'M3 4h18l-7 8v7l-4 2v-9Z', download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4'
};
export function icon(name, size=20) { return `<svg width="${Number(size)||20}" height="${Number(size)||20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.paint}"/></svg>`; }

export function toast(message, type='success') {
  const root = document.getElementById('toasts');
  const item = document.createElement('div'); item.className = `toast ${type}`;
  item.innerHTML = `${icon(type === 'error' ? 'close' : 'check',18)}<span>${esc(t(message))}</span>`;
  root.append(item); setTimeout(()=>item.remove(), 5500);
}
export function closeModal() { document.querySelectorAll('dialog.app-modal').forEach(dialog => { dialog.close(); dialog.remove(); }); }
export function modal(title, content, onReady) {
  closeModal();
  const dialog = document.createElement('dialog'); dialog.className = 'app-modal';
  dialog.innerHTML = `<header class="modal-header"><h2>${esc(title)}</h2><button type="button" class="icon-button modal-close" aria-label="Close dialog">${icon('close')}</button></header><div class="modal-body">${content}</div>`;
  document.body.append(dialog);
  dialog.querySelector('.modal-close').addEventListener('click', closeModal);
  dialog.addEventListener('click', e => {if (e.target===dialog && (e.clientX<dialog.getBoundingClientRect().left || e.clientX>dialog.getBoundingClientRect().right || e.clientY<dialog.getBoundingClientRect().top || e.clientY>dialog.getBoundingClientRect().bottom)) closeModal();});
  dialog.addEventListener('close',()=>dialog.remove());
  dialog.showModal(); onReady?.(dialog); return dialog;
}
export function formData(form) { return Object.fromEntries(new FormData(form).entries()); }
export function navigate(path) {
  if (!path.startsWith('/painting')) path = '/painting' + (path === '/' ? '' : path);
  closeModal(); history.pushState({},'',path); render(); window.scrollTo({top:0,behavior:'instant'});
}
async function render() {
  const sequence = ++renderSequence;
  const root = document.getElementById('app');
  const path = location.pathname.replace(/^\/painting/, '').replace(/\/index\.html$/, '').replace(/\/$/, '') || '/';
  document.body.classList.toggle('owner-view', path.startsWith('/admin'));
  try {
    await setAdminLanguage(path.startsWith('/admin') ? adminPreference() : 'en');
    if (sequence !== renderSequence) return;
    if (path.startsWith('/admin')) {
      const module = await import('./admin.js?v=20261110-sidebar'); if(sequence !== renderSequence) return; await module.renderAdmin(path, root);
    } else {
      const module = await import('./public.js?v=20261110-sidebar'); if(sequence !== renderSequence) return; await module.renderPublic(path, root);
    }
  } catch (error) {
    if (sequence !== renderSequence) return;
    root.innerHTML = `<main class="fatal-error"><span class="brand-mark">M<span>.</span></span><h1>${t('Let’s get you back on track.')}</h1><p role="alert">${esc(t(error.message))}</p><button class="button primary" id="retry-page">${t('Try again')} ${icon('arrow')}</button><a href="/">${t('Back to CoffeeNet')}</a></main>`;
    root.querySelector('#retry-page').addEventListener('click',render);
  }
}
document.addEventListener('click',event=>{
  const anchor = event.target.closest('a');
  if(!anchor || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button!==0 || anchor.target || anchor.hasAttribute('download')) return;
  const url = new URL(anchor.href,location.href);
  if(url.origin===location.origin && (url.pathname==='/painting' || url.pathname.startsWith('/painting/')) && !/\.(jpg|png|webp|svg|txt|css|js)$/.test(url.pathname)) {
    if(url.hash && url.pathname===location.pathname && url.search===location.search) return;
    event.preventDefault(); navigate(url.pathname+url.search+url.hash);
  }
});
window.addEventListener('popstate',()=>{closeModal(); render();});
render();
