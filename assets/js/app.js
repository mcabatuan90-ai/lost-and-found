
(function(){
  const API = () => window.APP_CONFIG?.API_BASE_URL?.replace(/\/$/, '') || '';

  // Shortcuts
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  // Elements
  const topbar = $('#topbar');
  const mainNav = $('#mainNav');
  const sessionInfo = $('#sessionInfo');
  const statusBar = $('#statusBar');

  // Nav handlers
  mainNav.addEventListener('click', (e)=>{
    if(e.target.matches('button[data-target]')){
      const t = e.target.getAttribute('data-target');
      showPage(t);
    }
  });
  document.body.addEventListener('click',(e)=>{
    const link = e.target.closest('[data-link]');
    if(link){ e.preventDefault(); showPage(link.getAttribute('data-link')); }
  });

  // Forms
  $('#loginForm')?.addEventListener('submit', onLogin);
  $('#registerForm')?.addEventListener('submit', onRegister);
  $('#reportForm')?.addEventListener('submit', onReport);
  $('#btnLogout')?.addEventListener('click', logout);
  $('#btnReset')?.addEventListener('click', resetFrontend);
  $('#itemImage')?.addEventListener('change', previewImage);

  function getToken(){ return localStorage.getItem('token'); }
  function setToken(t){ if(t) localStorage.setItem('token', t); else localStorage.removeItem('token'); }
  function setUserName(n){ if(n) localStorage.setItem('userName', n); else localStorage.removeItem('userName'); }
  function getUserName(){ return localStorage.getItem('userName'); }

  function authHeaders(extra={}){
    const h = Object.assign({ 'Accept':'application/json' }, extra);
    const tok = getToken();
    if(tok) h['Authorization'] = `Bearer ${tok}`;
    return h;
  }

  async function healthCheck(){
    statusBar.textContent = 'Checking backend...';
    try{
      const r = await fetch(API() + '/api/health', { headers: { 'Accept':'application/json' }});
      if(!r.ok) throw new Error('Health check failed');
      const d = await r.json();
      statusBar.textContent = 'Backend online ✅';
      statusBar.style.borderColor = '#c7f7d2';
    }catch(e){
      statusBar.textContent = 'Backend offline ❌ — Set API_BASE_URL in assets/js/config.js to your backend URL.';
      statusBar.style.borderColor = '#f5b5bf';
    }
  }

  function updateSessionUI(){
    const name = getUserName();
    const loggedIn = Boolean(getToken());
    if(loggedIn){
      topbar.style.display = 'flex';
      mainNav.style.display = 'flex';
      sessionInfo.textContent = `Logged in as: ${name || 'Student'}`;
    } else {
      topbar.style.display = 'none';
      mainNav.style.display = 'none';
    }
  }

  function showPage(page){
    const protectedPages = ['home','report','claim'];
    if(protectedPages.includes(page) && !getToken()){
      page = 'login';
    }
    $$('.page').forEach(p=> p.style.display='none');
    const el = '#' + page;
    if($(el)) $(el).style.display = 'block';
    updateSessionUI();
    if(page==='home') loadItems();
    if(page==='claim') loadClaimable();
  }

  async function onRegister(e){
    e.preventDefault();
    const full_name = $('#regName').value.trim();
    const student_id = $('#regStudentId').value.trim();
    const password = $('#regPassword').value;
    try{
      const r = await fetch(API() + '/api/auth/register', {
        method:'POST',
        headers: authHeaders({ 'Content-Type':'application/json' }),
        body: JSON.stringify({ full_name, student_id, password, role:'student' })
      });
      const d = await r.json();
      if(!r.ok) throw new Error(d.error || 'Registration failed');
      alert('Registration successful! Please login.');
      showPage('login');
    }catch(err){
      alert(err.message);
    }
  }

  async function onLogin(e){
    e.preventDefault();
    const student_id = $('#loginStudentId').value.trim();
    const password = $('#loginPassword').value;
    try{
      const r = await fetch(API() + '/api/auth/login', {
        method:'POST',
        headers: authHeaders({ 'Content-Type':'application/json' }),
        body: JSON.stringify({ student_id, password })
      });
      const d = await r.json();
      if(!r.ok) throw new Error(d.error || 'Login failed');
      setToken(d.token);
      setUserName(d.user?.name || 'Student');
      alert('Welcome, ' + (d.user?.name || 'Student') + '!');
      showPage('home');
    }catch(err){ alert(err.message); }
  }

  function logout(){
    setToken(null); setUserName(null);
    alert('Logged out.');
    showPage('login');
  }

  function resetFrontend(){
    if(confirm('This clears local login only (not your backend data). Continue?')){
      setToken(null); setUserName(null);
      alert('Cleared.');
      showPage('login');
    }
  }

  function previewImage(e){
    const file = e.target.files?.[0];
    const box = $('#imgPreview');
    box.innerHTML = '';
    if(file){
      const url = URL.createObjectURL(file);
      box.innerHTML = `<img src="${url}" alt="preview" />`;
    }
  }

  function normalizeImageUrl(url){
    if(!url) return '';
    if(url.startsWith('http://') || url.startsWith('https://')) return url;
    // assume relative from backend
    return API() + url;
  }

  async function loadItems(){
    const box = $('#itemsList');
    box.innerHTML = '';
    try{
      const r = await fetch(API() + '/api/items', { headers: authHeaders() });
      const items = await r.json();
      if(!Array.isArray(items) || items.length===0){
        box.innerHTML = '<div class="empty">No items yet. Report one from the "Report Item" tab.</div>';
        return;
      }
      items.forEach(i=>{
        const images = Array.isArray(i.images) ? i.images : [];
        const firstImg = images[0]?.url ? `<img class="thumb" src="${normalizeImageUrl(images[0].url)}" alt="${i.name}">` : '';
        box.innerHTML += `
          <div class="item">
            <strong>${escapeHTML(i.name)}</strong> — <em>${escapeHTML(i.status)}</em><br>
            ${escapeHTML(i.description || '')}<br>
            ${firstImg}
            <small>Location: ${escapeHTML(i.location)} | Date: ${escapeHTML(i.report_date)}</small><br>
            <small>Reported by: ${escapeHTML(i.reporter_name || '')}</small>
          </div>
        `;
      });
    }catch(err){
      box.innerHTML = '<div class="fatal">Failed to load items. Check API_BASE_URL.</div>';
    }
  }

  async function loadClaimable(){
    const box = $('#claimList');
    box.innerHTML = '';
    try{
      const r = await fetch(API() + '/api/items', { headers: authHeaders() });
      const items = await r.json();
      const unclaimed = (items||[]).filter(i=> i.status === 'Unclaimed');
      if(unclaimed.length===0){
        box.innerHTML = '<div class="empty">No unclaimed items right now.</div>';
        return;
      }
      unclaimed.forEach(i=>{
        const firstImg = (i.images?.[0]?.url) ? `<img class="thumb" src="${normalizeImageUrl(i.images[0].url)}" alt="${i.name}">` : '';
        box.innerHTML += `
          <div class="item">
            <strong>${escapeHTML(i.name)}</strong><br>
            ${firstImg}
            <button class="btn success" data-claim-id="${i.id}">Claim</button>
          </div>
        `;
      });
      box.addEventListener('click', async (e)=>{
        const btn = e.target.closest('[data-claim-id]');
        if(!btn) return;
        const id = Number(btn.getAttribute('data-claim-id'));
        try{
          const r = await fetch(API() + '/api/claims', {
            method:'POST',
            headers: authHeaders({ 'Content-Type':'application/json' }),
            body: JSON.stringify({ item_id: id })
          });
          const d = await r.json();
          if(!r.ok) throw new Error(d.error || 'Claim failed');
          alert('Claim submitted!');
          loadClaimable();
          loadItems();
        }catch(err){ alert(err.message); }
      }, { once:true });
    }catch(err){
      box.innerHTML = '<div class="fatal">Failed to load claimable items. Check API_BASE_URL.</div>';
    }
  }

  async function onReport(e){
    e.preventDefault();
    if(!getToken()){ showPage('login'); return; }

    const form = $('#reportForm');
    const fd = new FormData(form);

    const file = $('#itemImage').files?.[0] || null;
    if(file && file.size > 1.5*1024*1024){
      alert('Image too large (~1.5MB max).');
      return;
    }

    try{
      const r = await fetch(API() + '/api/items', {
        method: 'POST',
        headers: authHeaders(), // do not set Content-Type, browser sets multipart
        body: fd
      });
      const d = await r.json();
      if(!r.ok) throw new Error(d.error || 'Report failed');
      alert('Item reported!');
      form.reset();
      $('#imgPreview').innerHTML='';
      showPage('home');
    }catch(err){ alert(err.message); }
  }

  function escapeHTML(str){
    if(str===null||str===undefined) return '';
    return String(str)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#039;');
  }

  // Init
  window.addEventListener('DOMContentLoaded', ()=>{
    healthCheck();
    const hasToken = getToken();
    updateSessionUI();
    showPage(hasToken ? 'home' : 'login');
  });
})();
