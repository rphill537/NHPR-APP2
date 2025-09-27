// Basic single-file SPA logic + PWA registration
const $ = (sel, el=document) => el.querySelector(sel);
const $$ = (sel, el=document) => [...el.querySelectorAll(sel)];

const state = {
  view: 'home',
  sites: [],
  projects: [],
  docs: []
};

async function init() {
  // Register service worker for offline support
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/service-worker.js');
      console.log('Service worker registered');
    } catch (e) {
      console.warn('Service worker failed', e);
    }
  }

  // Load data
  state.sites = await fetchJSON('data/sites.json');
  state.projects = await fetchJSON('data/projects.json');
  state.docs = await fetchJSON('data/docs.json');

  // Wire up tabs
  $$('.tab-button').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.tab-button').forEach(b => b.setAttribute('aria-selected', 'false'));
      btn.setAttribute('aria-selected', 'true');
      state.view = btn.dataset.view;
      render();
    });
  });

  render();
}

async function fetchJSON(path) {
  try {
    const res = await fetch(path);
    return await res.json();
  } catch (e) {
    console.warn('Failed to load', path, e);
    return [];
  }
}

function render() {
  const app = $('#app');
  app.innerHTML = '';
  if (state.view === 'home') renderHome(app);
  if (state.view === 'sites') renderSites(app);
  if (state.view === 'projects') renderProjects(app);
  if (state.view === 'docs') renderDocs(app);
}

function renderHome(app) {
  const card = document.createElement('section');
  card.className = 'card';
  card.innerHTML = `
    <h2>Welcome</h2>
    <p>This lightweight app keeps our team's documentation and important info in one place. It works offline and can be added to your phone like a native app.</p>
    <div class="grid cols-2">
      <div>
        <h3>Quick Links</h3>
        <ul>
          <li><strong>Transmitter Sites</strong> — locations, frequencies, and notes.</li>
          <li><strong>Projects</strong> — current status and timelines.</li>
        </ul>
      </div>
      <div>
        <h3>Tips</h3>
        <ul>
          <li>On iPhone: open in Safari, tap <span class="kbd">Share</span> → <span class="kbd">Add to Home Screen</span>.</li>
          <li>On Android: open in Chrome, tap <span class="kbd">⋮</span> → <span class="kbd">Install app</span>.</li>
        </ul>
      </div>
    </div>
  `;
  app.appendChild(card);
}

function renderSites(app) {
  const wrapper = document.createElement('section');
  wrapper.className = 'card';

  const header = document.createElement('div');
  header.style.display = 'flex'; header.style.justifyContent='space-between'; header.style.alignItems='center'; header.style.gap='8px';
  header.innerHTML = `<h2 style="margin:0">Transmitter Sites</h2>`;
  const tools = document.createElement('div');
  tools.style.display='flex'; tools.style.gap='8px'; tools.style.flexWrap='wrap';

  const btnExport = document.createElement('button'); btnExport.className='tab-button'; btnExport.textContent='Export JSON';
  btnExport.addEventListener('click', () => downloadJSON('sites.json', state.sites));

  const inputImport = document.createElement('input'); inputImport.type='file'; inputImport.accept='.json,application/json'; inputImport.style.display='none';
  const btnImport = document.createElement('button'); btnImport.className='tab-button'; btnImport.textContent='Import JSON';
  btnImport.addEventListener('click', () => inputImport.click());
  inputImport.addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; if(!file) return;
    const text = await file.text();
    try { const data = JSON.parse(text); if(Array.isArray(data)){ state.sites = data; saveLocal('sites', state.sites); render(); } } catch(e){ alert('Invalid JSON'); }
  });

  const btnAdd = document.createElement('button'); btnAdd.className='tab-button'; btnAdd.textContent='Add Row';
  btnAdd.addEventListener('click', () => {
    state.sites.unshift({callsign:'',frequency:'',site:'',city:'',notes:''});
    saveLocal('sites', state.sites); render();
  });

  tools.append(btnExport, btnImport, btnAdd, inputImport);
  if (!editMode){ btnAdd.disabled=true; btnImport.disabled=false; } else { btnAdd.disabled=false; }
  header.appendChild(tools);
  wrapper.appendChild(header);

  const search = document.createElement('input');
  search.className = 'input';
  search.placeholder = 'Search by callsign, frequency, city, or notes…';
  search.addEventListener('input', () => list());

  const tableWrap = document.createElement('div');
  const table = document.createElement('table'); table.className = 'table';
  table.innerHTML = `
    <thead>
      <tr>
        <th>Call</th><th>Freq</th><th>Site</th><th>City</th><th>Notes</th>${editMode?'<th></th>':''}
      </tr>
    </thead>
    <tbody></tbody>
  `;
  tableWrap.appendChild(table);

  wrapper.appendChild(search);
  wrapper.appendChild(document.createElement('br'));
  wrapper.appendChild(tableWrap);
  app.appendChild(wrapper);

  function update(i, key, val){ state.sites[i][key]=val; saveLocal('sites', state.sites); }

  function list() {
    const q = search.value.toLowerCase().trim();
    const body = table.querySelector('tbody');
    body.innerHTML = '';
    state.sites
      .filter(s => !q || JSON.stringify(s).toLowerCase().includes(q))
      .forEach((s, i) => {
        const tr = document.createElement('tr');
        const cells = ['callsign','frequency','site','city','notes'].map(k => {
          if (!editMode) return `<td>${s[k]||''}</td>`;
          return `<td><input class="input" value="${(s[k]||'').replace(/"/g,'&quot;')}" data-key="${k}" data-idx="${i}"></td>`;
        }).join('');
        tr.innerHTML = cells + (editMode?`<td><button class="tab-button" data-del="${i}">Delete</button></td>`:''); 
        body.appendChild(tr);
      });

    if (editMode){
      body.querySelectorAll('input').forEach(inp => {
        inp.addEventListener('input', e => {
          update(parseInt(inp.dataset.idx), inp.dataset.key, inp.value);
        });
      });
      body.querySelectorAll('[data-del]').forEach(btn => {
        btn.addEventListener('click', e => {
          const i = parseInt(btn.dataset.del); state.sites.splice(i,1); saveLocal('sites', state.sites); list();
        });
      });
    }
  }
  list();
}

function renderProjects(app)(app) {
  const wrapper = document.createElement('section');
  wrapper.className = 'card';

  const search = document.createElement('input');
  search.className = 'input';
  search.placeholder = 'Search projects…';
  search.addEventListener('input', () => list());

  const table = document.createElement('table'); table.className = 'table';
  table.innerHTML = `
    <thead>
      <tr>
        <th>Project</th><th>Status</th><th>Owner</th><th>Start</th><th>Target</th><th>Notes</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

  wrapper.appendChild(search);
  wrapper.appendChild(document.createElement('br'));
  wrapper.appendChild(table);
  app.appendChild(wrapper);

  function badge(status) {
    const s = String(status || '').toLowerCase();
    const el = document.createElement('span');
    el.className = 'badge';
    el.textContent = s || 'n/a';
    return el.outerHTML;
  }

  function list() {
    const q = search.value.toLowerCase().trim();
    const body = table.querySelector('tbody');
    body.innerHTML = '';
    state.projects
      .filter(p => !q || JSON.stringify(p).toLowerCase().includes(q))
      .forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${p.name || ''}</td>
          <td>${badge(p.status)}</td>
          <td>${p.owner || ''}</td>
          <td>${p.start_date || ''}</td>
          <td>${p.target_date || ''}</td>
          <td>${p.notes || ''}</td>
        `;
        body.appendChild(tr);
      });
  }
  list();
}

init();


function renderDocs(app) {
  const wrap = document.createElement('section');
  wrap.className = 'card';
  wrap.innerHTML = `<h2>Documents</h2>
  <p class="footer-note">Files added from your BROADCAST-DOCUMENTATION upload.</p>`;

  const list = document.createElement('div');
  list.className = 'grid';

  (state.docs || []).forEach(d => {
    const item = document.createElement('div');
    item.className = 'card';
    item.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>${d.title || 'Document'}</strong><br>
          <span class="badge">${(d.ext || '').replace('.','').toUpperCase()}</span>
        </div>
        <a href="${d.filename}" class="kbd" download>Open / Download</a>
      </div>
    `;
    list.appendChild(item);
  });

  if (!state.docs || state.docs.length === 0) {
    list.innerHTML = '<p>No docs yet.</p>';
  }

  wrap.appendChild(list);
  app.appendChild(wrap);
}
