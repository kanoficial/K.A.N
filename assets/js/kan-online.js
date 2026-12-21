let KMS_PENDING_CONFLICT=null;

/* ---------- K.A.N ONLINE: Supabase Auth + sincronização ---------- */
const KMS_SUPABASE_URL = 'https://rvgpzlyvwlmqnpvmsonu.supabase.co';
const KMS_SUPABASE_KEY = 'sb_publishable_sqY6CC5IgVuvVXqRFs3zow_RR9Kpj2Y';
const kmsCloud = window.supabase.createClient(KMS_SUPABASE_URL, KMS_SUPABASE_KEY);
let kmsCloudTimer = null;
let kmsCloudSyncQueue = Promise.resolve();
let kmsCloudReady = false;
let kmsAuthListenerSet = false;

function kmsUuid(){
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r=crypto.getRandomValues(new Uint8Array(1))[0]&15; return (c==='x'?r:(r&3|8)).toString(16); });
}
function kmsFriendlyAuthError(error){
  const code=String(error?.code||'').toLowerCase();
  const message=String(error?.message||error||'').toLowerCase();
  if(code==='invalid_credentials'||message.includes('invalid login credentials')||message.includes('invalid email or password')){
    return 'E-mail ou senha incorretos.';
  }
  if(message.includes('already registered')||message.includes('user already exists')){
    return 'Este e-mail já está cadastrado. Entre na sua conta.';
  }
  if(message.includes('rate limit')||message.includes('too many requests')){
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';
  }
  if(message.includes('failed to fetch')||message.includes('network')||message.includes('fetch')||message.includes('timeout')||message.includes('demorou')){
    return 'Não foi possível conectar ao servidor. Confira sua internet e tente de novo em instantes.';
  }
  return 'Não foi possível acessar sua conta. Confira os dados e tente novamente.';
}
function kmsEmail(){ return String($('#kmsEmail')?.value || '').trim().toLowerCase(); }
function kmsDisplayName(){ const email=kmsEmail(); const raw=(email.split('@')[0]||'Jogador').replace(/[^\p{L}\p{N}_ -]/gu,'').trim().slice(0,24); return raw.length>=3?raw:'Jogador'; }
function kmsUpdateSubmitState(){
  const email=$('#kmsEmail'),pass=$('#kmsPassword'),submit=$('#authSubmit');
  if(!email||!pass||!submit)return;
  const emailOk=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
  const passOk=KMS_AUTH_MODE==='register'?pass.value.length>=10:pass.value.length>=6;
  submit.disabled=!(emailOk&&passOk);
}
function kmsSetAuthMode(mode){
  KMS_AUTH_MODE=mode==='register'?'register':'login';
  $('#authLoginTab')?.classList.toggle('active',KMS_AUTH_MODE==='login');
  $('#authRegisterTab')?.classList.toggle('active',KMS_AUTH_MODE==='register');
  $('#authSubmit').textContent=KMS_AUTH_MODE==='login'?'Entrar':'Criar minha conta';
  $('#kmsPassword').autocomplete=KMS_AUTH_MODE==='login'?'current-password':'new-password';
  $('#kmsUsername').required=false;
  const forgot=$('#authForgot');if(forgot)forgot.hidden=KMS_AUTH_MODE!=='login';
  $('#authError').textContent='';
  kmsUpdateSubmitState();
}
window.kmsSendPasswordReset = async function(){
  const email=kmsEmail();
  const error=$('#authError');
  const button=$('#authForgot');
  const emailField=$('#kmsEmail');
  const showMessage=(message)=>{
    if(error){
      error.textContent=message;
      error.style.display='block';
      error.setAttribute('role','alert');
    }
  };
  if(!email){
    showMessage('Digite seu e-mail no campo acima antes de solicitar a recuperação.');
    emailField?.focus();
    return;
  }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    showMessage('Digite um endereço de e-mail válido.');
    emailField?.focus();
    return;
  }
  if(!kmsCloud?.auth){
    showMessage('O serviço de contas não carregou. Atualize a página e tente novamente.');
    return;
  }
  if(button){button.disabled=true;button.textContent='Enviando…';}
  showMessage('Solicitando recuperação de senha…');
  try{
    const redirectTo=location.origin+location.pathname;
    const {error:resetError}=await kmsCloud.auth.resetPasswordForEmail(email,{redirectTo});
    if(resetError)throw resetError;
    showMessage('Solicitação enviada! Você receberá um e-mail automático do Supabase com o link para redefinir sua senha. Confira também Spam e Promoções. Se não chegar, verifique se digitou o e-mail cadastrado.');
  }catch(e){
    console.error('K.A.N password recovery error:',e);
    showMessage('Não foi possível enviar a solicitação. Tente novamente mais tarde.');
  }finally{
    if(button){button.disabled=false;button.textContent='Esqueci minha senha';}
  }
};
async function kmsSubmitAuth(event){
  event.preventDefault();
  const email=kmsEmail(), password=$('#kmsPassword').value, error=$('#authError'), submit=$('#authSubmit');
  error.textContent='';
  if(KMS_AUTH_MODE==='register'&&password.length<10){error.textContent='A senha precisa ter pelo menos 10 caracteres.';return;}
  if(!email||!password){error.textContent='Preencha seu e-mail e sua senha.';return;}
  submit.disabled=true; submit.textContent='Conectando…';
  let authTimeoutId=null;
  const waitForAuth=(request)=>Promise.race([
    request,
    new Promise((_,reject)=>{authTimeoutId=window.setTimeout(()=>reject(new Error('A conexão demorou mais que 25 segundos. Verifique sua internet e tente novamente.')),25000);})
  ]);
  try{
    let result;
    if(KMS_AUTH_MODE==='register'){
      const display_name=kmsDisplayName();
      const signupOptions={data:{display_name}};
      if(/^https?:$/.test(location.protocol)) signupOptions.emailRedirectTo=location.origin+location.pathname;
      result=await waitForAuth(kmsCloud.auth.signUp({email,password,options:signupOptions}));
      if(result.error) throw result.error;
      if(!result.data.session){
        error.textContent='Conta criada. Se o login não abrir automaticamente, entre com o mesmo e-mail e senha.';
        return;
      }
    }else{
      result=await waitForAuth(kmsCloud.auth.signInWithPassword({email,password}));
      if(result.error) throw result.error;
    }
    if(result.data?.user) await kmsStartSession(result.data.user);
  }catch(e){ error.textContent=kmsFriendlyAuthError(e); }
  finally{
    if(authTimeoutId!==null)window.clearTimeout(authTimeoutId);
    submit.textContent=KMS_AUTH_MODE==='login'?'Entrar':'Criar minha conta';
    kmsUpdateSubmitState();
  }
}
async function kmsStartSession(user){
  if(KMS_CURRENT_USER?.id===user.id&&KMS_APP_STARTED)return;
  KMS_CURRENT_USER=user;
  KEY='kamsamida_user_'+user.id+'_v1';
  try{
    if(!localStorage.getItem(KEY)){
      const old=localStorage.getItem('kamsamida_v1');
      // Nunca atribui dados legados a uma conta sem confirmação explícita.
      if(old&&confirm('Encontramos dados antigos salvos neste navegador. Eles são seus e você deseja importá-los para esta conta?')){
        localStorage.setItem(KEY,old);
      }
    }
    localStorage.setItem(KMS_SESSION_KEY,user.id);
  }catch(_){}
  // Mostra o aplicativo assim que o Supabase confirma o login.
  // A sincronização da nuvem continua em segundo plano para não deixar
  // o botão "Conectando…" preso em celulares/conexões lentas.
  $('#authGate').hidden=true; $('#accountBadge').hidden=false; kmsSetHeaderProfile(user);
  DB={chars:[],camps:[],meta:{v:1,tools:{dice:[],init:[],initByCamp:{},notes:'',notesAt:0}}};
  if(!KMS_APP_STARTED) initApp(); else { load(); }
  go('home');
  void (async()=>{
    try{
      await kmsLoadCloud();
      await kmsHandleInviteLink();
    }catch(e){
      console.error('K.A.N cloud startup error:',e);
      const state=$('#saveState');
      if(state){state.textContent='conectado · sincronização pendente';state.className='savestate dirty';}
    }
  })();
}
let KMS_PASSWORD_RECOVERY_PENDING = false;
function kmsIsPasswordRecoveryLink(){
  const hash=new URLSearchParams(String(location.hash||'').replace(/^#/,'')); 
  const query=new URLSearchParams(location.search||'');
  return hash.get('type')==='recovery'||query.get('type')==='recovery'||query.has('code');
}
function kmsShowPasswordRecovery(){
  KMS_PASSWORD_RECOVERY_PENDING=true;
  $('#authGate').hidden=true;
  openModal('<div class="modal-head"><div><div class="eyebrow">SEGURANÇA DA CONTA</div><h2>Redefinir senha</h2></div></div><div class="panel"><p class="hint">Crie uma nova senha para sua conta K.A.N</p><div class="field"><label for="kmsNewPassword">Nova senha</label><input id="kmsNewPassword" type="password" minlength="10" autocomplete="new-password" placeholder="Pelo menos 10 caracteres"></div><div class="field" style="margin-top:12px"><label for="kmsConfirmPassword">Confirmar nova senha</label><input id="kmsConfirmPassword" type="password" minlength="10" autocomplete="new-password" placeholder="Digite novamente"></div><div id="kmsRecoveryError" class="auth-error" role="alert"></div><div class="actions" style="justify-content:flex-end;margin-top:16px"><button class="btn primary" id="kmsRecoverySave" type="button" data-kan-action="profile-password-recover">Salvar nova senha</button></div></div>',true);
}
window.kmsSaveRecoveredPassword=async function(){
  const password=$('#kmsNewPassword')?.value||'',confirm=$('#kmsConfirmPassword')?.value||'',error=$('#kmsRecoveryError'),button=$('#kmsRecoverySave');
  if(password.length<10){error.textContent='A senha precisa ter pelo menos 10 caracteres.';return;}
  if(password!==confirm){error.textContent='As senhas não são iguais.';return;}
  button.disabled=true;button.textContent='Salvando…';error.textContent='';
  try{
    const {data,error:saveError}=await kmsCloud.auth.updateUser({password});
    if(saveError)throw saveError;
    KMS_PASSWORD_RECOVERY_PENDING=false;
    closeModal();
    if(data?.user)await kmsStartSession(data.user);
    toast('Senha redefinida com sucesso!');
  }catch(e){error.textContent=e.message||'Não foi possível atualizar a senha. Solicite um novo link.';}
  finally{if($('#kmsRecoverySave')){button.disabled=false;button.textContent='Salvar nova senha';}}
};
async function kmsRestoreSession(){
  kmsSetAuthMode('login'); kmsUpdateSubmitState();
  if(!kmsAuthListenerSet){
    kmsAuthListenerSet=true;
    kmsCloud.auth.onAuthStateChange((event,session)=>{
      if(event==='PASSWORD_RECOVERY'||(KMS_PASSWORD_RECOVERY_PENDING&&session?.user&&['SIGNED_IN','INITIAL_SESSION'].includes(event))){
        kmsShowPasswordRecovery();return;
      }
      if(event==='SIGNED_IN'&&session?.user&&!KMS_PASSWORD_RECOVERY_PENDING){
        queueMicrotask(()=>{
          if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==session.user.id) void kmsStartSession(session.user);
        });
      }
      if(event==='SIGNED_OUT'){
        KMS_CURRENT_USER=null; $('#accountBadge').hidden=true; $('#authGate').hidden=false;
      }
    });
  }
  if(kmsIsPasswordRecoveryLink()){
    KMS_PASSWORD_RECOVERY_PENDING=true;
    $('#authGate').hidden=false;
    $('#authError').textContent='Validando o link de recuperação…';
    return;
  }
  const {data,error}=await kmsCloud.auth.getSession();
  if(error){ $('#authError').textContent='Não foi possível verificar sua sessão. '+error.message; return; }
  if(data.session?.user&&!KMS_PASSWORD_RECOVERY_PENDING) await kmsStartSession(data.session.user);
}

let KMS_PROFILE_AVATAR_DRAFT = null;
function kmsLocalProfileKey(username){return 'kamsamida_profile_'+String(username||'').toLowerCase();}
function kmsProfileMeta(user){
  if(typeof user==='string'){
    try{return JSON.parse(localStorage.getItem(kmsLocalProfileKey(user))||'{}')||{};}catch(_){return {};}
  }
  return user?.user_metadata||{};
}
function kmsSetHeaderProfile(user){
  const meta=kmsProfileMeta(user);
  const name=meta.display_name||(typeof user==='string'?user:user?.email?.split('@')[0])||'Jogador';
  const label=$('#accountName'), avatar=$('#accountAvatar');
  if(label) label.textContent=name;
  if(avatar){const src=meta.avatar_url||'';avatar.hidden=!src;if(src)avatar.src=src;else avatar.removeAttribute('src');}
}
function kmsOpenProfile(){
  if(!KMS_CURRENT_USER){toast('Entre na sua conta primeiro.',true);return;}
  const meta=kmsProfileMeta(KMS_CURRENT_USER);
  const name=meta.display_name||(typeof KMS_CURRENT_USER==='string'?KMS_CURRENT_USER:KMS_CURRENT_USER.email?.split('@')[0])||'Jogador';
  const avatar=meta.avatar_url||'',bio=meta.bio||'';
  KMS_PROFILE_AVATAR_DRAFT=avatar;
  const html='<div class="modal-head"><div><div class="eyebrow">CONTA K.A.N</div><h2>Meu perfil</h2></div><button class="btn ghost sm" type="button" data-kan-action="modal-close">×</button></div>'+
  '<div class="panel"><img id="profileAvatarPreview" class="profile-avatar-preview" src="'+esc(avatar)+'" alt="Foto de perfil" '+(avatar?'':'hidden')+'>'+
  '<div id="profileAvatarFallback" class="profile-avatar-preview" style="display:'+(avatar?'none':'flex')+';align-items:center;justify-content:center;font-size:30px;color:var(--txt3)">◉</div>'+
  '<div class="profile-upload"><label class="btn sm" for="profileAvatarFile">Escolher foto</label><input id="profileAvatarFile" type="file" accept="image/png,image/jpeg,image/webp" data-kan-change="profile-file"></div>'+
  '<p class="profile-help">Imagem quadrada recomendada. A foto será reduzida para caber no perfil.</p>'+
  '<div class="field" style="margin-top:18px"><label for="profileDisplayName">Nome exibido</label><input id="profileDisplayName" maxlength="32" value="'+esc(name)+'" placeholder="Como você quer aparecer"></div>'+
  '<div class="field" style="margin-top:12px"><label for="profileBio">Sobre mim</label><textarea id="profileBio" maxlength="160" placeholder="Uma pequena descrição (opcional)">'+esc(bio)+'</textarea></div>'+
  '<p class="profile-help" style="text-align:left">Seu e-mail permanece privado e não aparece no perfil.</p>'+
  '<div class="actions" style="justify-content:flex-end;margin-top:16px"><button class="btn ghost" type="button" data-kan-action="profile-photo-remove">Remover foto</button><button class="btn primary" id="profileSaveBtn" type="button" data-kan-action="profile-save">Salvar perfil</button></div><div class="actions" style="justify-content:space-between;margin-top:14px"><button class="btn sm" type="button" data-kan-action="profile-password-change">Alterar senha</button><button class="btn sm danger" type="button" data-kan-action="profile-delete-account">Excluir minha conta</button></div><div id="profileError" class="auth-error" role="status"></div></div>';
  openModal(html,true);
}
function kmsProfileFileChanged(event){
  const file=event.target.files?.[0];if(!file)return;
  kanProcessImage(file,256,.78,data=>{
    if(!data){toast('Arquivo recusado. Use JPG, PNG ou WEBP de até 8 MB.',true);event.target.value='';return;}
    if(data.length>100000){toast('Essa imagem ficou grande demais. Tente uma imagem menor.',true);event.target.value='';return;}
    KMS_PROFILE_AVATAR_DRAFT=data;$('#profileAvatarPreview').src=data;$('#profileAvatarPreview').hidden=false;$('#profileAvatarFallback').style.display='none';
  },8*1024*1024);
}
function kmsRemoveProfilePhoto(){
  KMS_PROFILE_AVATAR_DRAFT='';const preview=$('#profileAvatarPreview'),fallback=$('#profileAvatarFallback');
  if(preview){preview.removeAttribute('src');preview.hidden=true;}if(fallback)fallback.style.display='flex';
  const input=$('#profileAvatarFile');if(input)input.value='';
}
async function kmsSaveProfile(){
  const name=String($('#profileDisplayName')?.value||'').trim().replace(/[<>]/g,'').slice(0,32);
  const bio=String($('#profileBio')?.value||'').trim().slice(0,160),error=$('#profileError'),button=$('#profileSaveBtn');
  if(name.length<3){error.textContent='O nome precisa ter pelo menos 3 caracteres.';return;}
  button.disabled=true;button.textContent='Salvando…';error.textContent='';
  try{
    const profileData={display_name:name,avatar_url:KMS_PROFILE_AVATAR_DRAFT||'',bio};
    if(typeof KMS_CURRENT_USER==='string'){
      localStorage.setItem(kmsLocalProfileKey(KMS_CURRENT_USER),JSON.stringify(profileData));
    }else{
      const {data,error:saveError}=await kmsCloud.auth.updateUser({data:profileData});
      if(saveError)throw saveError;
      if(data?.user)KMS_CURRENT_USER=data.user;
      const {error:profileError}=await kmsCloud.from('profiles').upsert({
        id:KMS_CURRENT_USER.id,
        display_name:name,
        avatar_url:profileData.avatar_url,
        updated_at:new Date().toISOString()
      },{onConflict:'id'});
      if(profileError)throw profileError;
    }
    kmsSetHeaderProfile(KMS_CURRENT_USER);closeModal();toast('Perfil atualizado com sucesso!');
  }catch(e){error.textContent=e.message||'Não foi possível salvar seu perfil.';}
  finally{if($('#profileSaveBtn')){button.disabled=false;button.textContent='Salvar perfil';}}
}

async function kmsChangePassword(){
  const first=prompt('Digite a nova senha (mínimo de 10 caracteres):');
  if(first===null)return;
  if(first.length<10){toast('Use uma senha com pelo menos 10 caracteres.',true);return;}
  const second=prompt('Digite a nova senha novamente:');
  if(second===null)return;
  if(first!==second){toast('As senhas não coincidem.',true);return;}
  const {error}=await kmsCloud.auth.updateUser({password:first});
  if(error){toast(error.message||'Não foi possível alterar a senha.',true);return;}
  toast('Senha alterada com sucesso.');
}
async function kmsDeleteAccount(){
  if(!KMS_CURRENT_USER||typeof KMS_CURRENT_USER==='string'){toast('A exclusão exige uma conta online autenticada.',true);return;}
  if(!confirm('A exclusão é permanente. Suas fichas, campanhas próprias, perfil e dados na nuvem serão apagados. Exporte um backup antes. Deseja continuar?'))return;
  if(prompt('Para confirmar, digite APAGAR:')!=='APAGAR')return;
  try{
    const {data:{session}}=await kmsCloud.auth.getSession();
    if(!session?.access_token)throw new Error('Sua sessão expirou. Entre novamente.');
    const response=await fetch(KMS_SUPABASE_URL+'/functions/v1/delete-account',{
      method:'POST',
      headers:{apikey:KMS_SUPABASE_KEY,Authorization:'Bearer '+session.access_token}
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok||!result.success)throw new Error(result.error||'Não foi possível excluir a conta.');
    try{
      localStorage.removeItem(KEY);
      localStorage.removeItem(KMS_SESSION_KEY);
      localStorage.removeItem(kmsDeletedStorageKey('char',KMS_CURRENT_USER));
      localStorage.removeItem(kmsDeletedStorageKey('camp',KMS_CURRENT_USER));
      const prefix='kan_private_board_notes_v2:'+KMS_CURRENT_USER.id+':';
      Object.keys(localStorage).filter(k=>k.startsWith(prefix)).forEach(k=>localStorage.removeItem(k));
    }catch(_){}
    await kmsCloud.auth.signOut({scope:'local'}).catch(()=>{});
    alert('Conta excluída com sucesso.');
    location.reload();
  }catch(e){toast(e.message||'Falha ao excluir a conta.',true);}
}
async function kmsLogout(){
  if(!confirm('Deseja sair da sua conta? Os dados sincronizados continuarão salvos na nuvem.'))return;
  if(!save())return;
  clearTimeout(kmsCloudTimer);
  try{
    await kmsSyncCloud();
  }catch(e){
    console.error('Falha ao sincronizar antes de sair:',e);
    toast('Não foi possível concluir a sincronização. Sua conta continua conectada; tente sair novamente quando a conexão estabilizar.',true);
    return;
  }
  const {error}=await kmsCloud.auth.signOut();
  if(error){toast('Não foi possível sair: '+error.message,true);return;}
  KMS_CURRENT_USER=null; kmsCloudReady=false;
  $('#accountBadge').hidden=true; $('#authGate').hidden=false;
  $('#kmsPassword').value=''; $('#kmsEmail').value=''; $('#kmsUsername').value='';
  DB={chars:[],camps:[],meta:{v:1,tools:{dice:[],init:[],initByCamp:{},notes:'',notesAt:0}}};
  kmsSetAuthMode('login');
}
function save(){
  let ok=true;
  try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){ok=false;toast('Não foi possível salvar a cópia local.',true);}
  if(KMS_CURRENT_USER) kmsQueueCloudSync();
  return ok;
}
function kmsCloudConflict(kind,id){
  const error=new Error('Conflito de sincronização: este '+(kind==='char'?'personagem':'registro da campanha')+' foi alterado em outro aparelho. Seus dados locais foram preservados. Atualize a nuvem antes de tentar novamente.');
  error.code='KAN_SYNC_CONFLICT';error.kind=kind;error.recordId=id;return error;
}
function kmsQueueCloudSync(){
  clearTimeout(kmsCloudTimer);
  kmsCloudTimer=setTimeout(()=>kmsSyncCloud().catch(e=>{console.error(e);const s=$('#saveState');if(s){s.textContent=e.code==='KAN_SYNC_CONFLICT'?'conflito na nuvem':'erro na nuvem';s.className='savestate dirty';}if(e.code==='KAN_SYNC_CONFLICT')kmsOpenConflict(e).catch(err=>{console.error(err);toast('Não foi possível carregar a comparação da nuvem.',true);});}),900);
}
async function kmsWriteVersioned(table,row,version,ownerColumn,ownerId,kind){
  const query=kmsCloud.from(table);
  if(version==null){
    const inserted=await query.insert(row).select('id,version').single();
    if(inserted.error)throw inserted.error;
    return inserted.data.version;
  }
  let update=query.update(Object.assign({},row,{version:version+1})).eq('id',row.id).eq('version',version);
  if(ownerColumn)update=update.eq(ownerColumn,ownerId);
  const result=await update.select('id,version').maybeSingle();
  if(result.error)throw result.error;
  if(!result.data)throw kmsCloudConflict(kind,row.id);
  return result.data.version;
}
function kmsSyncCloud(){
  if(!KMS_CURRENT_USER)return Promise.resolve();
  const userId=KMS_CURRENT_USER.id;
  const syncRun=async()=>{
    if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
    const deletedChars=kmsDeletedIds('char'),deletedCamps=kmsDeletedIds('camp');
    for(const c of DB.chars){
      if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
      if((c.remoteId&&deletedChars.has(String(c.remoteId)))||deletedChars.has('local:'+String(c.id)))continue;
      if(!c.remoteId)c.remoteId=kmsUuid();
      const cloudData=JSON.parse(JSON.stringify(c));delete cloudData._cloudVersion;
      c._cloudVersion=await kmsWriteVersioned('characters',{id:c.remoteId,user_id:userId,name:c.name,data:cloudData,updated_at:new Date().toISOString()},Number.isFinite(Number(c._cloudVersion))?Number(c._cloudVersion):null,'user_id',userId,'char');
    }
    for(const k of DB.camps){
      if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
      if((k.remoteId&&deletedCamps.has(String(k.remoteId)))||deletedCamps.has('local:'+String(k.id)))continue;
      if(k.ownerId && k.ownerId!==userId)continue;
      if(!k.remoteId)k.remoteId=kmsUuid();
      const cloudData=JSON.parse(JSON.stringify(k));
      delete cloudData.inviteCode;delete cloudData.inviteToken;delete cloudData.codeExpiresAt;delete cloudData.ownerId;delete cloudData.remoteId;delete cloudData._cloudVersion;
      k._cloudVersion=await kmsWriteVersioned('campaigns',{id:k.remoteId,owner_id:userId,title:k.name,data:cloudData,updated_at:new Date().toISOString()},Number.isFinite(Number(k._cloudVersion))?Number(k._cloudVersion):null,'owner_id',userId,'camp');
      k.ownerId=userId;
    }
    if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
    try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(_){}
    kmsCloudReady=true;
    const s=$('#saveState');if(s){s.textContent='sincronizado';s.className='savestate saved';}
  };
  const task=kmsCloudSyncQueue.catch(()=>{}).then(syncRun);
  kmsCloudSyncQueue=task.catch(()=>{});
  return task;
}
function kmsConflictComparable(kind,obj){
  const copy=JSON.parse(JSON.stringify(obj||{}));
  ['remoteId','ownerId','_cloudVersion','updated_at','version'].forEach(k=>delete copy[k]);
  if(kind==='camp'){['inviteCode','inviteToken','codeExpiresAt'].forEach(k=>delete copy[k]);}
  return copy;
}
function kmsConflictValue(value){
  if(value===undefined)return '—';
  const raw=typeof value==='string'?value:JSON.stringify(value);
  return esc(String(raw).length>180?String(raw).slice(0,177)+'…':String(raw));
}
async function kmsOpenConflict(error){
  const kind=error.kind,id=String(error.recordId),table=kind==='char'?'characters':'campaigns';
  const local=(kind==='char'?DB.chars:DB.camps).find(x=>String(x.remoteId)===id);
  if(!local)throw new Error('Registro local não encontrado.');
  const ownerCol=kind==='char'?'user_id':'owner_id';
  let q=kmsCloud.from(table).select('id,name,data,version'+(kind==='camp'?',owner_id,title':'')).eq('id',id).eq(ownerCol,KMS_CURRENT_USER.id);
  const result=await q.maybeSingle();
  if(result.error)throw result.error;
  if(!result.data)throw new Error('O registro não está mais disponível na nuvem.');
  const row=result.data,cloud=Object.assign({},row.data||{});
  if(kind==='char')Object.assign(cloud,{id:cloud.id||row.id,remoteId:row.id,name:row.name,_cloudVersion:Number(row.version)||1});
  else {delete cloud.inviteCode;delete cloud.inviteToken;delete cloud.codeExpiresAt;delete cloud.ownerId;delete cloud.remoteId;Object.assign(cloud,{id:cloud.id||row.id,remoteId:row.id,ownerId:row.owner_id,name:row.title,_cloudVersion:Number(row.version)||1});}
  const a=kmsConflictComparable(kind,local),b=kmsConflictComparable(kind,cloud);
  const keys=Array.from(new Set(Object.keys(a).concat(Object.keys(b))));
  const diffs=keys.filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]));
  KMS_PENDING_CONFLICT={kind,id,version:Number(row.version)||1,local:JSON.parse(JSON.stringify(local)),cloud,table,ownerCol};
  const labels={name:'Nome',classe:'Classe',origem:'Origem',trilha:'Trilha',nex:'NEX',atributos:'Atributos',pericias:'Perícias',inventario:'Inventário',rituais:'Rituais',habilidades:'Habilidades',membros:'Membros',jogadores:'Jogadores',bestiario:'Bestiário',sessoes:'Sessões',npc:'NPCs'};
  const list=diffs.length?diffs.slice(0,18).map(key=>'<div class="panel" style="margin:8px 0;padding:10px"><b>'+esc(labels[key]||key)+'</b><div class="hint">Seu aparelho: '+kmsConflictValue(a[key])+'</div><div class="hint">Nuvem: '+kmsConflictValue(b[key])+'</div></div>').join(''):'<p class="hint">Não foram encontradas diferenças nos campos principais. A versão da nuvem, porém, é mais recente.</p>';
  openModal('<div class="modal-head"><div><div class="eyebrow">SINCRONIZAÇÃO</div><h2>Conflito de edição</h2></div></div><p class="hint">Este '+(kind==='char'?'personagem':'registro da campanha')+' foi alterado em outro aparelho. Compare antes de escolher. Sua cópia local continua preservada.</p><div class="panel"><b>Versões</b><p class="hint">Sua cópia: '+kmsConflictValue(local._cloudVersion)+' · Nuvem: '+kmsConflictValue(row.version)+'</p></div><h3>Diferenças encontradas ('+diffs.length+')</h3><div style="max-height:42vh;overflow:auto">'+list+'</div><div class="mfoot"><button class="btn ghost" data-kan-action="sync-conflict-cloud">Usar versão da nuvem</button><button class="btn primary" data-kan-action="sync-conflict-local">Manter minha versão</button><button class="btn" data-kan-action="modal-close">Decidir depois</button></div>',true);
}
async function kmsResolveConflict(choice){
  const pending=KMS_PENDING_CONFLICT;if(!pending)return;
  const {kind,id,version,local,cloud,table,ownerCol}=pending;
  const list=kind==='char'?DB.chars:DB.camps,index=list.findIndex(x=>String(x.remoteId)===id);
  if(index<0)throw new Error('Registro local não encontrado.');
  if(choice==='cloud'){
    list[index]=kind==='char'?normChar(cloud):normCamp(cloud);
    try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(_){}
    KMS_PENDING_CONFLICT=null;closeModal();
    if(kind==='char')renderChars();else renderCamps();
    toast('Versão da nuvem carregada neste aparelho.');
    return;
  }
  const userId=KMS_CURRENT_USER?.id;if(!userId)throw new Error('Entre novamente na sua conta.');
  const source=JSON.parse(JSON.stringify(local));
  const data=JSON.parse(JSON.stringify(source));delete data._cloudVersion;
  const row=kind==='char'?{id,user_id:userId,name:source.name,data,updated_at:new Date().toISOString()}:(()=>{delete data.inviteCode;delete data.inviteToken;delete data.codeExpiresAt;delete data.ownerId;delete data.remoteId;return {id,owner_id:userId,title:source.name,data,updated_at:new Date().toISOString()};})();
  const nextVersion=await kmsWriteVersioned(table,row,version,ownerCol,userId,kind);
  source._cloudVersion=nextVersion;list[index]=kind==='char'?normChar(source):normCamp(source);
  try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(_){}
  KMS_PENDING_CONFLICT=null;closeModal();
  const s=$('#saveState');if(s){s.textContent='sincronizado';s.className='savestate saved';}
  if(kind==='char')renderChars();else renderCamps();
  toast('Sua versão foi salva na nuvem.');
}
async function kmsLoadCloud(){
  if(!KMS_CURRENT_USER)return;
  const userId=KMS_CURRENT_USER.id;
  await kmsCloudSyncQueue.catch(()=>{});
  if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
  const [cr,kr]=await Promise.all([
    kmsCloud.from('characters').select('id,name,data,updated_at,version').eq('user_id',userId),
    kmsCloud.from('campaigns').select('id,owner_id,title,data,updated_at,version')
  ]);
  if(!KMS_CURRENT_USER||KMS_CURRENT_USER.id!==userId)return;
  if(cr.error)throw cr.error;if(kr.error)throw kr.error;
  const deletedChars=kmsDeletedIds('char'),deletedCamps=kmsDeletedIds('camp');
  const remoteCharIds=new Set((cr.data||[]).map(row=>String(row.id)));
  const remoteCampIds=new Set((kr.data||[]).map(row=>String(row.id)));
  // Mantém registros locais que ainda não existem na nuvem, mesmo se um ID remoto
  // tiver sido reservado antes de uma tentativa de sincronização que falhou.
  const localChars=DB.chars.filter(c=>(!c.remoteId||!remoteCharIds.has(String(c.remoteId)))&&!deletedChars.has('local:'+String(c.id))&&!deletedChars.has(String(c.remoteId||'')));
  const localCamps=DB.camps.filter(c=>(!c.remoteId||!remoteCampIds.has(String(c.remoteId)))&&!deletedCamps.has('local:'+String(c.id))&&!deletedCamps.has(String(c.remoteId||''))).map(c=>{delete c.inviteCode;delete c.inviteToken;delete c.codeExpiresAt;return c;});
  const remoteChars=(cr.data||[]).filter(row=>!deletedChars.has(String(row.id))).map(row=>normChar(Object.assign({},row.data||{},{id:(row.data&&row.data.id)||row.id,remoteId:row.id,name:row.name,_cloudVersion:Number(row.version)||1})));
  const remoteCamps=(kr.data||[]).filter(row=>!deletedCamps.has(String(row.id))).map(row=>{
    const safeData=Object.assign({},row.data||{});
    delete safeData.inviteCode;delete safeData.inviteToken;delete safeData.codeExpiresAt;delete safeData.ownerId;delete safeData.remoteId;
    return normCamp(Object.assign(safeData,{id:(row.data&&row.data.id)||row.id,remoteId:row.id,ownerId:row.owner_id,name:row.title,_cloudVersion:Number(row.version)||1}));
  });
  DB.chars=remoteChars.concat(localChars);
  DB.camps=remoteCamps.concat(localCamps);
  try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(_){}
  // Envia dados locais antigos para a conta online sem substituir os registros da nuvem.
  if(localChars.length||localCamps.length) await kmsSyncCloud();
  const s=$('#saveState');if(s){s.textContent='sincronizado';s.className='savestate saved';}
  renderCamps();
}
async function kmsJoinCampaignByCode(){
  const input=$('#kmsJoinCode'), code=String(input?.value||'').trim();
  if(!/^\d{4}$/.test(code)){toast('Digite um código de 4 números.',true);return;}
  const {data,error}=await kmsCloud.rpc('join_campaign_by_code',{p_code:code});
  if(error){toast(error.message,true);return;}
  const row=Array.isArray(data)?data[0]:data;
  if(!row){toast('Código inválido, expirado ou limite de tentativas atingido.',true);return;}
  await kmsLoadCloud();
  const camp=DB.camps.find(c=>c.remoteId===(row?.campaign_id));
  if(camp){openCamp(camp.id);toast('Você entrou na campanha!');}else toast('Campanha adicionada à sua conta.');
}
function kmsMakeInviteUrl(token){
  if(!/^https?:$/.test(location.protocol))return '';
  const url=new URL(location.href);
  url.searchParams.set('invite',String(token));
  url.hash='';
  return url.toString();
}
async function kmsCopyInviteText(value){
  try{
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);toast('Copiado!');return true;}
  }catch(_){}
  const field=document.createElement('textarea');field.value=value;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
  let ok=false;try{ok=document.execCommand('copy');}catch(_){}field.remove();
  if(ok)toast('Copiado!');else toast('Não foi possível copiar automaticamente. Selecione e copie o texto.',true);
  return ok;
}
async function kmsShareInviteLink(){
  const field=$('#kmsInviteLink');const link=field?.value||'';if(!link)return;
  if(navigator.share){
    try{await navigator.share({title:'Convite para campanha no K.A.N',text:'Entre na minha campanha pelo K.A.N:',url:link});return;}
    catch(e){if(e?.name==='AbortError')return;}
  }
  await kmsCopyInviteText(link);
}
async function kmsShareCampaign(id){
  const k=getCamp(id);if(!k)return;
  try{
    if(!KMS_CURRENT_USER)throw new Error('Entre na sua conta antes de compartilhar uma campanha.');
    if(!k.remoteId)await kmsSyncCloud();
    if(!k.remoteId)throw new Error('Não foi possível sincronizar a campanha.');
    const {data,error}=await kmsCloud.rpc('create_campaign_invite_details',{p_campaign_id:k.remoteId});
    if(error)throw error;
    const row=Array.isArray(data)?data[0]:data;
    if(!row?.invite_token)throw new Error('O convite foi criado, mas não foi retornado.');
    k.inviteCode=String(row.invite_code||'');k.inviteToken=row.invite_token;k.codeExpiresAt=row.code_expires_at;
    save();
    const link=kmsMakeInviteUrl(row.invite_token);
    const linkPanel=link?'<label class="field"><span>Link para WhatsApp ou Discord</span><input id="kmsInviteLink" value="'+esc(link)+'" readonly data-kan-action="select-input-on-click"></label><div class="mfoot"><button class="btn primary" data-kan-action="campaign-invite-share">Compartilhar link</button><button class="btn" data-kan-action="campaign-invite-copy-link">Copiar link</button><button class="btn ghost" data-kan-action="modal-close">Fechar</button></div>':'<div class="auth-note">O link de convite fica disponível quando o K.A.N está publicado em HTTPS.</div><div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Fechar</button></div>';
    openModal('<h2>Compartilhar campanha</h2><div class="msub">Envie o link ou o código para seus jogadores.</div><div class="panel"><div class="eyebrow">CÓDIGO DE 4 DÍGITOS</div><div style="font-size:34px;font-weight:900;letter-spacing:.25em;color:var(--red2);text-align:center">'+esc(k.inviteCode)+'</div><div class="hint">O código expira em 30 dias. Há limite de tentativas para proteger sua campanha.</div><button class="btn primary" style="margin-top:12px" data-kan-action="campaign-invite-copy-code" data-kan-text="'+esc(k.inviteCode)+'">Copiar código</button></div>'+linkPanel,true);
  }catch(e){toast(e.message||'Não foi possível gerar o convite.',true);}
}
async function kmsHandleInviteLink(){
  const token=new URLSearchParams(location.search).get('invite');
  if(!token||!KMS_CURRENT_USER)return;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)){history.replaceState({},'',location.pathname);toast('Link de convite inválido.',true);return;}
  const {data,error}=await kmsCloud.rpc('join_campaign_by_token',{p_token:token});
  if(error){toast(error.message,true);return;}
  history.replaceState({},'',location.pathname);
  await kmsLoadCloud();
  const row=Array.isArray(data)?data[0]:data;
  const camp=DB.camps.find(c=>c.remoteId===row?.campaign_id);
  if(camp){openCamp(camp.id);toast('Você entrou na campanha pelo convite!');}
}

/* Acrescenta a entrada por código sem alterar o restante da tela de campanhas. */
const kmsRenderCampsOriginal=renderCamps;
renderCamps=function(){
  kmsRenderCampsOriginal();
  const host=$('#v-camps');if(!host||$('#kmsJoinPanel'))return;
  const panel=document.createElement('div');panel.id='kmsJoinPanel';panel.className='card';panel.style.cssText='margin:0 0 18px;padding:16px;display:flex;gap:10px;align-items:end;flex-wrap:wrap';
  panel.innerHTML='<div style="flex:1;min-width:190px"><div class="eyebrow">Entrar em uma mesa</div><label class="field" for="kmsJoinCode">Insira o código de campanha</label><input class="input" id="kmsJoinCode" maxlength="4" inputmode="numeric" pattern="[0-9]{4}" placeholder="Ex.: 4821" style="width:100%"></div><button class="btn primary" type="button" data-kan-action="campaign-join-code">Entrar na campanha</button>';
  const head=host.querySelector('.page-head');if(head)head.insertAdjacentElement('afterend',panel);else host.prepend(panel);
};
const kmsRenderCampOriginal=renderCamp;
renderCamp=function(){
  kmsRenderCampOriginal();
  const k=getCamp(CUR.camp);const actions=$('#v-camp .sheet-head .actions');
  if(k&&actions&&!$('#kmsShareCampaignBtn')){
    const b=document.createElement('button');b.id='kmsShareCampaignBtn';b.className='btn sm primary';b.textContent='Código campanha';b.addEventListener('click',()=>kmsShareCampaign(k.id));actions.insertBefore(b,actions.firstChild);
  }
};
const kmsDoDelCampOriginal=doDelCamp;
doDelCamp=function(id){
  const k=getCamp(id);
  if(k?.remoteId&&KMS_CURRENT_USER){kmsCloud.from('campaigns').delete().eq('id',k.remoteId).eq('owner_id',KMS_CURRENT_USER.id).then(({error})=>{if(error)toast('A campanha foi removida localmente, mas não da nuvem: '+error.message,true);});}
  kmsDoDelCampOriginal(id);
};
const kmsDupCampOriginal=dupCamp;
dupCamp=function(id){kmsDupCampOriginal(id);const k=DB.camps[DB.camps.length-1];if(k){k.remoteId=null;k.ownerId=null;save();}};


/* Mantém exclusões sincronizadas entre sessões e dispositivos. */
function kmsDeletedStorageKey(kind,user=KMS_CURRENT_USER){
  const key=kind==='char'?'kan_deleted_char_ids':'kan_deleted_campaign_ids';
  // Dados locais de cada conta ficam isolados no mesmo navegador.
  // A chave antiga sem sufixo é reservada apenas ao modo sem conta.
  if(user&&typeof user==='object'&&user.id)return key+':'+String(user.id);
  if(typeof user==='string'&&user)return key+':local:'+user.toLowerCase();
  return key;
}
function kmsDeletedIds(kind){
  const key=kind==='char'?'kan_deleted_char_ids':'kan_deleted_campaign_ids';
  let localValues=[];try{localValues=JSON.parse(localStorage.getItem(kmsDeletedStorageKey(kind))||'[]');}catch(_){}
  const remoteValues=KMS_CURRENT_USER?.user_metadata?.[key];
  return new Set([...(Array.isArray(localValues)?localValues:[]),...(Array.isArray(remoteValues)?remoteValues:[])].map(String));
}
async function kmsRememberDeleted(kind,id,remoteId,ownerId){
  const key=kind==='char'?'kan_deleted_char_ids':'kan_deleted_campaign_ids';
  const ids=kmsDeletedIds(kind);
  if(remoteId)ids.add(String(remoteId));else ids.add('local:'+String(id));
  // Grava a exclusão na área local desta conta antes de qualquer chamada de rede.
  localStorage.setItem(kmsDeletedStorageKey(kind),JSON.stringify(Array.from(ids)));
  if(!KMS_CURRENT_USER)return;
  const metadata=Object.assign({},KMS_CURRENT_USER.user_metadata||{},{[key]:Array.from(ids)});
  const {data,error}=await kmsCloud.auth.updateUser({data:metadata});
  if(error)throw error;
  if(data?.user)KMS_CURRENT_USER=data.user;
  if(remoteId&&kind==='char'){
    const result=await kmsCloud.from('characters').delete().eq('id',remoteId).eq('user_id',KMS_CURRENT_USER.id);
    if(result.error)throw result.error;
  }else if(remoteId&&kind==='camp'&&(!ownerId||ownerId===KMS_CURRENT_USER.id)){
    const result=await kmsCloud.from('campaigns').delete().eq('id',remoteId).eq('owner_id',KMS_CURRENT_USER.id);
    if(result.error)throw result.error;
  }
}
const kmsDeleteCharOriginal=doDelChar;
doDelChar=async function(id){
  const c=getChar(id);
  try{if(c)await kmsRememberDeleted('char',id,c.remoteId);}
  catch(e){console.error('Falha ao sincronizar exclusão do agente:',e);toast('A exclusão será local, mas não foi possível sincronizá-la: '+(e.message||'erro'),true);}
  kmsDeleteCharOriginal(id);
};
const kmsDeleteCampOriginal=doDelCamp;
doDelCamp=async function(id){
  const k=getCamp(id);
  try{if(k)await kmsRememberDeleted('camp',id,k.remoteId,k.ownerId);}
  catch(e){console.error('Falha ao sincronizar exclusão da campanha:',e);toast('A exclusão será local, mas não foi possível sincronizá-la: '+(e.message||'erro'),true);}
  kmsDeleteCampOriginal(id);
};


/* =========================================================
   RECURSOS, CAMADAS, EXTENSÕES E CÂMERA DA MESA
   ========================================================= */
function boardTogglePanel(name){
  const allowed=['combat','chat','library','options','resources','extensions'];
  if(!allowed.includes(name))return;
  const target=$('#board'+name.charAt(0).toUpperCase()+name.slice(1)+'Panel');
  if(!target)return;
  const opening=target.hidden;
  allowed.forEach(n=>{const el=$('#board'+n.charAt(0).toUpperCase()+n.slice(1)+'Panel');if(el)el.hidden=true;});
  target.hidden=!opening;
  if(!opening)return;
  if(name==='combat')boardRenderCombat();
  if(name==='chat')boardRenderChat();
  if(name==='library')boardRenderLibrary();
  if(name==='options')boardRenderOptions();
  if(name==='resources')boardRenderResources();
  if(name==='extensions')boardRenderExtensions();
  if(name==='chat'){const log=$('#boardChatLog');if(log)log.scrollTop=log.scrollHeight;}
}
function boardLayerState(b=boardData()){
  if(!b)return {};
  b.layers=Object.assign({map:true,tokens:true,objects:true,draw:true,grid:true,fog:true},b.layers||{});
  return b.layers;
}
function boardRenderOptions(){
  const p=$('#boardOptionsPanel'),b=boardData();if(!p||p.hidden||!b)return;
  const a=boardLayerState(b),items=[['map','Mapa'],['tokens','Tokens'],['objects','Objetos'],['draw','Desenhos'],['grid','▦ Grade']];
  p.innerHTML='<div class="row" style="justify-content:space-between"><h3>Opções da mesa</h3><button class="btn sm" data-kan-action="board-panel-options">Fechar</button></div><p class="hint">Mostre ou oculte elementos da cena sem apagar o conteúdo.</p><div class="row" style="gap:8px;flex-wrap:wrap">'+items.map(([id,label])=>'<button class="btn sm '+(a[id]?'primary':'')+'" type="button" data-kan-action="board-set-layer" data-kan-id="'+esc(id)+'">'+(a[id]?'◉ ':'○ ')+label+'</button>').join('')+'</div>';
}
function boardSetLayer(name){
  const b=boardData();if(!b||!['map','tokens','objects','draw','grid','fog'].includes(name))return;
  const a=boardLayerState(b);a[name]=!a[name];boardSave();boardRender();if($('#boardOptionsPanel')&&!$('#boardOptionsPanel').hidden)boardRenderOptions();
}
function boardApplyLayers(){
  const b=boardData();if(!b)return;const a=boardLayerState(b);
  const set=(id,on)=>{const el=$(id);if(el)el.style.display=on?'':'none';};
  set('#boardMap',a.map);set('#boardTokens',a.tokens);set('#boardObjects',a.objects);
  set('#boardDraw',a.draw);set('#boardGrid',a.grid&&!!b.grid);set('#boardFogCanvas',a.fog&&!!b.fog);
}
function boardResourceStore(){
  const k=boardCamp();if(!k)return null;
  if(!Array.isArray(k.boardResources))k.boardResources=[];
  return k.boardResources;
}
function boardSaveResource(type,id){
  const b=boardData(),store=boardResourceStore();if(!b||!store)return;
  let item=null;
  if(type==='map'&&b.mapa)item={type:'map',name:'Mapa da cena',data:{mapa:b.mapa,mapFit:b.mapFit||'contain',largura:b.largura||1100,altura:b.altura||720}};
  if(type==='token'){const t=(b.tokens||[]).find(x=>x.id===id);if(t)item={type:'token',name:t.nome||'Token',data:JSON.parse(JSON.stringify(t))};}
  if(type==='object'){const o=(b.objetos||[]).find(x=>x.id===id);if(o)item={type:'object',name:o.nome||'Objeto',data:JSON.parse(JSON.stringify(o))};}
  if(!item)return toast('Não há recurso desse tipo para salvar.',true);
  const name=prompt('Nome para salvar na biblioteca:',item.name);if(name===null)return;
  item.name=String(name).trim().slice(0,60)||item.name;item.id=uid();item.createdAt=Date.now();
  store.push(item);boardSave();boardRenderResources();toast('Recurso salvo na biblioteca da campanha.');
}
function boardSaveAllResources(){
  const b=boardData(),store=boardResourceStore();if(!b||!store)return;
  let count=0;
  if(b.mapa){store.push({id:uid(),type:'map',name:'Mapa '+(store.filter(x=>x.type==='map').length+1),data:{mapa:b.mapa,mapFit:b.mapFit||'contain',largura:b.largura||1100,altura:b.altura||720},createdAt:Date.now()});count++;}
  (b.tokens||[]).forEach(t=>{store.push({id:uid(),type:'token',name:t.nome||'Token',data:JSON.parse(JSON.stringify(t)),createdAt:Date.now()});count++;});
  (b.objetos||[]).forEach(o=>{store.push({id:uid(),type:'object',name:o.nome||'Objeto',data:JSON.parse(JSON.stringify(o)),createdAt:Date.now()});count++;});
  if(!count)return toast('Esta cena ainda não tem mapa, tokens ou objetos para salvar.',true);
  boardSave();boardRenderResources();toast(count+' recurso(s) salvo(s) na biblioteca.');
}
function boardUseResource(id){
  const store=boardResourceStore(),b=boardData(),r=store&&store.find(x=>String(x.id)===String(id));if(!b||!r)return;
  const d=JSON.parse(JSON.stringify(r.data||{}));
  if(r.type==='map'){b.mapa=d.mapa||'';b.mapFit=d.mapFit||'contain';b.largura=d.largura||b.largura;b.altura=d.altura||b.altura;}
  else if(r.type==='token'){d.id=uid();d.x=50;d.y=50;b.tokens.push(d);}
  else if(r.type==='object'){d.id=uid();d.x=50;d.y=50;b.objetos.push(d);}
  boardSave();boardRender();toast('Recurso adicionado à cena.');
}
function boardDeleteResource(id){
  const store=boardResourceStore();if(!store)return;
  const i=store.findIndex(x=>String(x.id)===String(id));if(i<0)return;
  if(!confirm('Remover este recurso da biblioteca?'))return;
  store.splice(i,1);boardSave();boardRenderResources();
}
function boardRenderResources(){
  const p=$('#boardResourcesPanel');if(!p||p.hidden)return;
  const store=boardResourceStore()||[];
  const icon={map:'M',token:'T',object:'O'};
  p.innerHTML='<div class="row" style="justify-content:space-between;flex-wrap:wrap"><div><h3>▤ Biblioteca de recursos</h3><p class="hint">Mapas, tokens e objetos ficam salvos na campanha e podem ser reutilizados em outras cenas.</p></div><button class="btn sm" data-kan-action="board-panel-resources">Fechar</button></div><div class="row" style="gap:7px;flex-wrap:wrap;margin:10px 0"><button class="btn sm primary" data-kan-action="board-save-map-resource">Salvar mapa atual</button><button class="btn sm" data-kan-action="board-save-token-resource">Salvar token selecionado</button><button class="btn sm" data-kan-action="board-resources-save-all">Salvar todos os recursos da cena</button></div><div class="divider"></div>'+(store.length?store.map(r=>'<div class="board-library-item"><b>'+icon[r.type]+' '+esc(r.name)+'</b> <span class="hint">· '+(r.type==='map'?'Mapa':r.type==='token'?'Token':'Objeto')+'</span><div class="row" style="gap:7px;margin-top:7px"><button class="btn sm primary" data-kan-action="board-use-resource" data-kan-id="'+esc(r.id)+'">Adicionar à cena</button><button class="btn sm danger" data-kan-action="board-delete-resource" data-kan-id="'+esc(r.id)+'">Excluir</button></div></div>').join(''):'<p class="hint">Biblioteca vazia. Salve o mapa, tokens ou objetos desta cena para reutilizá-los depois.</p>');
}
function boardExtensionStore(){
  const k=boardCamp();if(!k)return null;
  if(!Array.isArray(k.boardModules))k.boardModules=[];
  return k.boardModules;
}
function boardAddExtension(){
  const list=boardExtensionStore();if(!list)return;
  const name=prompt('Nome do módulo:','Novo módulo');if(name===null||!name.trim())return;
  const description=prompt('Descrição do módulo:','');if(description===null)return;
  const choice=prompt('Escolha a função do módulo:\n1 = Anotações da sessão\n2 = Contador (ex.: pistas ou turnos)\n3 = Lista de tarefas','1');
  if(choice===null)return;
  const type=({'1':'notes','2':'counter','3':'checklist'})[choice.trim()];
  if(!type)return toast('Escolha 1, 2 ou 3.',true);
  list.push({id:uid(),name:name.trim().slice(0,50),description:description.trim().slice(0,400),type,enabled:true,content:'',count:0,items:[],createdAt:Date.now()});
  boardSave();boardRenderExtensions();toast('Módulo funcional criado.');
}
function boardToggleExtension(id){
  const list=boardExtensionStore(),m=list&&list.find(x=>String(x.id)===String(id));if(!m)return;
  m.enabled=!m.enabled;boardSave();boardRenderExtensions();
}
function boardDeleteExtension(id){
  const list=boardExtensionStore();if(!list)return;
  const i=list.findIndex(x=>String(x.id)===String(id));if(i<0||!confirm('Excluir este módulo?'))return;
  list.splice(i,1);boardSave();boardRenderExtensions();
}
function boardExtensionFind(id){const list=boardExtensionStore();return list&&list.find(x=>String(x.id)===String(id));}
function boardSaveExtensionNote(id){
  const m=boardExtensionFind(id),field=$('#boardExtNote_'+CSS.escape(String(id)));if(!m||!field)return;
  m.content=field.value.slice(0,5000);boardSave();toast('Anotações salvas.');
}
function boardAdjustExtensionCounter(id,delta){
  const m=boardExtensionFind(id);if(!m)return;
  m.count=Math.max(0,Math.min(999999,(Number(m.count)||0)+delta));boardSave();boardRenderExtensions();
}
function boardResetExtensionCounter(id){
  const m=boardExtensionFind(id);if(!m)return;
  m.count=0;boardSave();boardRenderExtensions();
}
function boardAddExtensionItem(id){
  const m=boardExtensionFind(id),field=$('#boardExtItem_'+CSS.escape(String(id)));if(!m||!field)return;
  const value=field.value.trim().slice(0,160);if(!value)return;
  if(!Array.isArray(m.items))m.items=[];
  m.items.push({id:uid(),text:value,done:false});field.value='';boardSave();boardRenderExtensions();
}
function boardToggleExtensionItem(id,itemId){
  const m=boardExtensionFind(id),item=m&&Array.isArray(m.items)&&m.items.find(x=>String(x.id)===String(itemId));if(!item)return;
  item.done=!item.done;boardSave();boardRenderExtensions();
}
function boardDeleteExtensionItem(id,itemId){
  const m=boardExtensionFind(id);if(!m||!Array.isArray(m.items))return;
  m.items=m.items.filter(x=>String(x.id)!==String(itemId));boardSave();boardRenderExtensions();
}
function boardRenderExtensions(){
  const p=$('#boardExtensionsPanel');if(!p||p.hidden)return;
  const list=boardExtensionStore()||[];
  const renderModule=m=>{
    const type=m.type||'notes';
    let body='';
    if(type==='counter')body='<div class="row" style="align-items:center;gap:8px"><button class="btn sm" data-kan-action="board-extension-counter-minus" data-kan-id="'+esc(m.id)+'">−</button><strong style="font-size:22px;min-width:48px;text-align:center">'+(Number(m.count)||0)+'</strong><button class="btn sm primary" data-kan-action="board-extension-counter-plus" data-kan-id="'+esc(m.id)+'">＋</button><button class="btn sm" data-kan-action="board-extension-counter-reset" data-kan-id="'+esc(m.id)+'">Zerar</button></div>';
    else if(type==='checklist')body='<div class="row" style="gap:6px"><input id="boardExtItem_'+esc(m.id)+'" class="input" maxlength="160" placeholder="Nova tarefa"><button class="btn sm primary" data-kan-action="board-extension-item-add" data-kan-id="'+esc(m.id)+'">Adicionar</button></div><div>'+(Array.isArray(m.items)?m.items.map(it=>'<div class="row" style="justify-content:space-between;gap:8px"><label><input type="checkbox" '+(it.done?'checked':'')+' data-kan-change="board-extension-item-toggle" data-kan-id="'+esc(m.id)+'" data-kan-key="'+esc(it.id)+'"> '+esc(it.text)+'</label><button class="btn sm danger" data-kan-action="board-extension-item-delete" data-kan-id="'+esc(m.id)+'" data-kan-key="'+esc(it.id)+'">×</button></div>').join(''):'')+'</div>';
    else body='<textarea id="boardExtNote_'+esc(m.id)+'" class="input" rows="4" maxlength="5000" placeholder="Escreva anotações para este módulo...">'+esc(m.content||'')+'</textarea><button class="btn sm primary" style="margin-top:6px" data-kan-action="board-extension-note-save" data-kan-id="'+esc(m.id)+'">Salvar anotações</button>';
    return '<div class="board-library-item"><div class="row" style="justify-content:space-between;gap:8px"><b>'+esc(m.name)+'</b><span class="tag">Ativo · '+(type==='counter'?'Contador':type==='checklist'?'Lista':'Anotações')+'</span></div><p>'+esc(m.description||'Sem descrição.')+'</p>'+body+'<div class="row" style="gap:7px;margin-top:8px"><button class="btn sm" data-kan-action="board-toggle-extension" data-kan-id="'+esc(m.id)+'">Desativar</button><button class="btn sm danger" data-kan-action="board-extension-delete" data-kan-id="'+esc(m.id)+'">Excluir</button></div></div>';
  };
  const enabled=list.filter(m=>m.enabled);
  p.innerHTML='<div class="row" style="justify-content:space-between"><div><h3>＋ Extensões da mesa</h3><p class="hint">Módulos que funcionam dentro da mesa: anotações, contadores e listas.</p></div><button class="btn sm" data-kan-action="board-panel-extensions">Fechar</button></div><button class="btn sm primary" style="margin:10px 0" data-kan-action="board-extension-add">＋ Criar módulo</button><div class="divider"></div>'+(enabled.length?enabled.map(renderModule).join(''):'<p class="hint">Nenhum módulo ativo. Crie um ou reative um desativado.</p>')+(list.some(m=>!m.enabled)?'<div class="divider"></div><h4>Desativados</h4>'+list.filter(m=>!m.enabled).map(m=>'<div class="row" style="justify-content:space-between"><span>'+esc(m.name)+'</span><button class="btn sm" data-kan-action="board-toggle-extension" data-kan-id="'+esc(m.id)+'">Reativar</button></div>').join(''):'');
}
/* Câmera: a área de trabalho pode ser percorrida livremente, com zoom no ponto do cursor. */
function boardCameraTransform(){
  const b=boardData();if(!b)return;
  const w=$('#boardWorld');if(!w)return;
  b.zoom=Math.max(.15,Math.min(4.5,Number(b.zoom)||1));
  b.panX=Number(b.panX)||0;b.panY=Number(b.panY)||0;
  w.style.transform='translate(calc(-50% + '+b.panX+'px),calc(-50% + '+b.panY+'px)) scale('+b.zoom+')';
}
function boardZoom(delta){
  const b=boardData();if(!b)return;
  const next=Math.max(.15,Math.min(4.5,(Number(b.zoom)||1)+delta));
  b.zoom=next;boardCameraTransform();boardSave();
}
function boardToolbarZoom(delta){
  const b=boardData();if(!b)return;
  b.zoom=Math.max(.15,Math.min(4.5,(Number(b.zoom)||1)+delta));
  boardCameraTransform();boardSave();
}
function boardToolbarZoomReset(){
  const b=boardData();if(!b)return;
  b.zoom=1;b.panX=0;b.panY=0;boardCameraTransform();boardSave();
}
function boardToolbarFit(){
  const b=boardData(),stage=$('#boardStage'),world=$('#boardWorld');if(!b||!stage||!world)return;
  if(b.fitRestoreView){
    const prev=b.fitRestoreView;
    b.zoom=Math.max(.15,Math.min(4.5,Number(prev.zoom)||1));
    b.panX=Number(prev.panX)||0;b.panY=Number(prev.panY)||0;
    delete b.fitRestoreView;
    boardCameraTransform();boardSave();return;
  }
  const sw=stage.clientWidth,sh=stage.clientHeight,ww=world.offsetWidth,wh=world.offsetHeight;
  if(!sw||!sh||!ww||!wh)return;
  b.fitRestoreView={zoom:Number(b.zoom)||1,panX:Number(b.panX)||0,panY:Number(b.panY)||0};
  b.zoom=Math.max(.15,Math.min(4.5,Math.min((sw-48)/ww,(sh-48)/wh)));
  b.panX=0;b.panY=0;boardCameraTransform();boardSave();
}
function boardTogglePan(){
  BOARD.panMode=!BOARD.panMode;
  const btn=$('#boardPanBtn');if(btn){btn.classList.toggle('primary',!!BOARD.panMode);btn.textContent='✥';btn.dataset.tooltip=BOARD.panMode?'Mover mesa: ligado':'Mover mesa';}
  const stage=$('#boardStage');if(stage)stage.style.cursor=BOARD.panMode?'grab':'';
}
function boardInstallCamera(){
  const stage=$('#boardStage');if(!stage||stage.dataset.cameraReady==='yes')return;
  stage.dataset.cameraReady='yes';
  // No celular, um dedo arrastando uma área vazia move a mesa diretamente.
  // Desativa o gesto nativo do navegador para evitar scroll/zoom acidental.
  stage.style.touchAction='none';
  let lastWheelZoomAt=0;
  let targetWheelZoom=null,wheelZoomFrame=0,lastWheelFrame=0;
  const clampWheelZoom=value=>Math.max(.15,Math.min(4.5,value));
  const animateWheelZoom=now=>{
    const b=boardData();if(!b){wheelZoomFrame=0;targetWheelZoom=null;return;}
    if(!lastWheelFrame)lastWheelFrame=now;
    const elapsed=Math.min(50,now-lastWheelFrame);lastWheelFrame=now;
    const current=clampWheelZoom(Number(b.zoom)||1);
    const smoothing=1-Math.exp(-elapsed/95);
    const next=current+(targetWheelZoom-current)*smoothing;
    if(Math.abs(targetWheelZoom-next)<0.00008){
      b.zoom=targetWheelZoom;boardCameraTransform();wheelZoomFrame=0;lastWheelFrame=0;targetWheelZoom=null;return;
    }
    b.zoom=next;boardCameraTransform();
    wheelZoomFrame=requestAnimationFrame(animateWheelZoom);
  };
  stage.addEventListener('wheel',e=>{
    if(!$('#boardOverlay')?.classList.contains('on'))return;
    if(e.target.closest('button,input,textarea,select,.board-extra-panel,.board-players,[contenteditable="true"]'))return;
    const b=boardData();if(!b)return;
    e.preventDefault();
    const raw=e.deltaY;
    if(!raw)return;
    const now=performance.now();
    if(now-lastWheelZoomAt<45)return;
    lastWheelZoomAt=now;
    if(targetWheelZoom===null)targetWheelZoom=clampWheelZoom(Number(b.zoom)||1);
    targetWheelZoom=clampWheelZoom(targetWheelZoom*Math.exp(-Math.sign(raw)*0.005));
    if(!wheelZoomFrame){lastWheelFrame=0;wheelZoomFrame=requestAnimationFrame(animateWheelZoom);}
    clearTimeout(stage.__kanWheelSaveTimer);
    stage.__kanWheelSaveTimer=setTimeout(()=>boardSave(),220);
  },{passive:false});
  stage.addEventListener('pointerdown',e=>{
    const touchPan=e.pointerType==='touch';
    if((!BOARD.panMode&&!touchPan)||e.button!==0||BOARD.drawing||BOARD.ruler)return;
    if(e.target.closest('button,input,textarea,select,.board-token,.board-object,.board-extra-panel,.board-players,[contenteditable="true"]'))return;
    const b=boardData();if(!b)return;
    e.preventDefault();
    BOARD.cameraDrag={x:e.clientX,y:e.clientY,panX:Number(b.panX)||0,panY:Number(b.panY)||0,pointerId:e.pointerId};
    try{stage.setPointerCapture(e.pointerId);}catch(_){}
    stage.style.cursor='grabbing';
  });
  stage.addEventListener('pointermove',e=>{
    const d=BOARD.cameraDrag;if(!d||d.pointerId!==e.pointerId)return;
    const b=boardData();if(!b)return;
    e.preventDefault();
    b.panX=d.panX+e.clientX-d.x;b.panY=d.panY+e.clientY-d.y;
    boardCameraTransform();
  },{passive:false});
  const finish=e=>{
    if(!BOARD.cameraDrag||BOARD.cameraDrag.pointerId!==e.pointerId)return;
    BOARD.cameraDrag=null;stage.style.cursor=BOARD.panMode?'grab':'';
    boardSave();
  };
  stage.addEventListener('pointerup',finish);stage.addEventListener('pointercancel',finish);
}
const boardRenderBeforeLayers=boardRender;
boardRender=function(){
  boardRenderBeforeLayers();
  const b=boardData();if(!b)return;
  boardCameraTransform();boardApplyLayers();
  const pan=$('#boardPanBtn');if(pan){pan.classList.toggle('primary',!!BOARD.panMode);pan.textContent='✥';pan.dataset.tooltip=BOARD.panMode?'Mover mesa: ligado':'Mover mesa';}
  const fog=$('#boardFogBtn');if(fog){fog.style.display='';fog.disabled=false;fog.title='Névoa: ativar ou desativar';fog.setAttribute('aria-label','Ativar ou desativar névoa');}
};
const boardOpenBeforeCamera=openBoard;
openBoard=function(sceneId=null){boardOpenBeforeCamera(sceneId);boardInstallCamera();};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',kmsRestoreSession,{once:true});
else kmsRestoreSession();
