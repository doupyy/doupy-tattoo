    const WORKER_URL = 'https://doupy-tattoo-booking.doupytattoo-api.workers.dev';

    // Nastavení počtu fotek pro každý rok:
    const IMAGE_SETS = {
      "2025": { count: 20, folder: "2025" },
      "2026": { count: 31, folder: "2026" }
    };

    let selectedYear = "2026";
    let images = [];

    function buildImagesForYear(year){
      const cfg = IMAGE_SETS[year];
      if (!cfg) return [];
      return Array.from({ length: cfg.count }, (_, i) => `${cfg.folder}/${i + 1}.jpg`);
    }

    const openGalleryBtn = document.getElementById('openGalleryBtn');
    const openPriceBtn = document.getElementById('openPriceBtn');
    const openBookingBtn = document.getElementById('openBookingBtn');

    const yearModal = document.getElementById('yearModal');
    const closeYearBtn = document.getElementById('closeYearBtn');

    const galleryModal = document.getElementById('galleryModal');
    const closeGalleryBtn = document.getElementById('closeGalleryBtn');
    const backToYearsBtn = document.getElementById('backToYearsBtn');
    const galleryGrid = document.getElementById('galleryGrid');
    const galleryTitle = document.getElementById('galleryTitle');

    const priceModal = document.getElementById('priceModal');
    const closePriceBtn = document.getElementById('closePriceBtn');

    const bookingModal = document.getElementById('bookingModal');
    const closeBookingBtn = document.getElementById('closeBookingBtn');
    const bookingForm = document.getElementById('bookingForm');
    const bookingDateInput = document.getElementById('bookingDate');
    const durationSelect = document.getElementById('durationMinutes');
    const selectedSlotInput = document.getElementById('selectedSlotStart');
    const slotsContainer = document.getElementById('slotsContainer');
    const bookingResult = document.getElementById('bookingResult');
    const submitBookingBtn = document.getElementById('submitBookingBtn');
    const submitBtnText = document.getElementById('submitBtnText');

    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lbImg');
    const lbCounter = document.getElementById('lbCounter');
    const lbClose = document.getElementById('lbClose');
    const lbPrev = document.getElementById('lbPrev');
    const lbNext = document.getElementById('lbNext');


    // --- Customer accounts and DOUPY Rewards ---
    const accountModal = document.getElementById('accountModal');
    const openAccountBtn = document.getElementById('openAccountBtn');
    const closeAccountBtn = document.getElementById('closeAccountBtn');
    const authPanel = document.getElementById('authPanel');
    const accountProfile = document.getElementById('accountProfile');
    const authForm = document.getElementById('authForm');
    const authMessage = document.getElementById('authMessage');
    const authNameGroup = document.getElementById('authNameGroup');
    const authName = document.getElementById('authName');
    const authEmail = document.getElementById('authEmail');
    const authPassword = document.getElementById('authPassword');
    const authSubmitText = document.getElementById('authSubmitText');
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    const wheelModal = document.getElementById('wheelModal');
    const wheelDisc = document.getElementById('wheelDisc');
    const wheelResult = document.getElementById('wheelResult');
    const spinNowBtn = document.getElementById('spinNowBtn');
    const openWheelBtn = document.getElementById('openWheelBtn');
    let authMode = 'login';
    let authToken = localStorage.getItem('doupy_customer_token') || '';
    let accountOverview = null;
    let wheelBusy = false;

    function setAuthMode(mode){
      authMode = mode;
      const registering = mode === 'register';
      authNameGroup.hidden = !registering;
      authName.required = registering;
      authPassword.autocomplete = registering ? 'new-password' : 'current-password';
      authPassword.minLength = registering ? 10 : 1;
      authSubmitText.textContent = registering ? 'Vytvořit účet' : 'Přihlásit se';
      loginTab.classList.toggle('active', !registering);
      registerTab.classList.toggle('active', registering);
      authMessage.textContent = '';
      authMessage.className = 'account-message';
    }
    function openAccount(){
      accountModal.classList.add('is-open'); accountModal.setAttribute('aria-hidden','false'); lockScroll();
      if(authToken) loadAccount();
    }
    function closeAccount(){ accountModal.classList.remove('is-open'); accountModal.setAttribute('aria-hidden','true'); unlockScroll(); }
    function showAuth(){ authPanel.style.display='block'; accountProfile.classList.remove('visible'); openAccountBtn.classList.remove('is-signed'); applyAvatar(null); }
    function showProfile(){ authPanel.style.display='none'; accountProfile.classList.add('visible'); openAccountBtn.classList.add('is-signed'); }
    openAccountBtn.classList.toggle('is-signed', !!authToken);
    function setAuthMessage(message, type=''){ authMessage.textContent=message; authMessage.className=`account-message ${type}`; }
    async function api(path, options={}){
      const headers={...(options.headers||{})};
      if(authToken) headers.Authorization=`Bearer ${authToken}`;
      if(options.body && !headers['Content-Type']) headers['Content-Type']='application/json';
      const response=await fetch(`${WORKER_URL}${path}`,{...options,headers});
      const data=await response.json().catch(()=>({}));
      if(!response.ok || !data.ok) throw new Error(data.error || 'Požadavek se nepodařilo dokončit.');
      return data;
    }
    async function loadAccount(){
      showProfile();
      document.getElementById('profileName').classList.add('skeleton');
      document.getElementById('profileEmail').classList.add('skeleton');
      try{
        accountOverview=await api('/auth/me');
        renderAccount(accountOverview);
      }catch(error){
        authToken=''; localStorage.removeItem('doupy_customer_token'); accountOverview=null; showAuth();
        setAuthMessage('Přihlášení vypršelo. Přihlas se znovu.','error');
      }
    }
    function renderAccount(data){
      const a=data.account;
      document.getElementById('profileName').classList.remove('skeleton');
      document.getElementById('profileEmail').classList.remove('skeleton');
      document.getElementById('profileName').textContent=a.name;
      document.getElementById('profileEmail').textContent=a.email;
      applyAvatar(a.avatar||null);
      if(!document.getElementById('name').value)document.getElementById('name').value=a.name;
      if(!document.getElementById('email').value)document.getElementById('email').value=a.email;
      const progress=Math.max(0,Math.min(9,Number(data.progress)||0));
      document.getElementById('rewardProgressText').textContent=`${progress} / 10 dokončených`;
      document.getElementById('rewardProgressFill').style.width=`${progress*10}%`;
      document.getElementById('rewardProgressHint').textContent=data.spinsAvailable>0?`Máš ${data.spinsAvailable} zatočení připravené!`:`Do dalšího zatočení zbývá ${10-progress} dokončených ${10-progress===1?'tetování':'tetování'}.`;
      openWheelBtn.disabled=data.spinsAvailable<1;
      document.getElementById('spinButtonText').textContent=data.spinsAvailable>0?`Otevřít kolo štěstí (${data.spinsAvailable})`:'Zatím nemáš zatočení';
      const history=document.getElementById('bookingHistory');history.innerHTML='';
      if(!data.bookings || !data.bookings.length){history.innerHTML='<div class="wheel-note">Zatím tu nemáš žádné rezervace vytvořené po přihlášení.</div>';}
      else data.bookings.forEach(item=>{
        const row=document.createElement('div');row.className='reward-item';
        const date=new Date(item.start_ms).toLocaleString('cs-CZ',{dateStyle:'medium',timeStyle:'short'});
        const left=document.createElement('div');const title=document.createElement('strong');title.textContent=date;const sub=document.createElement('small');sub.textContent=item.status==='completed'?'Dokončeno':item.status==='booked'?'Potvrzeno v kalendáři':'Ve zpracování';left.append(title,sub);
        const id=document.createElement('span');id.className='reward-code';id.textContent=item.status==='completed'?'Hotovo':'Rezervace';row.append(left,id);history.appendChild(row);
      });
      const list=document.getElementById('rewardList'); list.innerHTML='';
      if(!data.rewards.length){list.innerHTML='<div class="wheel-note">Zatím tu nemáš žádné odměny. První zatočení získáš po 10 dokončených tetováních.</div>';return;}
      data.rewards.forEach(item=>{
        const row=document.createElement('div');row.className='reward-item';
        const left=document.createElement('div');const title=document.createElement('strong');title.textContent=item.prize_label;const sub=document.createElement('small');sub.textContent=item.status==='available'?'Připraveno k uplatnění':'Uplatněno';left.append(title,sub);
        const code=document.createElement('span');code.className='reward-code';code.textContent=item.code;row.append(left,code);list.appendChild(row);
      });
    }
    loginTab.addEventListener('click',()=>setAuthMode('login'));
    registerTab.addEventListener('click',()=>setAuthMode('register'));
    openAccountBtn.addEventListener('click',openAccount);
    closeAccountBtn.addEventListener('click',closeAccount);
    accountModal.addEventListener('click',e=>{if(e.target===accountModal)closeAccount();});
    authForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const button=document.getElementById('authSubmitBtn');button.disabled=true;authSubmitText.textContent='Chvilku…';setAuthMessage('');
      try{
        const payload={email:authEmail.value.trim(),password:authPassword.value};
        if(authMode==='register')payload.name=authName.value.trim();
        const data=await api(authMode==='register'?'/auth/register':'/auth/login',{method:'POST',body:JSON.stringify(payload)});
        authToken=data.token;localStorage.setItem('doupy_customer_token',authToken);
        if(data.account){document.getElementById('name').value=data.account.name;document.getElementById('email').value=data.account.email;}
        authForm.reset();await loadAccount();
      }catch(error){setAuthMessage(error.message,'error');}
      finally{button.disabled=false;authSubmitText.textContent=authMode==='register'?'Vytvořit účet':'Přihlásit se';}
    });
    document.getElementById('logoutBtn').addEventListener('click',async()=>{
      try{await api('/auth/logout',{method:'POST'});}catch(e){}
      authToken='';localStorage.removeItem('doupy_customer_token');accountOverview=null;showAuth();setAuthMode('login');
    });
    /* ---------- Avatar ---------- */
    const AVATAR_PRESETS={
      p1:{c:['#0088ff','#33ccff'],g:'<path d="M13 3 6 13h5l-1 8 8-11h-5z"/>'},
      p2:{c:['#6a5cff','#b07bff'],g:'<path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.4 6.9 19.3 8 13.5 3.7 9.5l5.8-.7z"/>'},
      p3:{c:['#0d6e8a','#35d0ba'],g:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>'},
      p4:{c:['#ff7a45','#ffb347'],g:'<path d="M12 3c3 4 6 6.5 6 10.5a6 6 0 0 1-12 0C6 9.5 9 7 12 3z"/>'},
      p5:{c:['#1f2d4a','#3b5b8f'],g:'<path d="M12 3l8 9-8 9-8-9z"/>'},
      p6:{c:['#0a4d8c','#1fa2e8'],g:'<path d="M3 12c2-3.2 4-3.2 6 0s4 3.2 6 0 4-3.2 6 0"/>'},
      p7:{c:['#e0446b','#ff8aa5'],g:'<path d="M12 20C7 16.5 4.5 13.5 4.5 10.2A4 4 0 0 1 12 8a4 4 0 0 1 7.5 2.2C19.5 13.5 17 16.5 12 20z"/>'},
      p8:{c:['#2b2f3a','#5a6275'],g:'<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6"/>'}
    };
    const DEFAULT_AVATAR_GLYPH='<circle cx="12" cy="8.2" r="3.7"/><path d="M4.6 20c.7-3.7 3.7-5.7 7.4-5.7s6.7 2 7.4 5.7"/>';
    const avatarBtn=document.getElementById('avatarBtn'),avatarPicker=document.getElementById('avatarPicker'),avatarGrid=document.getElementById('avatarGrid');
    const avatarFile=document.getElementById('avatarFile'),avatarMessage=document.getElementById('avatarMessage'),profileAvatar=document.getElementById('profileAvatar');
    let currentAvatar=null,avatarBusy=false;

    function fillAvatar(node,value){
      node.replaceChildren();node.style.background='';
      if(typeof value==='string'&&value.startsWith('data:image/jpeg;base64,')){
        const img=document.createElement('img');img.alt='';img.src=value;node.appendChild(img);return;
      }
      const preset=typeof value==='string'&&value.startsWith('preset:')?AVATAR_PRESETS[value.slice(7)]:null;
      if(preset)node.style.background=`linear-gradient(135deg,${preset.c[0]},${preset.c[1]})`;
      node.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 24 24" aria-hidden="true">${preset?preset.g:DEFAULT_AVATAR_GLYPH}</svg>`);
    }
    function applyAvatar(value){
      currentAvatar=value||null;
      fillAvatar(profileAvatar,currentAvatar);
      avatarGrid.querySelectorAll('.avatar-opt').forEach(b=>b.setAttribute('aria-pressed',String(currentAvatar==='preset:'+b.dataset.id)));
      const old=openAccountBtn.querySelector('.avatar');if(old)old.remove();
      const icon=openAccountBtn.querySelector('svg');
      if(currentAvatar){const n=document.createElement('span');n.className='avatar';fillAvatar(n,currentAvatar);openAccountBtn.prepend(n);if(icon)icon.style.display='none';}
      else if(icon)icon.style.display='';
    }
    Object.keys(AVATAR_PRESETS).forEach((id,i)=>{
      const b=document.createElement('button');b.type='button';b.className='avatar-opt';b.dataset.id=id;b.setAttribute('aria-label',`Avatar ${i+1}`);b.setAttribute('aria-pressed','false');
      const a=document.createElement('span');a.className='avatar';fillAvatar(a,'preset:'+id);b.appendChild(a);
      b.addEventListener('click',()=>saveAvatar({type:'preset',id}));avatarGrid.appendChild(b);
    });
    function setAvatarMessage(text,type=''){avatarMessage.textContent=text;avatarMessage.className=`account-message ${type}`;}
    async function saveAvatar(payload){
      if(avatarBusy)return;avatarBusy=true;setAvatarMessage('Ukládám…');profileAvatar.classList.add('skeleton');
      try{
        const data=await api('/auth/avatar',{method:'POST',body:JSON.stringify(payload)});
        applyAvatar(data.avatar);setAvatarMessage('Uloženo ✓','success');
      }catch(error){setAvatarMessage(error.message,'error');}
      finally{avatarBusy=false;profileAvatar.classList.remove('skeleton');}
    }
    async function photoToJpeg(file){
      if(!file.type.startsWith('image/'))throw new Error('Vyber obrázek (JPG, PNG, WebP).');
      if(file.size>15*1024*1024)throw new Error('Obrázek je příliš velký (max 15 MB).');
      let source,width,height,cleanup=()=>{};
      try{source=await createImageBitmap(file);width=source.width;height=source.height;cleanup=()=>source.close&&source.close();}
      catch(e){
        const url=URL.createObjectURL(file);
        try{source=await new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(new Error('Tenhle formát obrázku nejde načíst. Zkus JPG nebo PNG.'));i.src=url;});width=source.naturalWidth;height=source.naturalHeight;}
        finally{URL.revokeObjectURL(url);}
      }
      const side=Math.min(width,height),canvas=document.createElement('canvas');canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#0d1b2a';ctx.fillRect(0,0,192,192);
      ctx.drawImage(source,(width-side)/2,(height-side)/2,side,side,0,0,192,192);cleanup();
      for(const q of [0.85,0.7,0.55]){const url=canvas.toDataURL('image/jpeg',q);if(url.length<=70000)return url;}
      throw new Error('Fotku se nepodařilo zmenšit. Zkus jinou.');
    }
    avatarBtn.addEventListener('click',()=>{const open=avatarPicker.classList.toggle('open');avatarBtn.setAttribute('aria-expanded',String(open));setAvatarMessage('');});
    document.getElementById('avatarUploadBtn').addEventListener('click',()=>avatarFile.click());
    document.getElementById('avatarRemoveBtn').addEventListener('click',()=>saveAvatar({type:'none'}));
    avatarFile.addEventListener('change',async()=>{
      const file=avatarFile.files[0];avatarFile.value='';if(!file)return;
      try{setAvatarMessage('Zpracovávám fotku…');await saveAvatar({type:'photo',data:await photoToJpeg(file)});}
      catch(error){setAvatarMessage(error.message,'error');}
    });
    /* ---------- Upozornění na DOUPY Rewards ---------- */
    const promoModal=document.getElementById('promoModal'),PROMO_KEY='doupy_rewards_promo_v1';
    let promoReturnFocus=null;
    function openPromo(){
      promoReturnFocus=document.activeElement;
      promoModal.classList.add('is-open');promoModal.setAttribute('aria-hidden','false');lockScroll();
      promoModal.querySelector('.promo-card').focus({preventScroll:true});
    }
    function closePromo(){
      if(!promoModal.classList.contains('is-open'))return;
      promoModal.classList.remove('is-open');promoModal.setAttribute('aria-hidden','true');unlockScroll();
      try{localStorage.setItem(PROMO_KEY,'1');}catch(e){}
      if(promoReturnFocus&&promoReturnFocus.focus)promoReturnFocus.focus({preventScroll:true});
    }
    document.getElementById('closePromoBtn').addEventListener('click',closePromo);
    document.getElementById('promoLater').addEventListener('click',closePromo);
    document.getElementById('promoCta').addEventListener('click',()=>{closePromo();setAuthMode('register');openAccount();});
    promoModal.addEventListener('click',e=>{if(e.target===promoModal)closePromo();});
    setTimeout(()=>{
      let seen=false;try{seen=localStorage.getItem(PROMO_KEY)==='1';}catch(e){}
      const force=/[?&]promo(?:[=&]|$)/.test(location.search);
      if((force||(!seen&&!authToken))&&!document.querySelector('.is-open'))openPromo();
    },1300);

    function openWheel(){wheelModal.classList.add('is-open');wheelModal.setAttribute('aria-hidden','false');wheelResult.textContent='Jsi připravený?';wheelDisc.style.transform='rotate(0deg)';spinNowBtn.querySelector('.btn-text').textContent='Roztočit kolo';}
    function closeWheel(){wheelModal.classList.remove('is-open');wheelModal.setAttribute('aria-hidden','true');}
    openWheelBtn.addEventListener('click',()=>{if(!openWheelBtn.disabled)openWheel();});
    document.getElementById('closeWheelBtn').addEventListener('click',closeWheel);
    wheelModal.addEventListener('click',e=>{if(e.target===wheelModal)closeWheel();});
    spinNowBtn.addEventListener('click',async()=>{
      if(wheelBusy)return;
      if(spinNowBtn.querySelector('.btn-text').textContent==='Hotovo'){closeWheel();return;}wheelBusy=true;spinNowBtn.disabled=true;spinNowBtn.querySelector('.btn-text').textContent='Losuji…';wheelResult.textContent='Kolo se roztáčí…';
      try{
        // Server atomically consumes one available spin and returns the persisted result.
        const data=await api('/rewards/spin',{method:'POST',body:'{}'});
        const centers={discount10:72,discount15:189,discount20:261,credit500:306,mini1000:336.6,free1500:354.6};
        const target=centers[data.reward.prize_id] ?? 180;
        const rotations=6*360+(360-target);
        wheelDisc.style.transform=`rotate(${rotations}deg)`;
        await new Promise(resolve=>setTimeout(resolve,4350));
        wheelResult.textContent=`Vyhráváš: ${data.reward.prize_label}`;
        await loadAccount();
      }catch(error){wheelResult.textContent=error.message;}
      finally{wheelBusy=false;spinNowBtn.disabled=false;spinNowBtn.querySelector('.btn-text').textContent='Hotovo';}
    });
    authForm.querySelectorAll('input[required]').forEach(field=>{
      const updateAuthTick=()=>{
        let tick=field.parentElement.querySelector('.instant-tick');
        const valid=field.checkValidity() && String(field.value||'').trim().length>0;
        if(valid && !tick){tick=document.createElement('span');tick.className='instant-tick';tick.textContent='✓';field.insertAdjacentElement('afterend',tick);}
        if(!valid && tick)tick.remove();
      };
      field.addEventListener('input',updateAuthTick);field.addEventListener('change',updateAuthTick);
    });
    if(authToken){showProfile();}
    if(authToken){api('/auth/me').then(d=>applyAvatar(d.account.avatar||null)).catch(()=>{});}

    let currentIndex = 0;
    let touchStartX = 0;
    let touchStartY = 0;
    let slotsRequestToken = 0;

    function renderGallery(){
      galleryGrid.innerHTML = '';
      images.forEach((src, idx) => {
        const img = document.createElement('img');
        img.className = 'thumb';
        img.src = src;
        img.alt = `Tattoo ${idx + 1}`;
        img.loading = 'lazy';
        img.addEventListener('click', () => openLightbox(idx));
        galleryGrid.appendChild(img);
      });
    }

    function lockScroll(){
      document.body.style.overflow = 'hidden';
    }
    function unlockScroll(){
      document.body.style.overflow = 'auto';
    }

    function openYearPicker(){
      yearModal.classList.add('is-open');
      yearModal.setAttribute('aria-hidden', 'false');
      lockScroll();
    }

    function closeYearPicker(){
      yearModal.classList.remove('is-open');
      yearModal.setAttribute('aria-hidden', 'true');
      unlockScroll();
    }

    function openGallery(){
      galleryModal.classList.add('is-open');
      galleryModal.setAttribute('aria-hidden', 'false');
      lockScroll();
    }

    function closeGallery(){
      galleryModal.classList.remove('is-open');
      galleryModal.setAttribute('aria-hidden', 'true');
      unlockScroll();
      closeLightbox();
    }

    function openPrice(){
      priceModal.classList.add('is-open');
      priceModal.setAttribute('aria-hidden', 'false');
      lockScroll();
    }

    function closePrice(){
      priceModal.classList.remove('is-open');
      priceModal.setAttribute('aria-hidden', 'true');
      unlockScroll();
    }

    function getTomorrowIsoDate(){
      const d = new Date(Date.now() + 24 * 3600 * 1000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }

    function openBooking(){
      bookingModal.classList.add('is-open');
      bookingModal.setAttribute('aria-hidden', 'false');
      lockScroll();
      if (!bookingDateInput.value) {
        bookingDateInput.value = getTomorrowIsoDate();
      }
      loadAvailableSlots();
    }

    function closeBooking(){
      bookingModal.classList.remove('is-open');
      bookingModal.setAttribute('aria-hidden', 'true');
      unlockScroll();
    }

    function backToYearPicker(){
      closeLightbox();
      closeGallery();
      openYearPicker();
    }

    function updateLightbox(){
      lbImg.classList.remove('is-active');
      lbImg.src = images[currentIndex];
      lbCounter.textContent = `${currentIndex + 1} / ${images.length}`;
      requestAnimationFrame(() => lbImg.classList.add('is-active'));
    }

    function openLightbox(index){
      currentIndex = (index + images.length) % images.length;
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      updateLightbox();
    }

    function closeLightbox(){
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
    }

    function next(){
      currentIndex = (currentIndex + 1) % images.length;
      updateLightbox();
    }

    function prev(){
      currentIndex = (currentIndex - 1 + images.length) % images.length;
      updateLightbox();
    }

    async function loadAvailableSlots(){
      const date = bookingDateInput.value;
      const duration = durationSelect.value;
      selectedSlotInput.value = '';
      slotsContainer.innerHTML = '';

      if (!date) {
        slotsContainer.innerHTML = '<span class="slots-hint">Vyber datum pro načtení volných časů.</span>';
        return;
      }

      const token = ++slotsRequestToken;
      slotsContainer.innerHTML = '<span class="slots-hint skeleton" style="display:block;width:180px;height:22px">Načítám volné časy...</span><span class="slots-hint skeleton" style="display:block;width:110px;height:22px"> </span><span class="slots-hint skeleton" style="display:block;width:130px;height:22px"> </span>';

      try {
        const url = `${WORKER_URL}/availability?date=${encodeURIComponent(date)}&durationMinutes=${encodeURIComponent(duration)}`;
        const resp = await fetch(url);
        const data = await resp.json();
        if (token !== slotsRequestToken) return;

        if (!resp.ok || !data.ok) {
          slotsContainer.innerHTML = `<span class="slots-hint">${data.error || 'Nepodařilo se načíst časy.'}</span>`;
          return;
        }

        if (!Array.isArray(data.slots) || data.slots.length === 0) {
          slotsContainer.innerHTML = '<span class="slots-hint">Pro toto datum a délku nejsou žádné volné časy.</span>';
          return;
        }

        data.slots.forEach((slot) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'slot-btn';
          btn.textContent = slot.label;
          btn.dataset.start = slot.start;
          btn.addEventListener('click', () => {
            slotsContainer.querySelectorAll('.slot-btn').forEach(el => el.classList.remove('is-selected'));
            btn.classList.add('is-selected');
            selectedSlotInput.value = slot.start;
            bookingResult.style.display = 'none';
          });
          slotsContainer.appendChild(btn);
        });
      } catch (err) {
        if (token !== slotsRequestToken) return;
        slotsContainer.innerHTML = '<span class="slots-hint">Chyba připojení při načítání volných časů.</span>';
      }
    }

    // --- Events ---
    openGalleryBtn.addEventListener('click', openYearPicker);

    closeYearBtn.addEventListener('click', closeYearPicker);
    yearModal.addEventListener('click', (e) => { if (e.target === yearModal) closeYearPicker(); });

    yearModal.querySelectorAll('[data-year]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedYear = btn.getAttribute('data-year');
        images = buildImagesForYear(selectedYear);
        renderGallery();
        galleryTitle.textContent = `Ukázky tvorby – ${selectedYear}`;
        closeYearPicker();
        openGallery();
      });
    });

    backToYearsBtn.addEventListener('click', backToYearPicker);

    closeGalleryBtn.addEventListener('click', closeGallery);
    galleryModal.addEventListener('click', (e) => { if (e.target === galleryModal) closeGallery(); });

    openPriceBtn.addEventListener('click', openPrice);
    closePriceBtn.addEventListener('click', closePrice);
    priceModal.addEventListener('click', (e) => { if (e.target === priceModal) closePrice(); });

    openBookingBtn.addEventListener('click', openBooking);
    closeBookingBtn.addEventListener('click', closeBooking);
    bookingModal.addEventListener('click', (e) => { if (e.target === bookingModal) closeBooking(); });

    bookingDateInput.addEventListener('change', loadAvailableSlots);
    durationSelect.addEventListener('change', loadAvailableSlots);
    // Tiny inline confirmation tick for completed required fields.
    bookingForm.querySelectorAll('input[required], textarea[required]').forEach(field=>{
      const updateTick=()=>{
        const group=field.closest('.form-group');if(!group)return;
        let tick=group.querySelector('.instant-tick');
        const valid=field.checkValidity() && String(field.value||'').trim().length>0;
        if(valid && !tick){tick=document.createElement('span');tick.className='instant-tick';tick.textContent='✓';field.insertAdjacentElement('afterend',tick);}
        if(!valid && tick)tick.remove();
      };
      field.addEventListener('input',updateTick);field.addEventListener('change',updateTick);
    });

    // Odeslání rezervace do Cloudflare Workeru (+ notifikace přes Web3Forms)
    bookingForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      bookingResult.style.display = 'none';

      if (!selectedSlotInput.value) {
        bookingResult.style.display = 'block';
        bookingResult.className = 'form-result error';
        bookingResult.textContent = 'Vyber prosím některý z volných časů.';
        return;
      }

      submitBtnText.textContent = 'Odesílám...';
      submitBookingBtn.disabled = true;

      const formData = new FormData(bookingForm);
      const name = String(formData.get('name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const phone = String(formData.get('phone_or_ig') || '').trim();
      const durationMinutes = Number(formData.get('durationMinutes'));
      const start = String(formData.get('start') || '').trim();
      const message = String(formData.get('message') || '').trim();
      const website = String(formData.get('website') || '');

      try {
        const workerResp = await fetch(`${WORKER_URL}/book`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}) },
          body: JSON.stringify({
            name,
            email,
            phone,
            durationMinutes,
            start,
            message,
            website,
            turnstileToken: String(formData.get('cf-turnstile-response') || '')
          })
        });
        const workerData = await workerResp.json();

        bookingResult.style.display = 'block';
        if (!workerResp.ok || !workerData.ok) {
          bookingResult.className = 'form-result error';
          bookingResult.textContent = workerData.error || 'Rezervaci se nepodařilo vytvořit.';
          if (workerResp.status === 409) {
            await loadAvailableSlots();
          }
          return;
        }

        // Zároveň pošleme e-mail přes Web3Forms (neblokuje úspěch rezervace v kalendáři)
        const w3fPayload = {
          access_key: String(formData.get('access_key') || ''),
          subject: String(formData.get('subject') || 'Nová rezervace tetování - DOUPY Tattoo'),
          name,
          email,
          phone_or_ig: phone || 'Neuvedeno',
          preferred_date: `${bookingDateInput.value} (${new Date(start).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}, ${durationMinutes} min)`,
          message
        };
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(w3fPayload)
        }).catch(() => {});

        bookingResult.className = 'form-result success';
        bookingResult.textContent = '✔ Rezervace je zapsaná v kalendáři! Ozvu se ti co nejdříve.';
        bookingForm.reset();
        bookingDateInput.value = getTomorrowIsoDate();
        await loadAvailableSlots();
      } catch (error) {
        bookingResult.style.display = 'block';
        bookingResult.className = 'form-result error';
        bookingResult.textContent = 'Něco se pokazilo. Zkontroluj připojení a zkus to znovu.';
      } finally {
        if (window.turnstile) window.turnstile.reset();
        submitBtnText.textContent = 'Odeslat rezervaci';
        submitBookingBtn.disabled = false;
      }
    });

    lbClose.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
    lbNext.addEventListener('click', (e) => { e.stopPropagation(); next(); });
    lbPrev.addEventListener('click', (e) => { e.stopPropagation(); prev(); });

    lightbox.addEventListener('click', () => closeLightbox());
    document.getElementById('lbInner').addEventListener('click', (e) => e.stopPropagation());

    lightbox.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;
      const dx = endX - touchStartX;
      const dy = endY - touchStartY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const threshold = 45;

      if (absX > threshold && absX > absY){
        if (dx < 0) next();
        else prev();
        return;
      }

      if (absY > threshold && absY > absX && dy > 0){
        closeLightbox();
      }
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (promoModal.classList.contains('is-open')) closePromo();
        else if (lightbox.classList.contains('is-open')) closeLightbox();
        else if (galleryModal.classList.contains('is-open')) backToYearPicker();
        else if (priceModal.classList.contains('is-open')) closePrice();
        else if (bookingModal.classList.contains('is-open')) closeBooking();
        else if (wheelModal.classList.contains('is-open')) closeWheel();
        else if (accountModal.classList.contains('is-open')) closeAccount();
        else if (yearModal.classList.contains('is-open')) closeYearPicker();
      }
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    });

    // init
    images = buildImagesForYear(selectedYear);
    galleryTitle.textContent = `Ukázky tvorby – ${selectedYear}`;
    renderGallery();
  
    // Turnstile: vlož sem Site Key z Cloudflare (prázdné = vypnuto)
    const TURNSTILE_SITE_KEY = '';
    if (TURNSTILE_SITE_KEY) {
      const box = document.getElementById('turnstileBox');
      box.className = 'cf-turnstile'; box.dataset.sitekey = TURNSTILE_SITE_KEY;
      const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true; document.head.appendChild(s);
    }

    // Změna hesla a smazání účtu
    const securityMessage = document.getElementById('securityMessage');
    const curPassword = document.getElementById('curPassword'), newPassword = document.getElementById('newPassword');
    async function security(action){
      try {
        if (action === 'delete' && !securityMessage.dataset.confirm) {
          securityMessage.dataset.confirm = '1';
          securityMessage.textContent = 'Účet i odměny se nevratně smažou. Potvrď dalším kliknutím.';
          return;
        }
        delete securityMessage.dataset.confirm;
        const data = await api(`/auth/${action}`, { method:'POST', body: JSON.stringify({ password: curPassword.value, newPassword: newPassword.value }) });
        curPassword.value = newPassword.value = '';
        if (action === 'password') { authToken = data.token; localStorage.setItem('doupy_customer_token', authToken); securityMessage.textContent = 'Heslo změněno ✓'; }
        else { authToken = ''; localStorage.removeItem('doupy_customer_token'); accountOverview = null; securityMessage.textContent = ''; showAuth(); setAuthMode('login'); setAuthMessage('Účet byl smazán.', 'success'); }
      } catch (error) { securityMessage.textContent = error.message; }
    }
    document.getElementById('changePasswordBtn').addEventListener('click', () => security('password'));
    document.getElementById('deleteAccountBtn').addEventListener('click', () => security('delete'));
