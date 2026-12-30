import { api, esc, icon, modal, closeModal, toast } from './app.js?v=20261110-sidebar';
import { adminLocale, t } from './admin-language.js?v=20261110-sidebar';

let cursor, view = 'week', filter = 'all', savedScroll = 8 * 60;
const hourHeight = 60;
const typeNames = { job: 'Job', appointment: 'Appointment', blocked: 'Unavailable', personal: 'Personal' };
const pad = value => String(value).padStart(2, '0');
const dayKey = value => `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
const stamp = value => `${dayKey(value)}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
const atDay = value => new Date(value + 'T00:00:00');
export function focusCalendarEvent(event) {
  if (!event?.start) return;
  cursor = atDay(event.start.slice(0,10)); filter = 'all';
  savedScroll = event.all_day ? 8 * 60 : Math.max(0,new Date(event.start).getHours()*60-60);
}
const plusDays = (value, count) => { const date = new Date(value); date.setDate(date.getDate() + count); return date; };
const time = value => new Date(value).toLocaleTimeString(adminLocale(), { hour: '2-digit', minute: '2-digit' });
function businessToday() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = name => parts.find(item => item.type === name).value;
  return atDay(`${part('year')}-${part('month')}-${part('day')}`);
}
function monday(value) { return plusDays(atDay(dayKey(value)), -((value.getDay() + 6) % 7)); }
function overlapsDay(event, day) { return new Date(event.start) < plusDays(day, 1) && new Date(event.end) > day; }
function weekLabel(start, end) {
  const sameMonth = start.getMonth() === end.getMonth();
  return sameMonth ? `${start.getDate().toLocaleString(adminLocale())}–${end.getDate().toLocaleString(adminLocale())} ${end.toLocaleDateString(adminLocale(), { month: 'long', year: 'numeric' })}`
    : `${start.toLocaleDateString(adminLocale(), { day: 'numeric', month: 'short' })} – ${end.toLocaleDateString(adminLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
function arrange(events, day) {
  const next = plusDays(day, 1);
  const items = events.filter(event => !event.all_day && overlapsDay(event, day)).map(event => ({
    event, start: new Date(event.start) <= day ? 0 : new Date(event.start).getHours() * 60 + new Date(event.start).getMinutes(),
    end: new Date(event.end) >= next ? 1440 : new Date(event.end).getHours() * 60 + new Date(event.end).getMinutes(),
  })).sort((a, b) => a.start - b.start || b.end - a.end);
  let group = [], groupEnd = -1;
  function finish() {
    const ends = [];
    for (const item of group) {
      let column = ends.findIndex(end => end <= item.start);
      if (column < 0) column = ends.length;
      item.column = column; ends[column] = item.end;
    }
    for (const item of group) item.columns = ends.length;
    group = [];
  }
  for (const item of items) {
    if (item.start >= groupEnd && group.length) finish();
    group.push(item); groupEnd = Math.max(groupEnd, item.end);
  }
  finish();
  return items;
}

export function renderCalendar(root, { events = [], records = [], onEdit, onAddJob, onSaved }) {
  if(!cursor) cursor=businessToday();
  const today = businessToday(), todayKey = dayKey(today);
  const visible = events.filter(event => (filter === 'all' || event.type === filter) && event.start && event.end);
  const start = view === 'week' ? monday(cursor) : atDay(dayKey(cursor));
  const days = Array.from({ length: view === 'week' ? 7 : 1 }, (_, index) => plusDays(start, index));
  const pending = records.filter(record => !record.archived && record.status === 'Request Received').length;
  const range = view === 'week' ? weekLabel(start, plusDays(start, 6)) : view === 'month'
    ? cursor.toLocaleDateString(adminLocale(), { month: 'long', year: 'numeric' })
    : cursor.toLocaleDateString(adminLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  let dragging = null, resizing = false, ignoreResizeClick = false, mutating = false;

  root.classList.add('admin-planner-content');
  root.innerHTML = `<section class="mc-planner" aria-label="${t("Business calendar")}">
    <header class="mc-page-heading"><div><p class="mc-eyebrow">${t("PLAN YOUR WORK")}</p><h1>${t("Your calendar")}</h1><p>${t("Jobs, appointments and time off, all in one place.")}</p></div><div class="mc-heading-actions"><button class="button secondary" id="admin-calendar-block">${icon('clock',17)} ${t("Block time")}</button><button class="button primary" id="admin-calendar-add">${icon('plus',18)} ${t("Add an event")}</button></div></header>
    ${pending ? `<a class="mc-requests-callout" href="/painting/admin/enquiries">${icon('inbox',18)} <span><strong>${t(pending === 1 ? '{count} new request' : '{count} new requests', {count:pending.toLocaleString(adminLocale())})}</strong> ${t("waiting for your review")}</span><span>${t("View requests")} ${icon('arrow',16)}</span></a>` : ''}
    <section class="mc-calendar">
      <div class="mc-toolbar"><div class="mc-toolbar-start"><button class="button secondary" id="admin-calendar-today">${t("Today")}</button><div class="mc-period-buttons"><button class="icon-button" id="admin-calendar-prev" aria-label="${t("Previous period")}">${icon('chevron',18)}</button><button class="icon-button" id="admin-calendar-next" aria-label="${t("Next period")}">${icon('chevron',18)}</button></div><h2>${esc(range)}</h2></div><div class="mc-toolbar-end"><label class="mc-date-jump"><span class="sr-only">${t("Go to date")}</span><input type="date" id="mc-date-jump" aria-label="${t("Go to date")}" value="${dayKey(cursor)}"></label><div class="mc-views" aria-label="${t("Calendar view")}">${['week','day','month','agenda'].map(name => `<button data-view="${name}" class="${view === name ? 'is-active' : ''}" aria-pressed="${view === name}">${t(name[0].toUpperCase() + name.slice(1))}</button>`).join('')}</div></div></div>
      <div class="mc-filter-bar" aria-label="${t("Filter calendar events")}">${[['all',t('Everything')],['job','Jobs'],['appointment',t('Appointments')],['blocked',t('Unavailable')],['personal',t('Personal')]].map(([value,label]) => `<button data-filter="${value}" class="${filter === value ? 'is-active' : ''}" aria-pressed="${filter === value}"><span class="mc-dot mc-dot-${value}"></span>${t(label)}</button>`).join('')}<span class="mc-timezone">${t("UK time")}</span></div>
      <div id="mc-content"></div>
    </section>
    <div class="mc-help"><span>${icon('plus',14)} ${t("Click a time to create an event")}</span><span>${icon('edit',14)} ${t("Click an event to edit · Drag to move · Drag its bottom edge to resize")}</span><button class="mc-add-job-link" id="mc-add-job">${icon('briefcase',15)} ${t("Create a job")}</button></div>
    <p class="mc-feedback" id="mc-feedback" aria-live="polite"></p>
  </section>`;
  const content = root.querySelector('#mc-content');

  function openDay(day, clock = '09:00', allDay = false) {
    const date = atDay(day), begins = new Date(`${day}T${clock}`);
    onEdit({ start: allDay ? stamp(date) : stamp(begins), end: allDay ? stamp(plusDays(date, 1)) : stamp(new Date(begins.getTime() + 60 * 60000)), all_day: allDay });
  }
  function rememberScroll() {
    const viewport = root.querySelector('.mc-viewport');
    if (viewport) savedScroll = viewport.scrollTop;
  }
  function redraw() { rememberScroll(); renderCalendar(root, { events, records, onEdit, onAddJob, onSaved }); }
  function chip(event, extra = '') {
    return `<button class="mc-all-day-event mc-type-${esc(event.type)} ${extra}" data-event="${esc(event.id)}" aria-label="${t("Edit")} ${esc(event.title)}"><span>${esc(event.title)}</span></button>`;
  }
  if (view === 'week' || view === 'day') {
    const allDay = days.map(day => visible.filter(event => event.all_day && overlapsDay(event, day)));
    const allDayHeight = Math.max(42, Math.min(5, Math.max(...allDay.map(items => items.length))) * 28 + 10);
    content.innerHTML = `<div class="mc-viewport" tabindex="0" aria-label="${view === 'week' ? t('Weekly') : t('Daily')} ${t("calendar, scroll to see other times")}"><div class="mc-week ${view === 'day' ? 'mc-single-day' : ''}" style="--mc-days:${days.length};--mc-all-day-height:${allDayHeight}px">
      <div class="mc-day-heads"><div class="mc-time-corner">GMT/BST</div>${days.map(day => `<button class="mc-day-heading ${dayKey(day) === todayKey ? 'is-today' : ''}" data-focus-day="${dayKey(day)}" aria-label="${t("Show")} ${day.toLocaleDateString(adminLocale(),{ weekday:'long',day:'numeric',month:'long' })}"><span>${day.toLocaleDateString(adminLocale(),{ weekday:'short' })}</span><strong>${day.getDate().toLocaleString(adminLocale())}</strong></button>`).join('')}</div>
      <div class="mc-all-day-row"><div class="mc-all-day-label">${t("All day")}</div>${days.map((day,index) => `<div class="mc-all-day-cell" data-all-day="${dayKey(day)}" aria-label="${t("All-day events on")} ${dayKey(day)}">${allDay[index].map(event => chip(event)).join('')}<button class="mc-add-all-day" data-add-all-day="${dayKey(day)}" aria-label="${t("Add all-day event on")} ${dayKey(day)}">${icon('plus',13)}</button></div>`).join('')}</div>
      <div class="mc-time-body"><div class="mc-time-labels">${Array.from({length:24},(_,hour) => `<span style="top:${hour * hourHeight}px">${new Date(2000, 0, 1, hour).toLocaleTimeString(adminLocale(), {hour:'2-digit', minute:'2-digit', hourCycle:'h23'})}</span>`).join('')}</div>
      ${days.map((day,dayIndex) => {
        const key = dayKey(day);
        const nowParts = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
        const nowMinutes = Number(nowParts.find(part => part.type === 'hour').value) * 60 + Number(nowParts.find(part => part.type === 'minute').value);
        return `<div class="mc-day-column ${key === todayKey ? 'is-today' : ''}" data-column="${key}">${Array.from({length:48},(_,slot) => {
          const clock = `${pad(Math.floor(slot / 2))}:${slot % 2 ? '30' : '00'}`;
          return `<button class="mc-slot" data-slot="${key}T${clock}" data-day-index="${dayIndex}" data-slot-index="${slot}" tabindex="${slot === 18 ? '0' : '-1'}" style="top:${slot * hourHeight / 2}px" aria-label="${t("Add event")} ${day.toLocaleDateString(adminLocale(),{ weekday:'long',day:'numeric',month:'long' })}, ${clock}"></button>`;
        }).join('')}
        ${arrange(visible,day).map(({event,start,end,column,columns}) => `<div class="mc-event mc-type-${esc(event.type)}" data-drag-event="${esc(event.id)}" draggable="true" style="top:${start}px;height:${Math.max(27,end-start)}px;left:calc(${column / columns * 100}% + 3px);width:calc(${100 / columns}% - 6px)" role="group" aria-label="${esc(event.title)}, ${time(event.start)} ${t("to")} ${time(event.end)}"><button class="mc-event-open" data-event="${esc(event.id)}" aria-label="${t("Edit")} ${esc(event.title)}, ${time(event.start)} ${t("to")} ${time(event.end)}"><strong>${esc(event.title)}</strong><span>${time(event.start)} – ${time(event.end)}</span><small>${t(typeNames[event.type] || 'Event')}</small></button><button class="mc-resize-handle" data-resize="${esc(event.id)}" aria-label="${t("Extend")} ${esc(event.title)} ${t("by 30 minutes")}" title="${t("Drag to change duration; click to add 30 minutes")}"></button></div>`).join('')}
        ${key === todayKey ? `<div class="mc-now-line" style="top:${nowMinutes}px" aria-hidden="true"><span></span></div>` : ''}</div>`;
      }).join('')}</div></div></div>`;
    const viewport = content.querySelector('.mc-viewport');
    viewport.scrollTop = savedScroll;
    if (view === 'week' && viewport.clientWidth < 800) {
      const todayIndex = days.findIndex(day => dayKey(day) === todayKey);
      if (todayIndex > 0) { const column=content.querySelector('[data-column="'+todayKey+'"]'); viewport.scrollLeft=Math.max(0,(column?.offsetLeft||0)-69); }
    }
    content.querySelectorAll('[data-slot]').forEach(button => {
      button.addEventListener('click', () => openDay(button.dataset.slot.slice(0,10), button.dataset.slot.slice(11)));
      button.addEventListener('keydown', event => {
        const direction = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
        if (!direction) return;
        event.preventDefault();
        const dayIndex = Number(button.dataset.dayIndex) + direction[0], slot = Number(button.dataset.slotIndex) + direction[1];
        content.querySelector(`[data-day-index="${dayIndex}"][data-slot-index="${slot}"]`)?.focus();
      });
      button.addEventListener('dragover', event => { if (dragging) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; button.classList.add('is-drop-target'); } });
      button.addEventListener('dragleave', () => button.classList.remove('is-drop-target'));
      button.addEventListener('drop', event => {
        event.preventDefault(); button.classList.remove('is-drop-target');
        const original = events.find(item => item.id === dragging);
        if (!original) return;
        const nextStart = new Date(button.dataset.slot), duration = new Date(original.end) - new Date(original.start);
        void updateEvent(original, {start: stamp(nextStart), end:stamp(new Date(nextStart.getTime()+duration))}, t('Event moved'));
        dragging = null;
      });
    });
    content.querySelectorAll('[data-column]').forEach(column => {
      const dropMinute = event => Math.max(0, Math.min(47, Math.floor((event.clientY-column.getBoundingClientRect().top)/30))) * 30;
      column.addEventListener('dragover', event => {
        if(!dragging)return;
        event.preventDefault();event.dataTransfer.dropEffect='move';
        content.querySelectorAll('.is-drop-target').forEach(item=>item.classList.remove('is-drop-target'));
        column.querySelector('[data-slot-index="'+(dropMinute(event)/30)+'"]')?.classList.add('is-drop-target');
      });
      column.addEventListener('drop', event => {
        if(!dragging)return;
        event.preventDefault();
        const original=events.find(item=>item.id===dragging), minute=dropMinute(event);
        if(!original)return;
        const nextStart=new Date(column.dataset.column+'T'+pad(Math.floor(minute/60))+':'+pad(minute%60));
        const duration=new Date(original.end)-new Date(original.start);
        void updateEvent(original,{start:stamp(nextStart),end:stamp(new Date(nextStart.getTime()+duration))},t('Event moved'));
        dragging=null;
      });
    });
    content.querySelectorAll('[data-drag-event]').forEach(element => {
      element.addEventListener('dragstart', event => {
        if (resizing || mutating) { event.preventDefault(); return; }
        dragging = element.dataset.dragEvent; event.dataTransfer.effectAllowed='move'; event.dataTransfer.setData('text/plain',dragging); element.classList.add('is-dragging');
      });
      element.addEventListener('dragend', () => { dragging=null; element.classList.remove('is-dragging'); content.querySelectorAll('.is-drop-target').forEach(item=>item.classList.remove('is-drop-target')); });
    });
    content.querySelectorAll('[data-resize]').forEach(handle => {
      const original = events.find(item=>item.id===handle.dataset.resize);
      handle.addEventListener('click', event => { event.stopPropagation(); if(ignoreResizeClick){ignoreResizeClick=false;return;} void resizeEvent(original,30); });
      handle.addEventListener('keydown', event => { if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();event.stopPropagation();void resizeEvent(original,event.key==='ArrowDown'?30:-30);} });
      handle.addEventListener('pointerdown', event => {
        if(event.button!==0||mutating)return;
        event.stopPropagation(); resizing=true; ignoreResizeClick=false;
        const beginY=event.clientY, container=handle.closest('.mc-event'), initialHeight=container.style.height;
        let minutes=0;
        handle.setPointerCapture(event.pointerId);
        const move = current => {
          minutes=Math.round((current.clientY-beginY)/30)*30;
          const duration=(new Date(original.end)-new Date(original.start))/60000;
          minutes=Math.max(30-duration,minutes);
          container.style.height=Math.max(27,parseFloat(initialHeight)+minutes)+'px';
          handle.title='End '+time(new Date(new Date(original.end).getTime()+minutes*60000));
        };
        const finish = () => {
          resizing=false;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',cancel);
          if(minutes){ignoreResizeClick=true;container.style.height=initialHeight;void resizeEvent(original,minutes);}
        };
        const cancel=()=>{minutes=0;container.style.height=initialHeight;finish();};
        handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',cancel);
      });
    });
    content.querySelectorAll('[data-add-all-day]').forEach(button=>button.addEventListener('click',()=>openDay(button.dataset.addAllDay,'00:00',true)));
    content.querySelectorAll('[data-focus-day]').forEach(button=>button.addEventListener('click',()=>{cursor=atDay(button.dataset.focusDay);view='day';savedScroll=8*60;redraw();}));
  } else if (view === 'month') {
    const first = new Date(cursor.getFullYear(),cursor.getMonth(),1), monthStart=monday(first);
    content.innerHTML=`<div class="mc-month-weekdays">${[t('Mon'),t('Tue'),t('Wed'),t('Thu'),t('Fri'),t('Sat'),t('Sun')].map(day=>`<span>${day}</span>`).join('')}</div><div class="mc-month-grid">${Array.from({length:42},(_,index)=>{
      const day=plusDays(monthStart,index),key=dayKey(day),items=visible.filter(event=>overlapsDay(event,day));
      return `<section class="mc-month-cell ${day.getMonth()!==cursor.getMonth()?'is-outside':''} ${key===todayKey?'is-today':''}"><button class="mc-month-day" data-month-day="${key}" aria-label="${t("Show")} ${key}">${day.getDate().toLocaleString(adminLocale())}</button>${items.slice(0,3).map(event=>`<button class="mc-month-event mc-type-${esc(event.type)}" data-event="${esc(event.id)}"><span>${event.all_day?'':time(event.start)}</span> ${esc(event.title)}</button>`).join('')}${items.length>3?`<button class="mc-more" data-month-day="${key}">+${items.length-3} ${t("more")}</button>`:''}</section>`;
    }).join('')}</div>`;
    content.querySelectorAll('[data-month-day]').forEach(button=>button.addEventListener('click',()=>{cursor=atDay(button.dataset.monthDay);view='day';savedScroll=8*60;redraw();}));
  } else {
    const sorted=visible.filter(event=>new Date(event.end)>atDay(dayKey(cursor))).sort((a,b)=>a.start.localeCompare(b.start));
    content.innerHTML=`<div class="admin-agenda mc-agenda">${sorted.map(event=>`<button class="admin-agenda-row mc-agenda-row" data-event="${esc(event.id)}"><span class="mc-agenda-date"><strong>${new Date(event.start).getDate().toLocaleString(adminLocale())}</strong>${new Date(event.start).toLocaleDateString(adminLocale(),{month:'short',weekday:'short'})}</span><span class="mc-dot mc-dot-${esc(event.type)}"></span><span class="mc-agenda-time">${event.all_day?t('All day'):time(event.start)+' – '+time(event.end)}</span><span><strong>${esc(event.title)}</strong><small>${t(typeNames[event.type] || 'Event')}</small></span>${icon('chevron',17)}</button>`).join('')||`<div class="empty-state"><h3>${t("No upcoming events")}</h3><p>${t("Add an appointment, schedule a job or block time using the buttons above.")}</p></div>`}</div>`;
  }
  content.querySelectorAll('[data-event]').forEach(button=>button.addEventListener('click',()=>{rememberScroll();onEdit(events.find(event=>event.id===button.dataset.event));}));
  root.querySelector('#admin-calendar-add').addEventListener('click',()=>openDay(dayKey(cursor)));
  root.querySelector('#admin-calendar-block').addEventListener('click',()=>onEdit({type:'blocked',title:'Unavailable',all_day:true,start:stamp(cursor),end:stamp(plusDays(cursor,1))}));
  root.querySelector('#mc-add-job').addEventListener('click',onAddJob);
  root.querySelector('#admin-calendar-today').addEventListener('click',()=>{cursor=businessToday();savedScroll=8*60;redraw();});
  root.querySelector('#admin-calendar-prev').addEventListener('click',()=>move(-1));
  root.querySelector('#admin-calendar-next').addEventListener('click',()=>move(1));
  root.querySelector('#mc-date-jump').addEventListener('change',event=>{if(/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)){cursor=atDay(event.target.value);savedScroll=8*60;redraw();}});
  root.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{view=button.dataset.view;savedScroll=8*60;redraw();}));
  root.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;redraw();}));
  function move(direction) {
    cursor=view==='month'?new Date(cursor.getFullYear(),cursor.getMonth()+direction,1):plusDays(cursor,direction*(view==='week'?7:view==='agenda'?30:1));
    redraw();
  }
  async function resizeEvent(event, minutes) {
    const end=new Date(new Date(event.end).getTime()+minutes*60000);
    if(end<=new Date(event.start)){toast(t('An event must last at least 30 minutes.'),'error');return;}
    await updateEvent(event,{end:stamp(end)},t('Duration updated'));
  }
  async function updateEvent(event, changes, success, allowOverlap=false) {
    if(mutating)return;
    mutating=true;rememberScroll();
    root.querySelector('#mc-feedback').textContent=t('Saving calendar…');
    try {
      await api('/api/admin/events/'+event.id,{method:'PATCH',body:{...changes,allow_overlap:allowOverlap}});
      toast(success+'.');await onSaved();
    } catch(problem) {
      root.querySelector('#mc-feedback').textContent='';
      if(problem.status===409) {
        const dialog=modal(t('This time overlaps another event'),`<p>${t("Your original event has not moved. Do you want to allow this overlap?")}</p><ul>${(problem.conflicts||problem.data?.conflicts||[]).map(item=>`<li>${esc(item.title)} · ${time(item.start)}–${time(item.end)}</li>`).join('')}</ul><div class="modal-actions"><button class="button secondary" data-cancel>${t("Keep original time")}</button><button class="button primary" data-allow>${t("Allow overlap")}</button></div>`);
        dialog.querySelector('[data-cancel]').addEventListener('click',closeModal);
        dialog.querySelector('[data-allow]').addEventListener('click',()=>{closeModal();void updateEvent(event,changes,success,true);});
      } else toast(problem.message,'error');
    } finally {mutating=false;}
  }
}
