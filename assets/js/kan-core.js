
/* =========================================================
   K.A.N — Registro de Agentes (arquivo único, offline)
   Dados só no localStorage deste navegador.
   ========================================================= */
'use strict';

let KEY = 'kamsamida_v1';
const KMS_ACCOUNTS_KEY = 'kamsamida_accounts_v1';
const KMS_SESSION_KEY = 'kamsamida_active_account_v1';
let KMS_AUTH_MODE = 'login';
let KMS_CURRENT_USER = null;
let KMS_APP_STARTED = false;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

function esc(s) {
  return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
  });
}


function kanSafeImageUrl(value){
  const v=String(value||'').trim();
  if(!v)return '';
  if(/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(v))return v;
  if(/^blob:https?:\/\//i.test(v))return v;
  try{const u=new URL(v,location.href);return (u.protocol==='https:'||u.protocol==='http:')?u.href:'';}catch(_){return '';}
}
function kanSafeColor(value,fallback){
  const v=String(value||'').trim();
  return /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(v)?v:(fallback||'#a61f35');
}

function kanResolveImportedCampaignIds(existingCamps,importedCamps){
  const used=Object.create(null),idMap=Object.create(null);
  (existingCamps||[]).forEach(k=>{if(k&&k.id)used[String(k.id)]=true;});
  const campaigns=(importedCamps||[]).map(k=>{
    const oldId=String(k&&k.id||'');
    if(!oldId||used[oldId]){
      let nextId='';
      do{nextId=uid();}while(used[nextId]);
      k.id=nextId;
    }
    used[String(k.id)]=true;
    if(oldId&&!Object.prototype.hasOwnProperty.call(idMap,oldId))idMap[oldId]=String(k.id);
    return k;
  });
  return {campaigns,idMap};
}

function kanCleanImportedData(value,depth,key){
  depth=depth||0;key=key||'';
  if(depth>14)throw new Error('Estrutura de backup muito profunda.');
  if(value===null||typeof value==='boolean'||typeof value==='number')return value;
  if(typeof value==='string'){
    if(value.length>5000000)throw new Error('Campo do backup grande demais.');
    const k=key.toLowerCase().replace(/[_-]/g,'');
    if(['remoteid','ownerid','invitecode','invitetoken','codeexpiresat'].includes(k))return undefined;
    if(['foto','capa','imagem','mapa','avatarurl'].includes(k)&&value)return /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)?value:'';
    if(k==='id'||k.endsWith('id'))return value.replace(/[^a-z0-9_-]/gi,'_').slice(0,80)||uid();
    return value;
  }
  if(Array.isArray(value)){
    if(value.length>1000)throw new Error('Lista muito grande no backup.');
    return value.map(v=>kanCleanImportedData(v,depth+1,key));
  }
  if(typeof value==='object'){
    const out={},keys=Object.keys(value);
    if(keys.length>250)throw new Error('Objeto muito grande no backup.');
    keys.forEach(k=>{
      if(['__proto__','prototype','constructor'].includes(k.toLowerCase()))return;
      const cleaned=kanCleanImportedData(value[k],depth+1,k);
      if(cleaned!==undefined)out[k]=cleaned;
    });
    return out;
  }
  return undefined;
}
const d20 = () => Math.floor(Math.random() * 20) + 1;
const sign = n => (Number(n) >= 0 ? '+' + Number(n) : String(Number(n)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pct = (a, b) => (Number(b) > 0 ? clamp(Math.round(Number(a) / Number(b) * 100), 0, 100) : 0);

/* ---------- CONSTANTES DE MESA ---------- */
const CLASSES = ['Mundano', 'Combatente', 'Especialista', 'Ocultista'];
const ELEMENTOS = ['Nenhum', 'Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'];
const ELEMENTOS_PERSONAGEM = ['Nenhum', 'Sangue', 'Morte', 'Conhecimento', 'Energia'];
const STATUS = ['Em andamento', 'Em planejamento', 'Concluída', 'Em pausa'];
const ORIGENS = ['Acadêmico', 'Agente de Saúde', 'Amnésico', 'Artista', 'Atleta', 'Chef', 'Cientista Forense',
  'Criminoso', 'Cultista Arrependido', 'Desgarrado', 'Dublê', 'Engenheiro', 'Escritor', 'Executivo',
  'Gaudério Abutre', 'Ginasta', 'Investigador', 'Jornalista', 'Lutador', 'Magnata', 'Mercenário', 'Militar',
  'Operário', 'Policial', 'Professor', 'Religioso', 'Revoltado', 'Servidor Público', 'Teórico da Conspiração',
  'T.I.', 'Trabalhador Rural', 'Trambiqueiro', 'Universitário', 'Vítima', 'Outra'];
// Perícias que a origem concede automaticamente. Amnésico permite escolha manual.
const ORIGEM_PERICIAS = {
  'Acadêmico':['Ciências','Investigação'], 'Agente de Saúde':['Intuição','Medicina'],
  'Artista':['Artes','Enganação'], 'Atleta':['Acrobacia','Atletismo'],
  'Chef':['Fortitude','Profissão'], 'Cientista Forense':['Ciências','Investigação'],
  'Criminoso':['Crime','Furtividade'], 'Cultista Arrependido':['Ocultismo','Religião'],
  'Desgarrado':['Fortitude','Sobrevivência'], 'Dublê':['Acrobacia','Atletismo'],
  'Engenheiro':['Profissão','Tecnologia'], 'Escritor':['Artes','Atualidades'],
  'Executivo':['Diplomacia','Profissão'], 'Investigador':['Investigação','Percepção'],
  'Jornalista':['Atualidades','Investigação'], 'Lutador':['Luta','Reflexos'],
  'Magnata':['Diplomacia','Pilotagem'], 'Mercenário':['Iniciativa','Intimidação'],
  'Militar':['Pontaria','Tática'], 'Operário':['Fortitude','Profissão'],
  'Policial':['Percepção','Pontaria'], 'Professor':['Ciências','Intuição'],
  'Religioso':['Religião','Vontade'], 'Servidor Público':['Intuição','Vontade'],
  'Teórico da Conspiração':['Investigação','Ocultismo'], 'T.I.':['Investigação','Tecnologia'],
  'Trabalhador Rural':['Adestramento','Sobrevivência'], 'Trambiqueiro':['Crime','Enganação'],
  'Universitário':['Atualidades','Investigação'], 'Vítima':['Reflexos','Vontade'],
  'Gaudério Abutre':['Luta','Pilotagem'], 'Revoltado':['Furtividade','Vontade']
};
function origemTreina(c, key) { return (ORIGEM_PERICIAS[c && c.origem] || []).includes(key); }
const ATTRS = [['for', 'Força', 'FOR'], ['agi', 'Agilidade', 'AGI'], ['int', 'Intelecto', 'INT'], ['pre', 'Presença', 'PRE'], ['vig', 'Vigor', 'VIG']];
const ATTR_LBL = { 'for': 'Força', 'agi': 'Agilidade', 'int': 'Intelecto', 'pre': 'Presença', 'vig': 'Vigor' };
const ATTR_ABBR = { 'for': 'FOR', 'agi': 'AGI', 'int': 'INT', 'pre': 'PRE', 'vig': 'VIG' };
const PERICIAS = [
  ['Acrobacia', 'agi'], ['Adestramento', 'pre'], ['Artes', 'pre'], ['Atletismo', 'for'],
  ['Atualidades', 'int'], ['Ciências', 'int'], ['Crime', 'agi'], ['Diplomacia', 'pre'],
  ['Enganação', 'pre'], ['Fortitude', 'vig'], ['Furtividade', 'agi'], ['Iniciativa', 'agi'],
  ['Intimidação', 'pre'], ['Intuição', 'pre'], ['Investigação', 'int'], ['Luta', 'for'],
  ['Medicina', 'int'], ['Ocultismo', 'int'], ['Percepção', 'pre'], ['Pilotagem', 'agi'],
  ['Pontaria', 'agi'], ['Profissão', 'int'], ['Reflexos', 'agi'], ['Religião', 'pre'],
  ['Sobrevivência', 'int'], ['Tática', 'int'], ['Tecnologia', 'int'], ['Vantagem', 'pre'], ['Vontade', 'pre']
];
const NOMES_F = ['Helena', 'Marina', 'Beatriz', 'Clarice', 'Lívia', 'Renata', 'Sofia', 'Tereza', 'Vera', 'Yara',
  'Aline', 'Débora', 'Eduarda', 'Fernanda', 'Gabriela', 'Isabel', 'Joana', 'Karina', 'Lúcia', 'Marta',
  'Natália', 'Olívia', 'Paula', 'Rita', 'Sandra', 'Vitória'];
const NOMES_M = ['Álvaro', 'Bruno', 'Caio', 'Daniel', 'Eduardo', 'Fábio', 'Gustavo', 'Heitor', 'Igor', 'Joaquim',
  'Leandro', 'Marcelo', 'Nelson', 'Otávio', 'Paulo', 'Rafael', 'Sérgio', 'Tiago', 'Ubirajara', 'Vicente',
  'Wagner', 'Xavier', 'Zeca', 'André', 'Breno', 'César'];
const SOBRENOMES = ['Almeida', 'Andrade', 'Barbosa', 'Barros', 'Cardoso', 'Carvalho', 'Costa', 'Dias', 'Duarte',
  'Ferreira', 'Fonseca', 'Freitas', 'Gomes', 'Lima', 'Lopes', 'Machado', 'Marques', 'Melo', 'Mendes',
  'Monteiro', 'Nascimento', 'Neves', 'Oliveira', 'Pereira', 'Pinto', 'Ramos', 'Reis', 'Ribeiro', 'Rocha',
  'Rodrigues', 'Santos', 'Silva', 'Siqueira', 'Souza', 'Teixeira', 'Vasconcelos', 'Vieira'];

/* ---------- ESTADO ---------- */
let DB = { chars: [], camps: [], meta: { v: 1, tools: { dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 } } };
let CUR = { char: null, camp: null, tab: 'ident' };
let CTAB = 'info';
let CHQ = '';
let CHCLASS = '';
let CHCAMP = '';
let saveTimer = null;
const TIMER = { sec: 0, run: false, iv: null };
const LS_OK = (function () { try { localStorage.setItem('__k_test', '1'); localStorage.removeItem('__k_test'); return true; } catch (e) { return false; } })();

/* ---------- MODELOS ---------- */
function newChar(name) {
  return {
    id: uid(), name: name || 'Novo agente', player: '', classe: 'Mundano', origem: 'Outra', trilha: '',
    elemento: 'Nenhum', nex: 5, patente: '', idade: '', aparencia: '', historia: '', notas: '', foto: '',
    campId: null, condicoes: '',
    attrs: { 'for': 1, 'agi': 1, 'int': 1, 'pre': 1, 'vig': 1 },
    res: { pv: 10, pvMax: 10, pe: 2, peMax: 2, san: 10, sanMax: 10, det: 5, detMax: 5, defesa: 10, desloc: 9 },
    pericias: {}, inv: [], rit: [], hab: [], ataques: [], equipamento: {protecao:'', bonusDefesa:0, bloqueio:0, esquiva:0, resistencias:'', proficiencias:'', cargaMax:10},
    created: Date.now(), updated: Date.now()
  };
}
function newCamp(name) {
  return {
    id: uid(), name: name || 'Nova campanha', mestre: '', sistema: 'Ordem Paranormal (adaptado)',
    status: 'Em planejamento', sinopse: '', capa: '', editChars: true,
    regras: { formulas: { pv: '', pe: '', san: '', det: '', defesa: '' }, obs: '' },
    sessoes: [], npcs: [], objetivos: [], bestiario: [], homebrew: [], cenas: [], handouts: [], historicoDados: [], mesa2d: { mapa: '', tokens: [], desenhos: [], grid: true, zoom: 1 }, notas: '',
    created: Date.now(), updated: Date.now()
  };
}

/* ---------- NORMALIZAÇÃO (tolerante a dados antigos) ---------- */
function normChar(raw) {
  const d = newChar();
  const c = Object.assign(d, raw || {});
  c.id = c.id || uid();
  c.name = c.name || 'Sem nome';
  if (CLASSES.indexOf(c.classe) < 0) c.classe = 'Mundano';
  if (ELEMENTOS.indexOf(c.elemento) < 0) c.elemento = 'Nenhum';
  { const rawNex=Number(c.nex)||0; c.nex=rawNex>=99?99:clamp(Math.round(rawNex/5)*5,0,95); }
  c.attrs = Object.assign({ 'for': 1, 'agi': 1, 'int': 1, 'pre': 1, 'vig': 1 }, raw && raw.attrs || {});
  ATTRS.forEach(a => { c.attrs[a[0]] = clamp(Number(c.attrs[a[0]]) || 0, 0, 99); });
  c.res = Object.assign(d.res, raw && raw.res || {});
  ['pv', 'pe', 'san', 'det'].forEach(k => {
    c.res[k] = Math.max(0, Number(c.res[k]) || 0);
    c.res[k + 'Max'] = Math.max(0, Number(c.res[k + 'Max']) || 0);
  });
  c.res.defesa = Math.max(0, Number(c.res.defesa) || 10);
  c.res.desloc = Math.max(0, Number(c.res.desloc) || 9);
  c.pericias = {};
  PERICIAS.forEach(p => {
    const old = (raw && raw.pericias && raw.pericias[p[0]]) || {};
    c.pericias[p[0]] = { treino: !!old.treino, nivel: old.nivel || (old.treino ? 'treinado' : 'nao'), bonus: Number(old.bonus) || 0 };
  });
  c.inv = (raw && raw.inv || []).map(i => ({ id: i.id || uid(), nome: i.nome || '', qtd: Number(i.qtd) || 1, cat: i.cat || '', peso:Number(i.peso)||0, equipado:!!i.equipado, desc: i.desc || '' }));
  c.rit = (raw && raw.rit || []).map(i => ({
    id: i.id || uid(), nome: i.nome || '', tipo: i.tipo === 'habilidade' ? 'habilidade' : 'ritual',
    elemento: i.elemento || 'Nenhum', pe: Number(i.pe) || 0, desc: i.desc || ''
  }));
  c.hab = (raw && raw.hab || []).map(i => ({ id: i.id || uid(), nome: i.nome || '', desc: i.desc || '' }));
  c.ataques = (raw && raw.ataques || []).map(i => ({ id:i.id||uid(), nome:i.nome||'', pericia:i.pericia||'Luta', bonus:Number(i.bonus)||0, dado:i.dado||'1d6', critico:i.critico||'20', alcance:i.alcance||'', desc:i.desc||'' }));
  c.equipamento = Object.assign({protecao:'',bonusDefesa:0,bloqueio:0,esquiva:0,resistencias:'',proficiencias:'',cargaMax:10}, raw && raw.equipamento || {});
  ['bonusDefesa','bloqueio','esquiva','cargaMax'].forEach(k=>c.equipamento[k]=Number(c.equipamento[k])||0);
  c.updated = Number(c.updated) || Date.now();
  c.created = Number(c.created) || c.updated;
  if (!c.res.pvMax || Number(c._calcVersion || 0) < 3) { recalc(c); c._calcVersion = 3; }
  return c;
}
function normCamp(raw) {
  const d = newCamp();
  const c = Object.assign(d, raw || {});
  c.id = c.id || uid();
  c.name = c.name || 'Sem nome';
  if (STATUS.indexOf(c.status) < 0) c.status = 'Em planejamento';
  c.regras = Object.assign({ formulas: {} }, raw && raw.regras || {});
  c.regras.formulas = Object.assign({ pv: '', pe: '', san: '', det: '', defesa: '' }, c.regras.formulas || {});
  c.sessoes = (raw && raw.sessoes || []).map(s => ({
    id: s.id || uid(), num: Number(s.num) || 1, data: s.data || '', titulo: s.titulo || '', resumo: s.resumo || ''
  }));
  c.npcs = (raw && raw.npcs || []).map(n => ({ id: n.id || uid(), nome: n.nome || '', papel: n.papel || '', desc: n.desc || '' }));
  c.historicoDados = Array.isArray(raw && raw.historicoDados) ? raw.historicoDados.slice(-200) : [];
  c.objetivos = (raw && raw.objetivos || []).map(o => ({
    id: o.id || uid(), txt: o.txt || o.objetivo || '', desc: o.desc || o.detalhes || '', feito: !!o.feito
  }));
  c.bestiario = (raw && raw.bestiario || []).map(b => ({
    id: b.id || uid(), nome: b.nome || '', vd: b.vd || '', pv: b.pv || '', def: b.def || '',
    desloc:b.desloc||'', resistencias:b.resistencias||'', sentidos:b.sentidos||'', acoes:b.acoes||'', desc: b.desc || '', foto: b.foto || ''
  }));
  c.homebrew = (raw && raw.homebrew || []).map(h => ({id:h.id||uid(),tipo:h.tipo||'Habilidade',nome:h.nome||'',custo:h.custo||'',requisito:h.requisito||'',descricao:h.descricao||''}));
  c.cenas = (raw && raw.cenas || []).map(x => ({ id: x.id || uid(), nome: x.nome || 'Nova cena', imagem: x.imagem || '', descricao: x.descricao || '', notas: x.notas || '', mesa2d: x.mesa2d && typeof x.mesa2d==='object' ? x.mesa2d : null }));
  c.handouts = (raw && raw.handouts || []).map(x => ({ id: x.id || uid(), titulo: x.titulo || 'Documento', tipo: x.tipo || 'Pista', conteudo: x.conteudo || '', privado: !!x.privado }));
  c.mesa2d = Object.assign({ mapa: '', tokens: [], desenhos: [], grid: true, zoom: 1 }, raw && raw.mesa2d || {});
  c.mesa2d.tokens = Array.isArray(c.mesa2d.tokens) ? c.mesa2d.tokens : [];
  c.mesa2d.desenhos = Array.isArray(c.mesa2d.desenhos) ? c.mesa2d.desenhos : [];
  c.mesa2d.zoom = Math.max(.35, Math.min(2.5, Number(c.mesa2d.zoom) || 1));
  c.editChars = c.editChars !== false;
  c.updated = Number(c.updated) || Date.now();
  c.created = Number(c.created) || c.updated;
  return c;
}

/* ---------- PERSISTÊNCIA ---------- */
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
  if (!raw) return;
  try {
    const d = JSON.parse(raw);
    DB.chars = (Array.isArray(d.chars) ? d.chars : []).map(normChar);
    DB.camps = (Array.isArray(d.camps) ? d.camps : []).map(normCamp);
    DB.meta = Object.assign({ v: 1 }, d.meta || {});
    DB.meta.tools = Object.assign({ dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 }, DB.meta.tools || {});
    DB.meta.tools.dice = (DB.meta.tools.dice || []).slice(0, 10);
    DB.meta.tools.init = DB.meta.tools.init || [];
    DB.meta.tools.initByCamp = DB.meta.tools.initByCamp || {};
  } catch (e) {
    console.warn('K.A.N: dados antigos não puderam ser lidos.', e);
    toast('Os dados salvos estavam ilegíveis. Começando vazio.', true);
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(DB));
    return true;
  } catch (e) {
    toast('Não foi possível salvar: armazenamento cheio ou bloqueado.', true);
    return false;
  }
}
function markDirty() {
  const el = $('#saveState');
  if (!el) return;
  el.textContent = 'salvando…';
  el.className = 'savestate dirty';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(function () {
    const ok = save();
    const s = $('#saveState');
    if (!s) return;
    s.textContent = ok ? 'salvo' : 'erro ao salvar';
    s.className = 'savestate ' + (ok ? 'saved' : 'dirty');
  }, 550);
}
function touchChar(c) { if (!c) return; c.updated = Date.now(); markDirty(); }
function touchCamp(c) { if (!c) return; c.updated = Date.now(); markDirty(); }

/* ---------- LOOKUPS ---------- */
function getChar(id) { return DB.chars.filter(c => c.id === id)[0] || null; }
function getCamp(id) { return DB.camps.filter(c => c.id === id)[0] || null; }
function fmtDate(ts) {
  const d = new Date(Number(ts) || Date.now());
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}
function fmtBytes(n) { return n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'; }
function storeSize() {
  try {
    const raw = localStorage.getItem(KEY) || '';
    if (window.TextEncoder) return new TextEncoder().encode(raw).length;
    return raw.length;
  } catch (e) { return 0; }
}
function setPath(obj, path, value) {
  const parts = path.split('.');
  let o = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof o[parts[i]] !== 'object' || o[parts[i]] === null) o[parts[i]] = {};
    o = o[parts[i]];
  }
  o[parts[parts.length - 1]] = value;
}

/* ---------- MOTOR DE CÁLCULO ----------
   Padrões por classe de Ordem Paranormal; fórmulas da campanha podem substituir PV, PE, SAN, Determinação e Defesa.
   Fórmulas aceitam a.vig / a.pre e também VIG / PRE / AGI / FOR / INT / NEX / NIVEL.
*/
function calcChar(c) {
  const camp = c.campId ? getCamp(c.campId) : null;
  const f = (camp && camp.regras && camp.regras.formulas) || {};
  const prog = camp ? (camp.progressao || 'nex') : 'nex';
  const A = c.attrs || {};
  const nex = Number(c.nex) || 5;
  // NEX 5% é a base; cada faixa posterior de 5% conta como um avanço.
  // O NEX 99% é o 20º nível da tabela: são 19 avanços após o NEX 5%.
  const advances = nex >= 99 ? 19 : Math.max(0, Math.floor(nex / 5) - 1);
  const steps = prog === 'nex' ? advances : Math.max(0, Math.floor(nex) - 1);
  const classData = {
    'Combatente': { pv: 20, pvStep: 4, pe: 2, peStep: 2, san: 12, sanStep: 3, det: 6, detStep: 3 },
    'Especialista': { pv: 16, pvStep: 3, pe: 3, peStep: 3, san: 16, sanStep: 4, det: 8, detStep: 4 },
    'Ocultista': { pv: 12, pvStep: 2, pe: 4, peStep: 4, san: 20, sanStep: 5, det: 10, detStep: 5 }
  };
  const cls = classData[c.classe];
  const def = function (expr, fallback) {
    if (!expr || !String(expr).trim()) return fallback;
    try {
      const value = Function('a','n','s','VIG','PRE','AGI','FOR','INT','NEX','NIVEL', 'return (' + expr + ')')(
        A, nex, steps, Number(A.vig)||0, Number(A.pre)||0, Number(A.agi)||0,
        Number(A.for)||0, Number(A.int)||0, nex, steps + 1
      );
      const num = Number(value);
      return Number.isFinite(num) ? Math.max(0, Math.round(num)) : fallback;
    } catch (e) { return fallback; }
  };
  const defaultPv = cls && prog === 'nex'
    ? cls.pv + (Number(A.vig)||0) + steps * (cls.pvStep + (Number(A.vig)||0))
    : 10 + (Number(A.vig)||0) * 2 + steps * 2;
  const defaultPe = cls && prog === 'nex'
    ? cls.pe + (Number(A.pre)||0) + steps * (cls.peStep + (Number(A.pre)||0))
    : 2 + (Number(A.pre)||0) * 2 + steps * 2;
  const defaultSan = cls && prog === 'nex'
    ? cls.san + steps * cls.sanStep
    : 10 + (Number(A.pre)||0) * 2 + steps;
  // Determinação é a regra opcional de Sobrevivendo ao Horror: combina PE e SAN
  // em um recurso único, com progressão própria por classe e Presença.
  const defaultDet = cls && prog === 'nex'
    ? cls.det + (Number(A.pre)||0) + steps * (cls.detStep + (Number(A.pre)||0))
    : defaultPe;
  return {
    pvMax: def(f.pv, defaultPv),
    peMax: def(f.pe, defaultPe),
    sanMax: def(f.san, defaultSan),
    detMax: def(f.det, defaultDet),
    defesa: def(f.defesa, 10 + (Number(A.agi)||0))
  };
}
function recalc(c) {
  const r = calcChar(c);
  const old = c.res || {};
  c.res = c.res || {};
  ['pvMax', 'peMax', 'sanMax', 'detMax', 'defesa'].forEach(function (k) {
    const prev = Number(old[k]) || 0;
    c.res[k] = r[k];
    if (k === 'defesa') return;
    const curKey = k.replace('Max', '');
    const cur = old[curKey];
    if (prev === 0 || cur === undefined || cur === prev) c.res[curKey] = r[k];
    else c.res[curKey] = Math.min(Number(cur) || 0, r[k]);
  });
  if (!c.res.desloc) c.res.desloc = 9;
  return c;
}
function classeTreina(c, key) {
  return c && c.classe === 'Ocultista' && ['Vantagem','Ocultismo'].includes(key);
}
function treinoNivel(c, key) {
  const p = (c.pericias || {})[key] || {};
  if (classeTreina(c,key) || origemTreina(c,key)) return 'treinado';
  return p.nivel || (p.treino ? 'treinado' : 'nao');
}
function treinoBonus(c, key) {
  return ({nao:0, treinado:5, veterano:10, expert:15})[treinoNivel(c,key)] || 0;
}
function skillTotal(c, key, attr) {
  const p = (c.pericias || {})[key] || {};
  return treinoBonus(c,key) + (Number(p.bonus) || 0);
}

/* ---------- MODAL / TOAST ---------- */
function openModal(html, wide) {
  const box = $('#modalBox');
  box.className = 'modal' + (wide ? ' wide' : '');
  box.innerHTML = html;
  $('#modalBg').classList.add('on');
  const f = box.querySelector('input,select,textarea,button');
  if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 60);
}
function closeModal() {
  $('#modalBg').classList.remove('on');
  $('#modalBox').innerHTML = '';
}
let toastTimer = null;
function toast(msg, err) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.className = err ? 'on err' : 'on';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.className = ''; }, 2600);
}

/* ---------- ROUTER ---------- */
function go(view) {
  const nav = $('#nav');
  if (nav) nav.classList.remove('open');
  $$('.view').forEach(function (v) { v.classList.remove('on'); });
  const el = $('#v-' + view);
  if (el) el.classList.add('on');
  $$('#nav button').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-v') === view);
  });
  if (view === 'home') renderHome();
  else if (view === 'chars') renderChars();
  else if (view === 'homebrew') homebrewPublicLoad();
  else if (view === 'threats') renderThreatCatalog();
  else if (view === 'sheet') renderSheet();
  else if (view === 'camps') renderCamps();
  else if (view === 'camp') renderCamp();
  else if (view === 'tools') renderTools();
  else if (view === 'data') renderData();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openKanPreview(){const m=document.getElementById('kanPreviewModal');if(m){m.classList.add('on');document.body.style.overflow='hidden';}}
function closeKanPreview(){const m=document.getElementById('kanPreviewModal');if(m){m.classList.remove('on');document.body.style.overflow='';}}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeKanPreview();});

/* ---------- HOME ---------- */
function renderHome() {
  const n=DB.chars.length,m=DB.camps.length;
  const recent=DB.chars.slice().sort(function(a,b){return b.updated-a.updated;}).slice(0,3);
  $('#v-home').innerHTML=`
    <style>
      #v-home .kan-home-wrap{max-width:1120px;margin:0 auto;padding:0 22px 44px}
      #v-home .kan-home-hero{padding:64px 28px 56px;margin:0 -22px 34px;background:linear-gradient(110deg,rgba(8,8,8,.88),rgba(8,8,8,.68)),url('https://i.pinimg.com/1200x/9b/6c/31/9b6c313ff0566cfab9ddc80b2daea835.jpg') center/cover;border-bottom:1px solid var(--line)}
      #v-home .kan-home-hero h1{font-family:'Segoe UI',system-ui,-apple-system,sans-serif;font-size:clamp(34px,6vw,58px);font-weight:800;letter-spacing:.04em;margin:8px 0}
      #v-home .kan-home-hero p{max-width:620px;color:var(--txt2);font-size:15px;line-height:1.75}
      #v-home .kan-home-hero .actions{margin-top:22px}
      #v-home .kan-home-section{display:grid;grid-template-columns:1fr;gap:0;align-items:center;padding:36px 0;border-bottom:1px solid var(--line)}
      #v-home .kan-home-section.reverse .kan-home-copy{order:2}#v-home .kan-home-section.reverse .kan-home-preview{order:1}
      #v-home .kan-home-copy h2{font-size:clamp(22px,3vw,29px);margin:8px 0 12px}
      #v-home .kan-home-copy p{font-size:14px;line-height:1.8;color:var(--txt2);max-width:570px}
      #v-home .kan-home-copy .btn{margin:17px 8px 0 0}
      #v-home .kan-home-preview{min-height:220px;border:1px solid var(--line2);border-radius:10px;background:linear-gradient(145deg,#171116,#0b090c);padding:22px;display:flex;flex-direction:column;justify-content:center;gap:12px}
      #v-home .kan-home-ficha-preview{position:relative;z-index:2;isolation:isolate;min-height:0;padding:0;overflow:visible;align-items:center;justify-content:center;background:none!important;border:0!important;box-shadow:none!important;outline:0!important}
      #v-home .kan-home-ficha-preview::before,#v-home .kan-home-ficha-preview::after{content:none!important;display:none!important}
      #v-home .kan-home-ficha-image{position:relative;z-index:3;display:block;width:100%;height:auto;max-height:none;object-fit:contain;background:transparent!important;border:0!important;border-radius:0;box-shadow:none!important;outline:0!important;opacity:1;filter:none;mix-blend-mode:normal}
      #v-home .kan-home-ficha-image::before,#v-home .kan-home-ficha-image::after{content:none!important;display:none!important}
      #v-home .kan-home-photo{width:100%;height:100%;min-height:260px;max-height:360px;display:block;object-fit:cover;border:1px solid var(--line2);border-radius:10px;background:#09070b;box-shadow:0 12px 34px rgba(0,0,0,.28)}
      #v-home .kan-preview-topline{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--txt3);border-bottom:1px solid var(--line);padding-bottom:12px}
      #v-home .kan-preview-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:1px solid var(--line);border-radius:6px;background:rgba(0,0,0,.18);font-size:12px}
      #v-home .kan-preview-row b{font-size:13px;color:var(--txt)}#v-home .kan-preview-tag{color:#e17b86;font-size:10px;text-transform:uppercase;letter-spacing:.1em}
      #v-home .kan-preview-bars{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      #v-home .kan-preview-bars div{border:1px solid var(--line);padding:12px 8px;text-align:center;border-radius:6px;color:var(--txt3);font-size:10px}
      #v-home .kan-preview-bars b{display:block;font-size:20px;color:var(--txt);margin-bottom:3px}
      #v-home .kan-home-stats{display:flex;gap:28px;flex-wrap:wrap;margin:26px 0;color:var(--txt3);font-size:12px}
      #v-home .kan-home-stats b{color:var(--txt);font-size:18px;margin-right:5px}
      #v-home .kan-home-recent{margin-top:34px}#v-home .kan-home-recent h2{font-size:20px;margin-bottom:14px}
      @media(max-width:700px){#v-home .kan-home-wrap{padding:0 14px 32px}#v-home .kan-home-hero{margin:0 -14px 18px;padding:42px 18px}#v-home .kan-home-section{grid-template-columns:1fr;gap:18px;padding:27px 0}#v-home .kan-home-section.reverse .kan-home-copy,#v-home .kan-home-section.reverse .kan-home-preview{order:initial}#v-home .kan-home-preview{min-height:180px}}
    </style>
    <section class="kan-home-hero"><div class="eyebrow">ORDEM PARANORMAL RPG</div><h1>K.A.N</h1>
      <p>Um espaço para montar fichas, reunir seus agentes e organizar suas campanhas. Tudo o que você precisa para preparar sua próxima sessão em um só lugar.</p>
    </section>
    <div class="kan-home-wrap">
      <section class="kan-home-section"><div class="kan-home-copy"><div class="eyebrow">FICHAS DE PERSONAGEM</div><h2>Fichas digitais</h2>
        <p>Crie seu agente e encontre as informações importantes da ficha sem ficar procurando entre páginas. Consulte atributos, perícias, habilidades e equipamentos e faça suas rolagens diretamente pelo K.A.N.</p>
        <button class="btn primary" data-kan-action="char-create">Criar ficha</button></div>
        
      </section>
      <section class="kan-home-section reverse"><div class="kan-home-copy"><div class="eyebrow">AGENTES E CAMPANHAS</div><h2>Seus agentes reunidos</h2>
        <p>Mantenha suas fichas organizadas e vinculadas às campanhas. Convide seus amigos, acompanhe os personagens do grupo e deixe as informações da missão reunidas em um só lugar.</p>
        <button class="btn" data-kan-action="nav-chars">Ver agentes</button><button class="btn" data-kan-action="nav-camps">Minhas campanhas</button></div>
        
      </section>
      <section class="kan-home-section"><div class="kan-home-copy"><div class="eyebrow">RECURSOS DE SESSÃO</div><h2>Ferramentas para o mestre</h2>
        <p>Prepare e conduza suas sessões com recursos para organizar a campanha, consultar ameaças, acompanhar os participantes e usar a mesa virtual durante o jogo.</p>
        <button class="btn" data-kan-action="nav-tools">Abrir ferramentas</button><button class="btn" data-kan-action="nav-threats">Consultar ameaças</button></div>
        
      </section>
      <section class="kan-home-section reverse"><div class="kan-home-copy"><div class="eyebrow">CRIAÇÕES DA COMUNIDADE</div><h2>Homebrew público</h2>
        <p>Conheça criaturas criadas por outros jogadores, consulte suas fichas e escolha quais delas podem fazer parte das suas campanhas. Compartilhe suas próprias criações com a comunidade.</p>
        <button class="btn" data-kan-action="nav-homebrew">Explorar homebrew</button></div>
        
      </section>
      <div class="kan-home-stats"><span><b>${n}</b> agentes</span><span><b>${m}</b> campanhas</span></div>
      <section class="kan-home-recent"><h2>Agentes recentes</h2>
        ${recent.length?`<div class="card-list">${recent.map(function(c){return `<div class="card" data-kan-action="char-open" data-kan-id="${esc(c.id)}"><h3>${esc(c.name)}</h3><div class="meta"><span class="tag red">${esc(c.classe)}</span><span>NEX ${clamp(Number(c.nex)||0,0,99)}%</span></div>${c.campId&&getCamp(c.campId)?`<div class="meta"><span>${esc(getCamp(c.campId).name)}</span></div>`:''}</div>`;}).join('')}</div>`:`<div class="empty"><b>Nenhum agente criado.</b><div>Crie uma ficha para começar.</div><button class="btn primary" data-kan-action="char-create">Criar ficha</button></div>`}
      </section><p class="hint" style="text-align:center;margin:30px 0 0">K.A.N é um projeto independente, feito por fã.</p>
    </div>`;
}

let KAN_HOMEBREW_PUBLIC_CACHE=[],KAN_HOMEBREW_PUBLIC_FILE=null,KAN_HOMEBREW_PUBLIC_PREVIEW_URL=null;
function homebrewPublicImage(x){try{return x&&x.image_path?kmsCloud.storage.from('homebrew-images').getPublicUrl(x.image_path).data.publicUrl:''}catch(_){return ''}}
async function homebrewPublicLoad(){const h=$('#homebrewPublicGrid');if(h)h.innerHTML='<div class="empty">Carregando…</div>';try{const r=await kmsCloud.from('homebrew_public').select('*').order('created_at',{ascending:false}).limit(60);if(r.error)throw r.error;KAN_HOMEBREW_PUBLIC_CACHE=r.data||[];homebrewPublicRender()}catch(e){console.error(e);if(h)h.innerHTML='<div class="empty">Não foi possível carregar o Homebrew Público.</div>'}}
function homebrewPublicRender(){const h=$('#homebrewPublicGrid');if(!h)return;const q=String($('#homebrewPublicSearch')?.value||'').toLowerCase();const a=KAN_HOMEBREW_PUBLIC_CACHE.filter(x=>(x.name+' '+x.author_name).toLowerCase().includes(q));if(!a.length){h.innerHTML='<div class="empty"><b>Biblioteca vazia.</b>Publique o primeiro monstro da comunidade!</div>';return}h.innerHTML=a.map(x=>{const d=x.monster_data||{},im=homebrewPublicImage(x);return '<article class="kan-public-card" data-kan-action="homebrew-public-open" data-kan-id="'+esc(x.id)+'" data-id="'+esc(x.id)+'">'+(im?'<img src="'+esc(kanSafeImageUrl(im))+'" alt="Imagem de '+esc(x.name)+'">':'<div class="kan-public-placeholder">◈</div>')+'<div class="kan-public-card-body"><h3>'+esc(x.name)+'</h3><p>'+esc(x.description||'Criatura da comunidade')+'</p><div class="kan-public-meta"><span>VD '+esc(d.vd||'—')+' · PV '+esc(d.pv||'—')+'</span><span>por '+esc(x.author_name)+'</span></div></div></article>'}).join('')}
function homebrewPublicCreate(){if(!KMS_CURRENT_USER){toast('Entre na sua conta para publicar.',true);return}KAN_HOMEBREW_PUBLIC_FILE=null;openModal('<h2>Publicar monstro</h2><p class="hint">Sua criação ficará visível para todos os usuários do K.A.N</p><div class="kan-public-form-grid"><div class="field full"><label>Nome do monstro *</label><input id="hpName" maxlength="80"></div><div class="field"><label>VD</label><input id="hpVD" maxlength="80"></div><div class="field"><label>PV</label><input id="hpPV" maxlength="80"></div><div class="field"><label>Defesa</label><input id="hpDef" maxlength="80"></div><div class="field"><label>Deslocamento</label><input id="hpMove" maxlength="80"></div><div class="field"><label>Sentidos</label><input id="hpSenses" maxlength="80"></div><div class="field"><label>Resistências</label><input id="hpRes" maxlength="160"></div><div class="field full"><label>Descrição</label><textarea id="hpDesc" maxlength="1200"></textarea></div><div class="field full"><label>Ações e características</label><textarea id="hpActions" rows="5" maxlength="5000"></textarea></div><div class="field full"><label>Imagem (opcional)</label><div class="kan-public-upload"><label class="btn sm file-btn">Escolher foto<input type="file" accept="image/jpeg,image/png,image/webp" data-kan-change="homebrew-public-file"></label><p class="hint">JPG, PNG ou WEBP · até 5 MB.</p><img id="hpImagePreview" hidden alt="Prévia"></div></div></div><div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" id="hpPublishBtn" data-kan-action="homebrew-public-submit">Publicar</button></div><div id="hpFormError" class="auth-error"></div>',true)}
function homebrewPublicFileChanged(i){const f=i.files?.[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5242880){toast('Use JPG, PNG ou WEBP de até 5 MB.',true);i.value='';return}KAN_HOMEBREW_PUBLIC_FILE=f;if(KAN_HOMEBREW_PUBLIC_PREVIEW_URL)URL.revokeObjectURL(KAN_HOMEBREW_PUBLIC_PREVIEW_URL);KAN_HOMEBREW_PUBLIC_PREVIEW_URL=URL.createObjectURL(f);const p=$('#hpImagePreview');p.src=KAN_HOMEBREW_PUBLIC_PREVIEW_URL;p.hidden=false}
async function homebrewPublicSubmit(){const u=KMS_CURRENT_USER,b=$('#hpPublishBtn'),e=$('#hpFormError');if(!u?.id){e.textContent='Entre na sua conta novamente.';return}const name=String($('#hpName').value||'').trim();if(name.length<2){e.textContent='Informe o nome do monstro.';return}b.disabled=true;b.textContent='Publicando…';e.textContent='';let path=null;try{if(KAN_HOMEBREW_PUBLIC_FILE){const f=KAN_HOMEBREW_PUBLIC_FILE,ext=f.type==='image/png'?'png':f.type==='image/webp'?'webp':'jpg';path=u.id+'/'+kmsUuid()+'.'+ext;const up=await kmsCloud.storage.from('homebrew-images').upload(path,f,{upsert:false,contentType:f.type});if(up.error)throw up.error}const meta=kmsProfileMeta(u),raw=String(meta.display_name||u.email?.split('@')[0]||'Investigador').replace(/[<>]/g,'').trim().slice(0,32),author_name=raw.length>=3?raw:'Investigador';const monster_data={vd:$('#hpVD').value,pv:$('#hpPV').value,def:$('#hpDef').value,desloc:$('#hpMove').value,sentidos:$('#hpSenses').value,resistencias:$('#hpRes').value,acoes:$('#hpActions').value,desc:$('#hpDesc').value};const r=await kmsCloud.from('homebrew_public').insert({author_id:u.id,author_name,name,description:$('#hpDesc').value,monster_data,image_path:path});if(r.error)throw r.error;if(KAN_HOMEBREW_PUBLIC_PREVIEW_URL)URL.revokeObjectURL(KAN_HOMEBREW_PUBLIC_PREVIEW_URL);KAN_HOMEBREW_PUBLIC_PREVIEW_URL=null;KAN_HOMEBREW_PUBLIC_FILE=null;closeModal();toast('Monstro publicado para todos!');await homebrewPublicLoad()}catch(err){if(path)await kmsCloud.storage.from('homebrew-images').remove([path]).catch(()=>{});console.error(err);e.textContent=err.message||'Falha ao publicar.'}finally{if($('#hpPublishBtn')){b.disabled=false;b.textContent='Publicar'}}}
function homebrewPublicOpen(id){const x=KAN_HOMEBREW_PUBLIC_CACHE.find(v=>v.id===id);if(!x)return;const d=x.monster_data||{},im=homebrewPublicImage(x),own=KMS_CURRENT_USER&&x.author_id===KMS_CURRENT_USER.id,field=(n,v)=>v?'<div><small>'+n+'</small><b>'+esc(v)+'</b></div>':'';openModal('<h2>'+esc(x.name)+'</h2>'+(im?'<img class="kan-public-detail-image" src="'+esc(kanSafeImageUrl(im))+'" alt="Imagem">':'')+'<p class="hint">Criado por '+esc(x.author_name)+' · '+new Date(x.created_at).toLocaleDateString('pt-BR')+'</p><p class="kan-public-text">'+esc(x.description||'')+'</p><div class="kan-public-detail-grid">'+field('VD',d.vd)+field('PV',d.pv)+field('Defesa',d.def)+field('Deslocamento',d.desloc)+field('Sentidos',d.sentidos)+field('Resistências',d.resistencias)+'</div><h3>Ações e características</h3><p class="kan-public-text">'+esc(d.acoes||'Não informado.')+'</p><div class="mfoot"><button class="btn" data-kan-action="homebrew-public-add-modal" data-kan-id="'+esc(x.id)+'">＋ Adicionar à campanha</button>'+(own?'<button class="btn danger" data-kan-action="homebrew-public-delete" data-kan-id="'+esc(x.id)+'">Excluir minha criação</button>':'')+'</div>',true)}
function homebrewPublicAddModal(id){const x=KAN_HOMEBREW_PUBLIC_CACHE.find(v=>v.id===id);if(!x)return;if(!DB.camps.length){closeModal();go('camps');toast('Crie uma campanha primeiro.',true);return}const opts=DB.camps.map(k=>'<option value="'+esc(k.id)+'">'+esc(k.name)+'</option>').join('');openModal('<h2>Adicionar à campanha</h2><div class="field"><label>Campanha</label><select id="hpCampaignSelect">'+opts+'</select></div><div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="homebrew-public-add-campaign" data-kan-id="'+esc(x.id)+'">Adicionar</button></div>')}
function homebrewPublicAddToCampaign(id){const x=KAN_HOMEBREW_PUBLIC_CACHE.find(v=>v.id===id),k=getCamp($('#hpCampaignSelect')?.value);if(!x||!k)return;const d=x.monster_data||{};k.bestiario=Array.isArray(k.bestiario)?k.bestiario:[];k.bestiario.push({id:uid(),nome:x.name,vd:d.vd||'',pv:d.pv||'',def:d.def||'',desloc:d.desloc||'',sentidos:d.sentidos||'',resistencias:d.resistencias||'',acoes:d.acoes||'',desc:x.description||'',foto:homebrewPublicImage(x),homebrewPublicId:x.id});touchCamp(k);closeModal();toast('Monstro adicionado ao bestiário!');if(CUR.camp===k.id&&CTAB==='bestiario')renderCampBody()}
async function homebrewPublicDelete(id){const x=KAN_HOMEBREW_PUBLIC_CACHE.find(v=>v.id===id);if(!x||x.author_id!==KMS_CURRENT_USER?.id)return;if(!confirm('Excluir sua criação do Homebrew Público?'))return;try{const r=await kmsCloud.from('homebrew_public').delete().eq('id',id);if(r.error)throw r.error;/* Mantém a imagem no Storage: cópias já adicionadas a campanhas continuam exibindo a foto. */closeModal();toast('Criação excluída.');await homebrewPublicLoad()}catch(e){toast(e.message||'Não foi possível excluir.',true)}}

/* ---------- AGENTES: LISTA ---------- */
function renderChars() {
  $('#v-chars').innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Registro</div><h1>Agentes</h1><div class="sub">${DB.chars.length} ficha${DB.chars.length === 1 ? '' : 's'} neste navegador</div></div>
    <div class="actions"><button class="btn primary" data-kan-action="char-create">＋ Novo agente</button></div>
  </div>
  <div class="panel" style="margin-bottom:16px">
    <div class="grid g3" style="align-items:end">
      <div class="field">
        <label for="chQ">Buscar agente</label>
        <input id="chQ" placeholder="Nome, jogador ou trilha…" value="${esc(CHQ)}" data-kan-input="char-search">
      </div>
      <div class="field">
        <label for="chClass">Filtrar por classe</label>
        <select id="chClass" data-kan-change="char-class-filter">
          <option value="">Todas as classes</option>
          ${CLASSES.map(v => `<option value="${esc(v)}"${CHCLASS === v ? ' selected' : ''}>${esc(v)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="chCamp">Filtrar por campanha</label>
        <select id="chCamp" data-kan-change="char-campaign-filter">
          <option value="">Todas as campanhas</option>
          <option value="__none"${CHCAMP === '__none' ? ' selected' : ''}>Sem campanha</option>
          ${DB.camps.map(k => `<option value="${esc(k.id)}"${CHCAMP === k.id ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="row" style="justify-content:space-between;align-items:center;margin-top:12px;gap:8px;flex-wrap:wrap">
      <span class="hint" id="charsResultCount">Mostrando agentes</span>
      <button class="btn sm ghost" type="button" data-kan-action="char-clear-filters">Limpar filtros</button>
    </div>
  </div>
  <div id="charsGrid"></div>`;
  renderCharsGrid();
}
function renderCharsGrid() {
  const box = $('#charsGrid');
  if (!box) return;
  const q = CHQ.toLowerCase().trim();
  const list = DB.chars.slice().sort(function (a, b) { return b.updated - a.updated; }).filter(function (c) {
    const matchesText = !q || (c.name || '').toLowerCase().includes(q) ||
      (c.player || '').toLowerCase().includes(q) || (c.classe || '').toLowerCase().includes(q) ||
      (c.trilha || '').toLowerCase().includes(q);
    const matchesClass = !CHCLASS || c.classe === CHCLASS;
    const matchesCamp = !CHCAMP || (CHCAMP === '__none' ? !c.campId : c.campId === CHCAMP);
    return matchesText && matchesClass && matchesCamp;
  });
  const count = $('#charsResultCount');
  if (count) count.textContent = `Mostrando ${list.length} de ${DB.chars.length} agente${DB.chars.length === 1 ? '' : 's'}`;
  if (!list.length) {
    box.innerHTML = `<div class="empty"><b>${q || CHCLASS || CHCAMP ? 'Nenhum agente encontrado' : 'Nenhum agente registrado'}</b>${q || CHCLASS || CHCAMP ? 'Tente alterar ou limpar os filtros.' : 'Crie sua primeira ficha para começar a investigar.'}<div><button class="btn primary" data-kan-action="${q || CHCLASS || CHCAMP ? 'char-clear-filters' : 'char-create'}">${q || CHCLASS || CHCAMP ? 'Limpar filtros' : '＋ Novo agente'}</button></div></div>`;
    return;
  }
  box.innerHTML = `<div class="card-list">${list.map(function (c) {
    const camp = c.campId ? getCamp(c.campId) : null;
    return `<div class="card" data-kan-action="char-open" data-kan-id="${esc(c.id)}">
      <div class="row" style="align-items:flex-start;gap:12px;flex-wrap:nowrap">
        ${c.foto ? `<img class="avatar" src="${esc(kanSafeImageUrl(c.foto))}" alt="">` : `<div class="avatar-ph">${esc((c.name || '?').slice(0, 1).toUpperCase())}</div>`}
        <div style="min-width:0;flex:1">
          <h3 style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.name)}</h3>
          <div class="meta" style="margin-top:4px"><span class="tag red">${esc(c.classe)}</span><span>NEX ${clamp(Number(c.nex)||0,0,99)}%</span></div>
        </div>
      </div>
      <div class="desc">${esc(c.aparencia || c.historia || 'Sem descrição.')}</div>
      <div class="meta">${camp ? `<span>◈ ${esc(camp.name)}</span>` : '<span>Sem campanha</span>'}<span>${fmtDate(c.updated)}</span></div>
      <div class="card-foot">
        <button class="btn sm" data-kan-action="char-open-stop" data-kan-id="${esc(c.id)}">Abrir</button>
        <button class="btn sm" data-kan-action="char-duplicate-stop" data-kan-id="${esc(c.id)}">Duplicar</button>
        <button class="btn sm danger" data-kan-action="char-delete-stop" data-kan-id="${esc(c.id)}">Excluir</button>
      </div>
    </div>`;
  }).join('')}</div>`;
}
function createChar() {
  openModal(`
    <h2>Novo agente</h2>
    <div class="msub">Um nome é suficiente para começar. O resto você preenche na ficha.</div>
    <div class="field"><label for="ncName">Nome do personagem</label><input id="ncName" placeholder="Ex.: Helena Vasques" autocomplete="off"></div>
    <div class="field" style="margin-top:12px"><label for="ncCamp">Campanha (opcional)</label>
      <select id="ncCamp"><option value="">— Nenhuma —</option>${DB.camps.map(function (k) { return `<option value="${esc(k.id)}">${esc(k.name)}</option>`; }).join('')}</select>
    </div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="char-confirm-create">Criar agente</button></div>`);
  const inp = $('#ncName');
  if (inp) {
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') doCreateChar(); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }
}
function doCreateChar() {
  const el = $('#ncName');
  const name = el ? el.value.trim() : '';
  if (!name) { toast('Dê um nome ao agente.', true); return; }
  const c = newChar(name);
  const sel = $('#ncCamp');
  c.campId = (sel && sel.value) || null;
  recalc(c);
  DB.chars.push(c);
  save();
  closeModal();
  toast('Agente criado.');
  openChar(c.id);
}
function dupChar(id) {
  const c = getChar(id);
  if (!c) return;
  const copy = normChar(JSON.parse(JSON.stringify(c)));
  copy.id = uid();
  copy.name = c.name + ' (cópia)';
  copy.created = copy.updated = Date.now();
  DB.chars.push(copy);
  save();
  toast('Agente duplicado.');
  renderChars();
}
function openChar(id) { CUR.char = id; CUR.tab = 'ident'; go('sheet'); }
function delChar(id) {
  const c = getChar(id);
  if (!c) return;
  openModal(`<h2>Excluir agente</h2>
    <div class="msub">"${esc(c.name)}" será removido permanentemente deste navegador. Não há como desfazer.</div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button>
    <button class="btn danger" data-kan-action="char-delete-confirm" data-kan-id="${esc(id)}">Excluir definitivamente</button></div>`);
}
function doDelChar(id) {
  DB.chars = DB.chars.filter(function (c) { return c.id !== id; });
  save();
  closeModal();
  toast('Agente excluído.');
  CUR.char = null;
  go('chars');
}

/* =========================================================
   FICHA DE AGENTE
   ========================================================= */
const SHEET_TABS = [
  ['ident', 'Identificação'], ['rec', 'Recursos'], ['attr', 'Atributos'], ['perc', 'Perícias'],
  ['inv', 'Equipamentos e inventário'], ['ataq', 'Ações'], ['rit', 'Rituais'], ['hab', 'Habilidades'], ['hist', 'História']
];
function renderSheet() {
  const c = getChar(CUR.char);
  const host = $('#v-sheet');
  if (!c) {
    host.innerHTML = `<div class="empty"><b>Agente não encontrado</b>Ele pode ter sido excluído.<div><button class="btn" data-kan-action="nav-chars">Voltar aos agentes</button></div></div>`;
    return;
  }
  if (SHEET_TABS.map(t => t[0]).indexOf(CUR.tab) < 0) CUR.tab = 'ident';
  const camp = c.campId ? getCamp(c.campId) : null;
  host.innerHTML = `
  <div class="sheet-head">
    ${c.foto ? `<img class="sheet-av" src="${esc(kanSafeImageUrl(c.foto))}" alt="Foto de ${esc(c.name)}">` : `<div class="sheet-av-ph">${esc((c.name || '?').slice(0, 1).toUpperCase())}</div>`}
    <div style="min-width:0;flex:1">
      <div class="eyebrow">Ficha de agente</div>
      <h1>${esc(c.name)}</h1>
      <div class="row" style="margin-top:7px;gap:6px">
        <span class="tag red">${esc(c.classe)}</span>
        <span class="tag" id="hdrNex">NEX ${clamp(Number(c.nex)||0,0,99)}%</span>
        ${c.elemento !== 'Nenhum' ? `<span class="tag warn">${esc(c.elemento)}</span>` : ''}
        ${camp ? `<span class="tag ok">◈ ${esc(camp.name)}</span>` : ''}
      </div>
    </div>
    <div class="actions">
      <button class="btn sm" data-kan-action="nav-chars">← Agentes</button>
      <button class="btn sm" data-kan-action="char-duplicate" data-kan-id="${esc(c.id)}">Duplicar</button>
      <button class="btn sm" data-kan-action="char-print" data-kan-id="${esc(c.id)}">Imprimir</button>
      <button class="btn sm danger" data-kan-action="char-delete" data-kan-id="${esc(c.id)}">Excluir</button>
    </div>
  </div>
  <div class="tabs" role="tablist">
    ${SHEET_TABS.map(function (t) {
      return `<button role="tab" aria-selected="${CUR.tab === t[0]}" class="${CUR.tab === t[0] ? 'on' : ''}" data-kan-action="sheet-tab" data-kan-tab="${esc(t[0])}">${t[1]}</button>`;
    }).join('')}
  </div>
  <div id="sheetBody"></div>`;
  renderSheetBody();
}
function sheetTab(k) { CUR.tab = k; renderSheet(); }
function renderSheetBody() {
  const c = getChar(CUR.char);
  const host = $('#sheetBody');
  if (!c || !host) return;
  host.innerHTML = paneFor(CUR.tab, c);
}
function refreshPane() { renderSheetBody(); }
function paneFor(k, c) {
  if (k === 'rec') return paneRec(c);
  if (k === 'attr') return paneAttr(c);
  if (k === 'perc') return panePerc(c);
  if (k === 'inv') return paneInv(c) + paneEquip(c);
  if (k === 'ataq') return paneAtaques(c);
  if (k === 'rit') return paneRit(c);
  if (k === 'hab') return paneHab(c);
  if (k === 'hist') return paneHist(c);
  return paneIdent(c);
}

/* ---------- GUIA DAS CLASSES ---------- */
const CLASS_GUIDES = {
  Combatente: { intro:'Classe voltada ao confronto direto, à proteção dos aliados e ao domínio de técnicas de batalha.', stats:['20 + Vigor','4 + Vigor','2 + Presença','2 + Presença','12','3'], skills:'Luta ou Pontaria; Fortitude ou Reflexos; e mais 1 + Intelecto perícias à escolha.', prof:'Armas simples, táticas e proteções leves.',
    progression:[['5%','Ataque especial (2 PE, +5)'],['10%','Habilidade de trilha'],['15%','Poder de combatente'],['20%','Aumento de atributo'],['25%','Ataque especial (3 PE, +10)'],['30%','Poder de combatente'],['35%','Grau de treinamento'],['40%','Habilidade de trilha'],['45%','Poder de combatente'],['50%','Aumento de atributo e versatilidade'],['55%','Ataque especial (4 PE, +15)'],['60%','Poder de combatente'],['65%','Habilidade de trilha'],['70%','Grau de treinamento'],['75%','Poder de combatente'],['80%','Aumento de atributo'],['85%','Ataque especial (5 PE, +20)'],['90%','Poder de combatente'],['95%','Aumento de atributo'],['99%','Habilidade de trilha']],
    abilities:[['Ataque Especial','Ao atacar, pode gastar PE para receber bônus de +5 no teste de ataque ou no dano. O custo aumenta para ampliar o bônus.'],['Habilidade de Trilha','Escolha uma trilha em NEX 10%; recebe novos poderes em 40%, 65% e 99%.'],['Poder de Combatente','Recebe poderes da classe a partir de NEX 15%, conforme a progressão.']],
    powers:'Armamento Pesado|Artista Marcial|Ataque de Oportunidade|Combater com Duas Armas|Combate Defensivo|Golpe Demolidor|Golpe Pesado|Incansável|Presteza Atlética|Proteção Pesada|Reflexos Defensivos|Saque Rápido|Segurar o Gatilho|Sentido Tático|Tanque de Guerra|Tiro Certeiro|Tiro de Cobertura|Transcender|Treinamento em Perícia',
    tracks:[['Aniquilador','Especialização no uso eficiente de armas.','A Favorita|Técnica Secreta|Técnica Sublime|Máquina de Matar'],['Comandante de Campo','Coordena os aliados e aproveita oportunidades durante confrontos.','Inspirar Confiança|Estrategista|Brecha na Guarda|Oficial Comandante'],['Guerreiro','Aprimora o corpo e as técnicas de combate físico.','Técnica Letal|Revidar|Força Opressora|Potência Máxima'],['Operações Especiais','Preparo, precisão e posicionamento tático.','Iniciativa Aprimorada|Ataque Extra|Surto de Adrenalina|Sempre Alerta'],['Tropa de Choque','Resistência e proteção dos companheiros.','Casca Grossa|Cai Dentro|Duro de Matar|Inquebrável']]
  },
  Especialista: { intro:'Classe que usa conhecimento, raciocínio, técnica e improviso para investigar mistérios e resolver problemas.', stats:['16 + Vigor','3 + Vigor','3 + Presença','3 + Presença','16','4'], skills:'Escolha 7 + Intelecto perícias para ser treinado.', prof:'Armas simples e proteções leves.',
    progression:[['5%','Eclético; Perito (2 PE, +1d6)'],['10%','Habilidade de trilha'],['15%','Poder de especialista'],['20%','Aumento de atributo'],['25%','Perito (3 PE, +1d8)'],['30%','Poder de especialista'],['35%','Grau de treinamento'],['40%','Engenhosidade (veterano); habilidade de trilha'],['45%','Poder de especialista'],['50%','Aumento de atributo e versatilidade'],['55%','Perito (4 PE, +1d10)'],['60%','Poder de especialista'],['65%','Habilidade de trilha'],['70%','Grau de treinamento'],['75%','Engenhosidade (expert); poder de especialista'],['80%','Aumento de atributo'],['85%','Perito (5 PE, +1d12)'],['90%','Poder de especialista'],['95%','Aumento de atributo'],['99%','Habilidade de trilha']],
    abilities:[['Eclético','Pode gastar 2 PE em um teste para receber os benefícios de treinamento naquela perícia.'],['Perito','Escolha duas perícias treinadas, exceto Luta e Pontaria. Pode gastar PE para adicionar um dado ao teste; o dado melhora com o NEX.'],['Habilidade de Trilha','Escolha uma trilha em NEX 10%; recebe novos poderes em 40%, 65% e 99%.'],['Poder de Especialista','Recebe poderes da classe a partir de NEX 15%, conforme a progressão.']],
    powers:'Artista Marcial|Balística Avançada|Conhecimento Aplicado|Engenhosidade|Hacker|Mãos Rápidas|Mochila de Utilidades|Movimento Tático|Na Trilha Certa|Nerd|Ninja Urbano|Pensamento Ágil|Perito em Explosivos|Primeira Impressão|Transcender|Treinamento em Perícia',
    tracks:[['Atirador de Elite','Precisão e neutralização de ameaças à distância.','Mira de Elite|Disparo Letal|Disparo Impactante|Atirar para Matar'],['Infiltrador','Infiltração, agilidade e superação discreta de obstáculos.','Ataque Furtivo|Gatuno|Assassinar|Sombra Fugaz'],['Médico de Campo','Atendimento médico em situações de emergência. Requer treinamento em Medicina e kit de medicina.','Paramédico|Equipe de Trauma|Resgate|Reanimação'],['Negociador','Comunicação e influência para resolver situações difíceis.','Eloquência|Discurso Motivador|Eu Conheço um Cara|Truque de Mestre'],['Técnico','Manutenção, reparos e improvisação de soluções técnicas.','Inventário Otimizado|Remendão|Improvisar|Preparado para Tudo']]
  },
  Ocultista: { intro:'Classe dedicada ao estudo do Outro Lado e ao uso de rituais para investigar e enfrentar o paranormal.', stats:['12 + Vigor','2 + Vigor','4 + Presença','4 + Presença','20','5'], skills:'Ocultismo e Vontade, mais 3 + Intelecto perícias à escolha.', prof:'Armas simples.',
    progression:[['5%','Escolhido pelo Outro Lado (1º círculo)'],['10%','Habilidade de trilha'],['15%','Poder de ocultista'],['20%','Aumento de atributo'],['25%','Escolhido pelo Outro Lado (2º círculo)'],['30%','Poder de ocultista'],['35%','Grau de treinamento'],['40%','Habilidade de trilha'],['45%','Poder de ocultista'],['50%','Aumento de atributo e versatilidade'],['55%','Escolhido pelo Outro Lado (3º círculo)'],['60%','Poder de ocultista'],['65%','Habilidade de trilha'],['70%','Grau de treinamento'],['75%','Poder de ocultista'],['80%','Aumento de atributo'],['85%','Escolhido pelo Outro Lado (4º círculo)'],['90%','Poder de ocultista'],['95%','Aumento de atributo'],['99%','Habilidade de trilha']],
    abilities:[['Escolhido pelo Outro Lado','Permite conjurar rituais. O círculo máximo aumenta nos NEX 25%, 55% e 85%; começa com três rituais de 1º círculo e aprende um ritual adicional ao avançar de NEX.'],['Habilidade de Trilha','Escolha uma trilha em NEX 10%; recebe novos poderes em 40%, 65% e 99%.'],['Poder de Ocultista','Recebe poderes da classe a partir de NEX 15%, conforme a progressão.']],
    powers:'Camuflar Ocultismo|Criar Selo|Envolto em Mistério|Especialista em Elemento|Ferramentas Paranormais|Fluxo de Poder|Guiado pelo Paranormal|Identificação Paranormal|Improvisar Componentes|Intuição Paranormal|Mestre em Elemento|Ritual Potente|Ritual Predileto|Tatuagem Ritualística|Transcender|Treinamento em Perícia',
    tracks:[['Conduíte','Aprimora alcance, velocidade e controle da conjuração.','Ampliar Ritual|Acelerar Ritual|Anular Ritual|Canalizar o Medo'],['Flagelador','Transforma dor e sofrimento em recursos para suas capacidades paranormais.','Poder do Flagelo|Abraçar a Dor|Absorver Agonia|Medo Tangível'],['Graduado','Estudo aprofundado e maior domínio de rituais.','Saber Ampliado|Grimório Ritualístico|Rituais Eficientes|Conhecendo o Medo'],['Intuitivo','Fortalece a mente e a vontade contra influências paranormais.','Mente Sã|Presença Poderosa|Inabalável|Presença do Medo'],['Lâmina Paranormal','Une conjuração e técnicas de combate com armas.','Lâmina Maldita|Gladiador Paranormal|Conjuração Marcial|Lâmina do Medo']]
  }
};
function classDescription(classe) { const g=CLASS_GUIDES[classe]; return g ? g.intro : 'Escolha uma classe para consultar suas informações.'; }
function classGuideHtml(classe) {
  const g=CLASS_GUIDES[classe]; if(!g) return '';
  const escText=v=>esc(String(v));
  const statNames=['PV inicial','PV por NEX','PE inicial','PE por NEX','Sanidade inicial','Sanidade por NEX'];
  return '<section class="panel class-guide" style="margin-top:14px"><h3>Características de '+escText(classe)+'</h3><p class="hint">'+escText(g.intro)+'</p><div class="grid g3">'+g.stats.map((v,i)=>'<div class="mini-stat"><span class="hint">'+statNames[i]+'</span><strong>'+escText(v)+'</strong></div>').join('')+'</div><h4>Perícias treinadas</h4><p>'+escText(g.skills)+'</p><h4>Proficiências</h4><p>'+escText(g.prof)+'</p><h3>Progressão por NEX</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>NEX</th><th>Habilidades</th></tr></thead><tbody>'+g.progression.map(v=>'<tr><td><strong>'+escText(v[0])+'</strong></td><td>'+escText(v[1])+'</td></tr>').join('')+'</tbody></table></div><h3>Habilidades de '+escText(classe)+'</h3>'+g.abilities.map(v=>'<p class="class-entry"><strong>'+escText(v[0])+'.</strong> '+escText(v[1])+'</p>').join('')+'<h3>Poderes de '+escText(classe)+'</h3><div class="class-tags">'+g.powers.split('|').map(v=>'<span>'+escText(v)+'</span>').join('')+'</div><h3>Trilhas de '+escText(classe)+'</h3>'+g.tracks.map(v=>'<article class="class-track"><h4>'+escText(v[0])+'</h4><p>'+escText(v[1])+'</p><ol>'+v[2].split('|').map((p,i)=>'<li><strong>NEX '+[10,40,65,99][i]+'% — '+escText(p)+'</strong></li>').join('')+'</ol></article>').join('')+'</section>';
}
function updateClassDescription(classe) { const el=$('#classDescription'); if(el) el.innerHTML=classGuideHtml(classe); }

/* ---------- IDENTIFICAÇÃO ---------- *//* ---------- IDENTIFICAÇÃO ---------- */
function paneIdent(c) {
  const camp = c.campId ? getCamp(c.campId) : null;
  return `
  <div class="panel">
    <h2>Identificação</h2>
    <div class="grid g2">
      <div class="field"><label for="fName">Nome do agente</label>
        <input id="fName" data-f="name" value="${esc(c.name)}" placeholder="Nome do personagem"></div>
      <div class="field"><label for="fPlayer">Jogador</label>
        <input id="fPlayer" data-f="player" value="${esc(c.player)}" placeholder="Quem interpreta"></div>
      <div class="field"><label for="fClasse">Classe</label>
        <select id="fClasse" data-f="classe" data-kan-change="character-class-description">${CLASSES.map(v => `<option value="${v}"${c.classe === v ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <div id="classDescription">${classGuideHtml(c.classe)}</div></div>
      <div class="field"><label for="fOrigem">Origem</label>
        <select id="fOrigem" data-f="origem">${ORIGENS.map(v => `<option value="${v}"${c.origem === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label for="fTrilha">Trilha</label>
        <input id="fTrilha" data-f="trilha" value="${esc(c.trilha)}" placeholder="Ex.: Investigador de campo"></div>
      <div class="field"><label for="fElem">Elemento paranormal</label>
        <select id="fElem" data-f="elemento">${ELEMENTOS_PERSONAGEM.map(v => `<option value="${v}"${c.elemento === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field"><label for="fPatente">Patente</label>
        <input id="fPatente" data-f="patente" value="${esc(c.patente)}" placeholder="Ex.: Agente de campo"></div>
      <div class="field"><label for="fIdade">Idade</label>
        <input id="fIdade" data-f="idade" value="${esc(c.idade)}" placeholder="Ex.: 27 anos"></div>
      <div class="field"><label for="fCamp">Campanha vinculada</label>
        <select id="fCamp" data-f="campId">
          <option value="">— Nenhuma —</option>
          ${DB.camps.map(function (k) { return `<option value="${esc(k.id)}"${c.campId === k.id ? ' selected' : ''}>${esc(k.name)}</option>`; }).join('')}
        </select></div>
      <div class="field"><label>Foto</label>
        <div class="row" style="flex-wrap:nowrap">
          ${c.foto ? `<img class="avatar" src="${esc(kanSafeImageUrl(c.foto))}" alt="">` : `<div class="avatar-ph">${esc((c.name || '?').slice(0, 1).toUpperCase())}</div>`}
          <label class="btn sm file-btn" style="margin-left:8px">Escolher foto
            <input type="file" accept="image/*" data-kan-change="photo-char" data-kan-id="${esc(c.id)}" aria-label="Escolher foto do agente">
          </label>
          ${c.foto ? `<button class="btn sm ghost" data-kan-action="char-photo-remove" data-kan-id="${esc(c.id)}">Remover</button>` : ''}
        </div>
      </div>
    </div>

    <h3>Nível de exposição</h3>
    <div class="nex-wrap">
      <div class="nex-top">
        <div class="nex-val" id="nexVal">${clamp(Number(c.nex)||0,0,99)}<small>%</small></div>
        <div class="row" style="gap:8px">
          <label class="hint" for="nexNum">Ajuste fino</label>
          <input class="nex-input" id="nexNum" type="number" min="0" max="99" step="1" data-f="nex" value="${clamp(Number(c.nex)||0,0,99)}" aria-label="NEX em porcentagem">
        </div>
        <div class="spacer"></div>
        <span class="hint">Recalcula os máximos da ficha.</span>
      </div>
      <input type="range" id="nexRange" min="0" max="99" step="1" value="${clamp(Number(c.nex)||0,0,99)}" data-f="nex"
        style="--pct:${(c.nex / 99 * 100).toFixed(1)}%" aria-label="NEX (0 a 99)">
      <div class="nex-marks">${[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99].map(n => `<span>${n}</span>`).join('')}</div>
    </div>

    <h3>Aparência</h3>
    <div class="field"><label for="fAp" class="hint" style="letter-spacing:.1em">Descrição física, marcas, roupas…</label>
      <textarea id="fAp" data-f="aparencia" rows="3" placeholder="Ex.: casaco longo, olheiras, cicatriz no queixo.">${esc(c.aparencia)}</textarea></div>

    ${camp ? `<p class="hint">Fórmulas e progressão desta ficha vêm da campanha <b>${esc(camp.name)}</b>. Máximos de PV/PE/SAN e Defesa são editáveis na aba Recursos.</p>` : `<p class="hint">Sem campanha vinculada: usamos as fórmulas padrão do app (editáveis na aba Recursos).</p>`}
  </div>`;
}

/* ---------- RECURSOS ---------- */
function paneRec(c) {
  const R = [
    ['pv', 'PV', 'Pontos de vida', 'pv'],
    ['pe', 'PE', 'Pontos de esforço', 'pe'],
    ['san', 'SAN', 'Sanidade', 'san'],
    ['det', 'PD', 'Pontos de Determinação (regra opcional)', 'det']
  ];
  return `
  <div class="panel">
    <h2>Recursos</h2>
    <div class="res-grid">
      ${R.map(function (r) {
        const k = r[0], cur = Number(c.res[k]) || 0, max = Number(c.res[k + 'Max']) || 0;
        return `<div class="res ${r[3]}" data-res="${k}">
          <div class="lbl"><span>${r[1]} <span title="${r[2]}" aria-hidden="true">ⓘ</span></span><span>${r[2]}</span></div>
          <div class="nums">
            <input type="number" inputmode="numeric" data-f="res.${k}" value="${cur}" aria-label="${r[2]} atual">
            <span class="max">/</span>
            <input type="number" inputmode="numeric" class="max-in" data-f="res.${k}Max" value="${max}" aria-label="${r[2]} máximo">
          </div>
          <div class="bar"><i style="width:${pct(cur, max)}%"></i></div>
          <div class="quick">
            <button type="button" data-kan-action="resource-adjust" data-kan-key="${esc(k)}" data-kan-delta="-5" aria-label="Diminuir 5 de ${r[1]}">-5</button>
            <button type="button" data-kan-action="resource-adjust" data-kan-key="${esc(k)}" data-kan-delta="-1" aria-label="Diminuir 1 de ${r[1]}">-1</button>
            <button type="button" data-kan-action="resource-adjust" data-kan-key="${esc(k)}" data-kan-delta="1" aria-label="Aumentar 1 de ${r[1]}">+1</button>
            <button type="button" data-kan-action="resource-adjust" data-kan-key="${esc(k)}" data-kan-delta="5" aria-label="Aumentar 5 de ${r[1]}">+5</button>
          </div>
        </div>`;
      }).join('')}
    </div>
    <div class="grid g3" style="margin-top:14px">
      <div class="field"><label for="fDef">Defesa</label><input id="fDef" type="number" data-f="res.defesa" value="${Number(c.res.defesa) || 0}"></div>
      <div class="field"><label for="fDesl">Deslocamento</label><input id="fDesl" type="number" data-f="res.desloc" value="${Number(c.res.desloc) || 0}"></div>
      <div class="field"><label for="fCond">Condições</label><input id="fCond" data-f="condicoes" value="${esc(c.condicoes)}" placeholder="Ex.: sangrando, atordoado"></div>
    </div>
    <div class="row" style="margin-top:14px">
      <button class="btn" data-kan-action="char-rest">↻ Descanso (restaura tudo)</button>
      <button class="btn ghost" data-kan-action="char-reset-rec">Recalcular pelos atributos</button>
    </div>
    <p class="hint warn">PE e SAN são recursos separados. PD (Pontos de Determinação) também fica separado e só é usado quando a mesa adota essa regra opcional. Fórmulas personalizadas da campanha podem substituir PV, PE, SAN, PD e Defesa.</p>
  </div>`;
}
function adjRes(k, d) {
  const c = getChar(CUR.char);
  if (!c) return;
  const max = Number(c.res[k + 'Max']) || 0;
  c.res[k] = clamp((Number(c.res[k]) || 0) + d, 0, max);
  touchChar(c);
  refreshPane();
}
function descanso() {
  const c = getChar(CUR.char);
  if (!c) return;
  ['pv', 'pe', 'san', 'det'].forEach(function (k) { c.res[k] = Number(c.res[k + 'Max']) || 0; });
  touchChar(c);
  refreshPane();
  toast('Descanso: recursos restaurados.');
}
function resetRec() {
  const c = getChar(CUR.char);
  if (!c) return;
  recalc(c);
  touchChar(c);
  refreshPane();
  toast('Máximos recalculados pela fórmula atual.');
}

/* ---------- ATRIBUTOS ---------- */
function paneAttr(c) {
  return `
  <div class="panel">
    <h2>Atributos</h2>
    <div class="grid g5" style="gap:10px">
      ${ATTRS.map(function (a) {
        const k = a[0];
        return `<div class="attr">
          <label for="at-${k}">${a[1]}</label>
          <input id="at-${k}" type="number" min="0" max="99" data-f="attrs.${k}" value="${Number(c.attrs[k]) || 0}">
          <div class="mod">${a[2]}</div>
        </div>`;
      }).join('')}
    </div>
    <p class="hint">Alterar um atributo recalcula PV, PE, SAN, Determinação e Defesa pela fórmula em uso. Se você ajustou um máximo à mão, ele pode ser substituído pelo recálculo.</p>
  </div>
  <div class="panel">
    <h2>Resumo mecânico</h2>
    <div class="grid g3">
      <div><div class="hint">PV máximo</div><b id="attrPvMax">${c.res.pvMax}</b></div>
      <div><div class="hint">PE máximo</div><b id="attrPeMax">${c.res.peMax}</b></div>
      <div><div class="hint">SAN máxima</div><b id="attrSanMax">${c.res.sanMax}</b></div>
      <div><div class="hint">Determinação máxima</div><b id="attrDetMax">${c.res.detMax}</b></div>
      <div><div class="hint">Defesa</div><b id="attrDefesa">${c.res.defesa}</b></div>
      <div><div class="hint">NEX</div><b id="attrNex">${clamp(Number(c.nex)||0,0,99)}%</b></div>
    </div>
  </div>`;
}

/* ---------- PERÍCIAS ---------- */
function panePerc(c) {
  return `
  <div class="panel">
    <h2>Perícias</h2>
    <div class="tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Perícia</th><th>Atributo</th><th class="num">Treinamento</th><th class="num">Extra</th><th class="num">Total</th><th></th></tr></thead>
        <tbody>
        ${PERICIAS.map(function (p) {
          const key = p[0], attr = p[1], pr = c.pericias[key] || { treino: false, nivel: 'nao', bonus: 0 }, nivel = treinoNivel(c,key), travado = origemTreina(c,key) || classeTreina(c,key);
          return `<tr data-key="${esc(key)}">
            <td>${esc(key)}</td>
            <td class="hint">${ATTR_ABBR[attr]}</td>
            <td class="num"><select data-training="${esc(key)}" ${travado ? 'disabled title="Treinamento concedido automaticamente"' : ''} aria-label="Nível de treinamento em ${esc(key)}"><option value="nao" ${nivel==='nao'?'selected':''}>Não treinado</option><option value="treinado" ${nivel==='treinado'?'selected':''}>Treinado (+5)</option><option value="veterano" ${nivel==='veterano'?'selected':''}>Veterano (+10)</option><option value="expert" ${nivel==='expert'?'selected':''}>Expert (+15)</option></select></td>
            <td class="num"><input type="number" data-pb="${esc(key)}" value="${Number(pr.bonus) || 0}" aria-label="Bônus extra em ${esc(key)}"></td>
            <td class="num tot">${skillTotal(c, key, attr)}</td>
            <td style="text-align:right"><button class="btn sm" data-kan-action="skill-roll" data-kan-skill="${esc(key)}" data-kan-attribute="${esc(attr)}">Rolar</button></td>
          </tr>`;
        }).join('')}
        </tbody>
      </table>
    </div>
    <p class="hint">Treinamento: Não treinado (+0), Treinado (+5), Veterano (+10) ou Expert (+15). Atributo define quantos d20 são rolados; fica com o maior, exceto com atributo 0, quando fica com o menor. Ocultistas recebem Vantagem e Ocultismo treinados automaticamente.</p>
    <div id="rollOut"></div>
  </div>`;
}
function rollSkill(key, attr) {
  const c = getChar(CUR.char);
  if (!c) return;
  const qtd = Math.max(0, Number((c.attrs || {})[attr]) || 0);
  const dados = Array.from({length: qtd > 0 ? qtd : 2}, () => d20());
  const escolhido = qtd > 0 ? Math.max(...dados) : Math.min(...dados);
  const bonus = treinoBonus(c,key) + (Number((c.pericias||{})[key]?.bonus)||0);
  const total = escolhido + bonus;
  const crit = escolhido === 20, fail = escolhido === 1;
  const out = $('#rollOut');
  if (out) {
    out.innerHTML = `<div class="roll-box${crit ? ' crit' : ''}${fail ? ' fail' : ''}">
      <div class="roll-num">${total}</div>
      <div><b>${esc(key)}</b><div class="hint">${dados.length}d20: [${dados.join(', ')}] · ${qtd>0?'maior':'menor (atributo 0)'} = ${escolhido} ${sign(bonus)} · ${crit ? 'Crítico!' : fail ? 'Desastre…' : 'rolagem normal'}</div></div>
    </div>`;
  }
  toast(esc(key) + ': ' + total + (crit ? ' — CRÍTICO' : fail ? ' — desastre' : ''), fail);
  recordAgentCampRoll(c, { expression: dados.length + 'd20' + sign(bonus), result: total, dice: dados, details: key + ' · escolhido ' + escolhido + ' ' + sign(bonus) });
}

/* ---------- INVENTÁRIO ---------- */
function paneInv(c) {
  return `
  <div class="panel">
    <h2>Inventário</h2>
    ${c.inv.length ? c.inv.map(function (i) {
      return `<div class="list-item">
        <div class="li-body">
          <div class="grid g3" style="gap:10px">
            <div class="field"><label>Item</label><input data-list="inv" data-lid="${esc(i.id)}" data-k="nome" value="${esc(i.nome)}" placeholder="Nome do item"></div>
            <div class="field"><label>Qtd.</label><input type="number" min="0" data-list="inv" data-lid="${esc(i.id)}" data-k="qtd" value="${Number(i.qtd) || 0}"></div>
            <div class="field"><label>Categoria / espaço</label><input data-list="inv" data-lid="${esc(i.id)}" data-k="cat" value="${esc(i.cat)}" placeholder="Ex.: ferramenta"></div>
          </div>
          <div class="grid g2" style="margin-top:8px"><div class="field"><label>Peso / espaços</label><input type="number" min="0" step="0.5" data-list="inv" data-lid="${esc(i.id)}" data-k="peso" value="${Number(i.peso)||0}"></div><label class="check-row"><input type="checkbox" data-list="inv" data-lid="${esc(i.id)}" data-k="equipado" ${i.equipado?'checked':''}> Equipado</label></div>
          <div class="field" style="margin-top:10px"><label>Descrição</label>
            <textarea data-list="inv" data-lid="${esc(i.id)}" data-k="desc" rows="2" placeholder="Detalhes, efeitos, onde está guardado…">${esc(i.desc)}</textarea></div>
        </div>
        <button class="btn sm danger" data-kan-action="item-delete" data-kan-list="inv" data-kan-id="${esc(i.id)}" aria-label="Remover ${esc(i.nome || 'item')}">×</button>
      </div>`;
    }).join('') : '<div class="empty" style="padding:26px"><b>Inventário vazio</b>Adicione armas, kits e achados da investigação.</div>'}
    <div class="row" style="margin-top:12px"><button class="btn" data-kan-action="item-add-inventory">＋ Adicionar item</button></div>
    <p class="hint">Carga registrada: <b id="loadSummary">${c.inv.reduce((n,i)=>n+(Number(i.peso)||0)*(Number(i.qtd)||1),0).toFixed(1)}</b> / ${Number(c.equipamento.cargaMax)||0} espaços.</p>
    <div class="divider"></div>
    <h2>Equipamentos, proteção e resistências</h2>`;
}

/* ---------- EQUIPAMENTO E DEFESAS ---------- */
function paneEquip(c) {
  const e=c.equipamento||{};
  const carga=c.inv.reduce((n,i)=>n+(Number(i.peso)||0)*(Number(i.qtd)||1),0);
  return ` 
    <div class="grid g2">
    <div class="grid g2">
      <div class="field"><label>Proteção / armadura (descrição)</label><input data-f="equipamento.protecao" value="${esc(e.protecao||'')}" placeholder="Nome ou descrição definida pela mesa"></div>
      <div class="field"><label>Bônus adicional de Defesa</label><input type="number" data-f="equipamento.bonusDefesa" value="${Number(e.bonusDefesa)||0}"></div>
      <div class="field"><label>Bloqueio</label><input type="number" data-f="equipamento.bloqueio" value="${Number(e.bloqueio)||0}"></div>
      <div class="field"><label>Esquiva</label><input type="number" data-f="equipamento.esquiva" value="${Number(e.esquiva)||0}"></div>
      <div class="field"><label>Limite de carga (espaços)</label><input type="number" min="0" step="0.5" data-f="equipamento.cargaMax" value="${Number(e.cargaMax)||0}"></div>
    </div>
    <div class="field" style="margin-top:10px"><label>Resistências, imunidades e vulnerabilidades</label><textarea rows="3" data-f="equipamento.resistencias" placeholder="Registre os efeitos usados na sua campanha">${esc(e.resistencias||'')}</textarea></div>
    <div class="field" style="margin-top:10px"><label>Proficiências e treinamentos especiais</label><textarea rows="3" data-f="equipamento.proficiencias" placeholder="Anotações da ficha">${esc(e.proficiencias||'')}</textarea></div>
    <div class="divider"></div><h3>Carga atual</h3>
    <div class="row" style="align-items:center;gap:12px"><b style="font-size:24px">${carga.toFixed(1)} / ${Number(e.cargaMax)||0}</b><span class="tag ${carga>(Number(e.cargaMax)||0)?'red':'ok'}">${carga>(Number(e.cargaMax)||0)?'Acima do limite':'Dentro do limite'}</span></div>
    <div class="progress" style="margin-top:10px"><i style="width:${pct(carga,Number(e.cargaMax)||0)}%"></i></div>
    <p class="hint">O cálculo considera peso/espaços × quantidade de cada item do inventário. Ajuste os valores conforme as regras da sua mesa.</p>
  </div>`;
}

/* ---------- AÇÕES E TESTES DE COMBATE ---------- */
function paneAtaques(c) {
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap"><div><h2>Ações e testes</h2><p class="hint">Cadastre ações fictícias da ficha e faça rolagens rápidas. Os valores são editáveis e não substituem as regras da mesa.</p></div><button class="btn primary" data-kan-action="item-add-attacks">＋ Nova ação</button></div>
    ${(c.ataques||[]).length ? c.ataques.map(a=>`<div class="list-item" style="align-items:flex-start"><div class="li-body">
      <div class="grid g3"><div class="field"><label>Nome da ação</label><input data-list="ataques" data-lid="${esc(a.id)}" data-k="nome" value="${esc(a.nome)}" placeholder="Ex.: ação especial"></div>
      <div class="field"><label>Perícia / teste</label><select data-list="ataques" data-lid="${esc(a.id)}" data-k="pericia">${PERICIAS.map(p=>`<option ${a.pericia===p[0]?'selected':''}>${esc(p[0])}</option>`).join('')}</select></div>
      <div class="field"><label>Bônus adicional</label><input type="number" data-list="ataques" data-lid="${esc(a.id)}" data-k="bonus" value="${Number(a.bonus)||0}"></div></div>
      <div class="grid g3" style="margin-top:8px"><div class="field"><label>Dados de efeito (opcional)</label><input data-list="ataques" data-lid="${esc(a.id)}" data-k="dado" value="${esc(a.dado||'1d6')}" placeholder="Ex.: 2d6+2"></div><div class="field"><label>Faixa especial / crítico</label><input data-list="ataques" data-lid="${esc(a.id)}" data-k="critico" value="${esc(a.critico||'20')}"></div><div class="field"><label>Alcance (texto livre)</label><input data-list="ataques" data-lid="${esc(a.id)}" data-k="alcance" value="${esc(a.alcance||'')}"></div></div>
      <div class="field" style="margin-top:8px"><label>Observações</label><textarea rows="2" data-list="ataques" data-lid="${esc(a.id)}" data-k="desc">${esc(a.desc||'')}</textarea></div>
      <div class="row" style="gap:7px;margin-top:8px;flex-wrap:wrap"><button class="btn sm primary" data-kan-action="action-roll" data-kan-id="${esc(a.id)}">Rolar teste</button><button class="btn sm" data-kan-action="action-effect-roll" data-kan-id="${esc(a.id)}">Rolar dados de efeito</button></div>
    </div><button class="btn sm danger" data-kan-action="item-delete" data-kan-list="ataques" data-kan-id="${esc(a.id)}">×</button></div>`).join('') : `<div class="empty"><b>Nenhuma ação cadastrada</b>Adicione ações e testes personalizados para este agente.</div>`}
    <div id="actionRollOut"></div>
  </div>`;
}
function rollAction(id) {
  const c=getChar(CUR.char),a=c&&(c.ataques||[]).find(x=>x.id===id); if(!a)return;
  const p=PERICIAS.find(x=>x[0]===a.pericia)||['', 'int']; const qtd=Math.max(0,Number((c.attrs||{})[p[1]])||0); const dados=Array.from({length:qtd>0?qtd:2},()=>d20()); const die=qtd>0?Math.max(...dados):Math.min(...dados); const bonus=skillTotal(c,a.pericia,p[1])+(Number(a.bonus)||0); const resultado=die+bonus;
  const out=$('#actionRollOut'); if(out)out.innerHTML=`<div class="roll-box ${die===20?'crit':die===1?'fail':''}"><div class="roll-num">${resultado}</div><div><b>${esc(a.nome||'Ação')}</b><div class="hint">${dados.length}d20 [${dados.join(', ')}] · ${qtd>0?'maior':'menor (atributo 0)'} = ${die} ${sign(bonus)} · ${die===20?'20 natural':die===1?'1 natural':'teste realizado'}</div></div></div>`;
  toast((a.nome||'Ação')+': '+resultado);
  recordAgentCampRoll(c,{expression:dados.length+'d20'+sign(bonus),result:resultado,dice:dados,details:(a.nome||'Ação')+' · teste'});
}
function rollActionEffect(id) {
  const c=getChar(CUR.char),a=c&&(c.ataques||[]).find(x=>x.id===id); if(!a)return;
  const m=String(a.dado||'').trim().match(/^(\d{1,2})d(\d{1,3})([+-]\d{1,4})?$/i);
  if(!m){toast('Use um formato simples como 2d6+2.',true);return;}
  const q=Math.min(30,Number(m[1])),faces=Number(m[2]),bonus=Number(m[3]||0);
  if(faces<2||faces>1000){toast('Quantidade de faces inválida.',true);return;}
  const rs=Array.from({length:q},()=>1+Math.floor(Math.random()*faces)); const total=rs.reduce((x,y)=>x+y,0)+bonus;
  const out=$('#actionRollOut'); if(out)out.innerHTML=`<div class="roll-box"><div class="roll-num">${total}</div><div><b>${esc(a.nome||'Efeito')}</b><div class="hint">${q}d${faces}${bonus?sign(bonus):''} · [${rs.join(', ')}]</div></div></div>`;
  recordAgentCampRoll(c,{expression:q+'d'+faces+(bonus?sign(bonus):''),result:total,dice:rs,details:(a.nome||'Efeito')+' · dados de efeito'});
}

/* ---------- RITUAIS ---------- */
function paneRit(c) {
  const rituais = (c.rit || []).filter(i => i.tipo !== 'habilidade');
  return `
  <div class="panel">
    <h2>Rituais</h2>
    ${rituais.length ? rituais.map(function (i) {
      return `<div class="list-item">
        <div class="li-body">
          <div class="grid g3" style="gap:10px">
            <div class="field" style="grid-column:span 1"><label>Nome</label><input data-list="rit" data-lid="${esc(i.id)}" data-k="nome" value="${esc(i.nome)}" placeholder="Nome do ritual"></div>
            <div class="field"><label>Elemento</label>
              <select data-list="rit" data-lid="${esc(i.id)}" data-k="elemento">
                ${ELEMENTOS.map(v => `<option value="${v}"${i.elemento === v ? ' selected' : ''}>${v}</option>`).join('')}
              </select></div>
            <div class="field"><label>Custo de PE</label><input type="number" min="0" data-list="rit" data-lid="${esc(i.id)}" data-k="pe" value="${Number(i.pe) || 0}"></div>
          </div>
          <div class="field" style="margin-top:10px"><label>Descrição</label>
            <textarea data-list="rit" data-lid="${esc(i.id)}" data-k="desc" rows="2" placeholder="Efeito, alcance, resistência…">${esc(i.desc)}</textarea></div>
        </div>
        <button class="btn sm danger" data-kan-action="item-delete" data-kan-list="rit" data-kan-id="${esc(i.id)}" aria-label="Remover ${esc(i.nome || 'ritual')}">×</button>
      </div>`;
    }).join('') : '<div class="empty" style="padding:26px"><b>Nenhum ritual cadastrado</b>Adicione os rituais conhecidos pelo agente.</div>'}
    <div class="row" style="margin-top:12px"><button class="btn" data-kan-action="item-add-rituals">＋ Adicionar ritual</button></div>
    <p class="hint">Registre elemento, custo de PE e descrição de cada ritual.</p>
  </div>`;
}

/* ---------- HABILIDADES ---------- */
function paneHab(c) {
  const antigas = (c.rit || []).filter(i => i.tipo === 'habilidade');
  return `
  <div class="panel">
    <h2>Habilidades</h2>
    ${antigas.map(function (i) {
      return `<div class="list-item">
        <div class="li-body">
          <div class="field"><label>Nome</label><input data-list="rit" data-lid="${esc(i.id)}" data-k="nome" value="${esc(i.nome)}" placeholder="Nome da habilidade"></div>
          <div class="field" style="margin-top:10px"><label>Descrição</label><textarea data-list="rit" data-lid="${esc(i.id)}" data-k="desc" rows="2" placeholder="Efeito da habilidade…">${esc(i.desc)}</textarea></div>
          <div class="hint">Registro antigo</div>
        </div>
        <button class="btn sm danger" data-kan-action="item-delete" data-kan-list="rit" data-kan-id="${esc(i.id)}">×</button>
      </div>`;
    }).join('')}
    ${c.hab.length ? c.hab.map(function (i) {
      return `<div class="list-item">
        <div class="li-body">
          <div class="field"><label>Nome</label><input data-list="hab" data-lid="${esc(i.id)}" data-k="nome" value="${esc(i.nome)}" placeholder="Nome da habilidade"></div>
          <div class="field" style="margin-top:10px"><label>Descrição</label>
            <textarea data-list="hab" data-lid="${esc(i.id)}" data-k="desc" rows="2" placeholder="O que ela faz na mesa…">${esc(i.desc)}</textarea></div>
        </div>
        <button class="btn sm danger" data-kan-action="item-delete" data-kan-list="hab" data-kan-id="${esc(i.id)}" aria-label="Remover ${esc(i.nome || 'habilidade')}">×</button>
      </div>`;
    }).join('') : ''}
    ${!antigas.length && !c.hab.length ? '<div class="empty" style="padding:26px"><b>Nenhuma habilidade cadastrada</b>Adicione habilidades de classe, origem ou elemento.</div>' : ''}
    <div class="row" style="margin-top:12px"><button class="btn" data-kan-action="item-add-abilities">＋ Adicionar habilidade</button></div>
  </div>`;
}

/* ---------- HISTÓRIA ---------- */
function paneHist(c) {
  return `
  <div class="panel">
    <h2>História</h2>
    <div class="field"><label for="fHist">Passado, motivações, o que o trouxe à investigação</label>
      <textarea id="fHist" data-f="historia" rows="8" placeholder="Conte a história do agente…">${esc(c.historia)}</textarea></div>
    <h3>Anotações de mesa</h3>
    <div class="field"><label for="fNotas">Anotações livres</label>
      <textarea id="fNotas" data-f="notas" rows="6" placeholder="Pistas, contatos, promessas feitas…">${esc(c.notas)}</textarea></div>
    <div class="row" style="margin-top:14px">
      <button class="btn" data-kan-action="char-print" data-kan-id="${esc(c.id)}">Imprimir esta ficha</button>
      <button class="btn ghost" data-kan-action="nav-chars">Voltar aos agentes</button>
      <div class="spacer"></div>
      <span class="hint">Criado em ${fmtDate(c.created)} · editado em ${fmtDate(c.updated)}</span>
    </div>
    <p class="hint">Tudo é salvo automaticamente neste navegador a cada alteração.</p>
  </div>`;
}

/* ---------- LISTAS DA FICHA ---------- */
function addItem(list) {
  const c = getChar(CUR.char);
  if (!c) return;
  if (list === 'inv') c.inv.push({ id: uid(), nome: '', qtd: 1, cat: '', peso:0, equipado:false, desc: '' });
  else if (list === 'rit') c.rit.push({ id: uid(), nome: '', tipo: 'ritual', elemento: 'Nenhum', pe: 1, desc: '' });
  else if (list === 'hab') c.hab.push({ id: uid(), nome: '', desc: '' });
  else if (list === 'ataques') c.ataques.push({id:uid(),nome:'Nova ação',pericia:'Luta',bonus:0,dado:'1d6',critico:'20',alcance:'',desc:''});
  touchChar(c);
  refreshPane();
}
function delItem(list, id) {
  const c = getChar(CUR.char);
  if (!c) return;
  c[list] = (c[list] || []).filter(function (i) { return i.id !== id; });
  touchChar(c);
  refreshPane();
}

/* ---------- FOTO (canvas, máx. 300px) ---------- */
function pickPhoto(input,kind,id,lid){
  const file=input.files&&input.files[0];if(!file)return;
  kanProcessImage(file,300,.82,data=>{
    if(!data){toast('Arquivo recusado. Use JPG, PNG ou WEBP de até 10 MB.',true);input.value='';return;}
    if(kind==='char'){const c=getChar(id);if(c){c.foto=data;touchChar(c);renderSheet();toast('Foto atualizada.');}}
    else if(kind==='camp'){const k=getCamp(id);if(k){k.capa=data;touchCamp(k);renderCamp();toast('Capa atualizada.');}}
    else if(kind==='creature'){const k=getCamp(id),b=k&&(k.bestiario||[]).find(x=>x.id===lid);if(b){b.foto=data;touchCamp(k);renderCamp();toast('Imagem da criatura atualizada.');}}
    input.value='';
  },10*1024*1024);
}
function removePhoto(kind, id, lid) {
  if (kind === 'char') {
    const c = getChar(id);
    if (c) { c.foto = ''; touchChar(c); renderSheet(); }
  } else if (kind === 'camp') {
    const k = getCamp(id);
    if (k) { k.capa = ''; touchCamp(k); renderCamp(); }
  } else if (kind === 'creature') {
    const k = getCamp(id);
    if (k) {
      const b = (k.bestiario || []).filter(function (x) { return x.id === lid; })[0];
      if (b) { b.foto = ''; touchCamp(k); renderCamp(); }
    }
  }
}

/* ---------- ATUALIZAÇÃO AO VIVO DOS CÁLCULOS ---------- */
function updateAttrSummary(c) {
  if (!c) return;
  const vals = { attrPvMax: c.res.pvMax, attrPeMax: c.res.peMax,
    attrSanMax: c.res.sanMax, attrDetMax: c.res.detMax,
    attrDefesa: c.res.defesa, attrNex: c.nex + '%' };
  Object.keys(vals).forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.textContent = vals[id];
  });
}

/* ---------- HANDLERS DE EDIÇÃO DA FICHA ---------- */
function sheetInput(e) {
  const c = getChar(CUR.char);
  if (!c) return;
  const el = e.target;
  if (!el || !el.dataset) return;
  const f = el.dataset.f;
  if (f) {
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'number' || el.type === 'range') v = el.value === '' ? 0 : Number(el.value);
    else v = el.value;

    if (f === 'campId') { c.campId = v || null; touchChar(c); recalc(c); save(); renderSheet(); return; }
    if (f === 'classe') { c.classe = v; recalc(c); touchChar(c); renderSheet(); return; }
    if (f === 'origem') { c.origem = v; touchChar(c); renderSheet(); return; }
    if (f === 'nex') {
      { const rawNex=Number(v)||0; v=rawNex>=99?99:clamp(Math.round(rawNex/5)*5,0,95); }
      c.nex = v;
      const range = $('#nexRange'), num = $('#nexNum'), val = $('#nexVal'), tag = $('#hdrNex');
      if (range) { range.value = v; range.style.setProperty('--pct', (v / 99 * 100).toFixed(1) + '%'); }
      if (num && num !== el) num.value = v;
      if (val) val.innerHTML = v + '<small>%</small>';
      if (tag) tag.textContent = 'NEX ' + v + '%';
      recalc(c);
      updateAttrSummary(c);
      touchChar(c);
      return;
    }
    setPath(c, f, v);
    if (f.indexOf('attrs.') === 0) {
      c.attrs[f.split('.')[1]] = clamp(Number(v) || 0, 0, 99);
      if (String(el.value) !== String(c.attrs[f.split('.')[1]])) el.value = c.attrs[f.split('.')[1]];
      recalc(c);
      updateAttrSummary(c);
      touchChar(c);
      return;
    }
    if (f.indexOf('res.') === 0) {
      const path = f.split('.');
      const key = path[1];
      if (key === 'defesa' || key === 'desloc') {
        c.res[key] = Math.max(0, Math.round(Number(v) || 0));
      } else if (key.indexOf('Max') === -1) {
        c.res[key] = clamp(Math.round(Number(v) || 0), 0, Number(c.res[key + 'Max']) || 0);
          if (String(el.value) !== String(c.res[key])) el.value = c.res[key];
      } else {
        c.res[key] = Math.max(0, Math.round(Number(v) || 0));
        const curKey = key.replace('Max', '');
        if (Number(c.res[curKey]) > c.res[key]) c.res[curKey] = c.res[key];
      }
      const card = el.closest('.res');
      if (card) {
        const k = card.getAttribute('data-res');
        const bar = card.querySelector('.bar i');
        if (bar) bar.style.width = pct(c.res[k], c.res[k + 'Max']) + '%';
      }
      if (key === 'pe' || key === 'det' || key === 'peMax' || key === 'detMax') {
        const resource = key.indexOf('Max') >= 0 ? key.replace('Max', '') : key;
        const cardForResource = document.querySelector('.res[data-res="' + resource + '"]');
        if (cardForResource) { const bar = cardForResource.querySelector('.bar i'); if (bar) bar.style.width = pct(c.res[resource], c.res[resource + 'Max']) + '%'; }
      }
      touchChar(c);
      return;
    }
    if (f === 'name') {
      const h1 = $('#v-sheet .sheet-head h1');
      if (h1) h1.textContent = v || '';
    }
    touchChar(c);
    return;
  }
  const per = el.dataset.per, pb = el.dataset.pb, training = el.dataset.training;
  if (per || pb || training) {
    const key = per || pb || training;
    if (!c.pericias[key]) c.pericias[key] = { treino: false, bonus: 0 };
    if (per) { c.pericias[key].treino = !!el.checked; c.pericias[key].nivel = el.checked ? 'treinado' : 'nao'; }
    else if (training) { c.pericias[key].nivel = el.value; c.pericias[key].treino = el.value !== 'nao'; }
    else c.pericias[key].bonus = Number(el.value) || 0;
    const row = el.closest('tr');
    if (row) {
      const attr = (PERICIAS.filter(function (p) { return p[0] === key; })[0] || [null, 'int'])[1];
      const tot = row.querySelector('.tot');
      if (tot) tot.textContent = skillTotal(c, key, attr);
    }
    touchChar(c);
    return;
  }
  const list = el.dataset.list, lid = el.dataset.lid;
  if (list && lid) {
    const item = (c[list] || []).filter(function (i) { return i.id === lid; })[0];
    if (!item) return;
    const k = el.dataset.k;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'number') v = Number(el.value) || 0;
    else v = el.value;
    item[k] = v;
    if(list==='inv'){const sum=document.getElementById('loadSummary');if(sum)sum.textContent=c.inv.reduce((n,i)=>n+(Number(i.peso)||0)*(Number(i.qtd)||1),0).toFixed(1);}
    touchChar(c);
  }
}

/* =========================================================
   CAMPANHAS
   ========================================================= */
const CAMP_TABS = [
  ['info','Informações'],['escudo','Escudo do mestre'],['elenco','Agentes'],['participantes','Participantes'],['sessoes','Sessões'],['dados','Histórico de dados'],['npcs','NPCs'],
  ['bestiario','Bestiário'],['homebrew','Homebrew'],['mesa','Mesa virtual'],['regras','Regras'],['notas','Notas']
];

function renderCamps() {
  const host = $('#v-camps');
  const list = DB.camps.slice().sort(function (a, b) { return b.updated - a.updated; });
  host.innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Arquivo de campanhas</div><h1>Campanhas</h1>
      <div class="sub">${list.length} campanha${list.length === 1 ? '' : 's'} neste navegador</div></div>
    <div class="actions">
      <button class="btn primary" data-kan-action="camp-create">＋ Nova campanha</button>
      <label class="file-btn btn">Importar campanha<input type="file" accept=".json,application/json" data-kan-change="import-campaign"></label>
      <button class="btn ghost" data-kan-action="nav-data">Backup</button>
    </div>
  </div>
  ${list.length ? `<div class="card-list">${list.map(function (k) {
    const elenco = DB.chars.filter(function (c) { return c.campId === k.id; }).length;
    return `<div class="card" data-kan-action="camp-open" data-kan-id="${esc(k.id)}">
      ${k.capa ? `<img class="cover" src="${esc(kanSafeImageUrl(k.capa))}" alt="">` : `<div class="cover-ph">${esc((k.name || '?').slice(0, 1).toUpperCase())}</div>`}
      <h3>${esc(k.name)}</h3>
      <div class="meta" style="margin-top:4px">
        <span class="tag ${k.status === 'Em andamento' ? 'ok' : k.status === 'Concluída' ? 'red' : k.status === 'Em pausa' ? 'warn' : ''}">${esc(k.status)}</span>
        ${k.mestre ? `<span>Mestre: ${esc(k.mestre)}</span>` : ''}
      </div>
      <div class="desc">${esc(k.sinopse || 'Sem sinopse.')}</div>
      <div class="meta"><span>${elenco} agente${elenco === 1 ? '' : 's'}</span><span>${(k.sessoes || []).length} sessão(ões)</span><span>${(k.bestiario || []).length} criatura(s)</span></div>
      <div class="card-foot">
        <button class="btn sm" data-kan-action="camp-open-stop" data-kan-id="${esc(k.id)}">Abrir</button>
        <button class="btn sm" data-kan-action="camp-duplicate-stop" data-kan-id="${esc(k.id)}">Duplicar</button>
        <button class="btn sm danger" data-kan-action="camp-delete-stop" data-kan-id="${esc(k.id)}">Excluir</button>
      </div>
    </div>`;
  }).join('')}</div>` : `<div class="empty"><b>Nenhuma campanha ainda</b>Organize sessões, NPCs, objetivos e o bestiário da sua mesa.<div><button class="btn primary" data-kan-action="camp-create">＋ Nova campanha</button></div></div>`}`;
}

function createCamp() {
  openModal(`<h2>Nova campanha</h2>
    <div class="msub">Um nome basta para começar; o resto você preenche depois.</div>
    <div class="field"><label for="nkName">Nome da campanha</label><input id="nkName" placeholder="Ex.: A Ordem do Silêncio" autocomplete="off"></div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="camp-confirm-create">Criar campanha</button></div>`);
  const inp = $('#nkName');
  if (inp) {
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') doCreateCamp(); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }
}
function doCreateCamp() {
  const el = $('#nkName');
  const name = el ? el.value.trim() : '';
  if (!name) { toast('Dê um nome à campanha.', true); return; }
  const k = newCamp(name);
  DB.camps.push(k);
  save();
  closeModal();
  toast('Campanha criada.');
  openCamp(k.id);
}
function dupCamp(id) {
  const k = getCamp(id);
  if (!k) return;
  const copy = normCamp(JSON.parse(JSON.stringify(k)));
  copy.id = uid();
  copy.name = k.name + ' (cópia)';
  copy.created = copy.updated = Date.now();
  copy.sessoes.forEach(function (s) { s.id = uid(); });
  copy.npcs.forEach(function (n) { n.id = uid(); });
  copy.objetivos.forEach(function (o) { o.id = uid(); });
  copy.bestiario.forEach(function (b) { b.id = uid(); });
  DB.camps.push(copy);
  save();
  toast('Campanha duplicada.');
  renderCamps();
}
function openCamp(id) { CUR.camp = id; CTAB = 'info'; go('camp'); }
function delCamp(id) {
  const k = getCamp(id);
  if (!k) return;
  const n = DB.chars.filter(function (c) { return c.campId === id; }).length;
  openModal(`<h2>Excluir campanha</h2>
    <div class="msub">"${esc(k.name)}" e suas sessões, NPCs e bestiário serão removidos deste navegador.${n ? ' ' + n + ' ficha(s) de agente vinculada(s) continuam salvas, mas ficam sem campanha.' : ''} Não há como desfazer.</div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button>
    <button class="btn danger" data-kan-action="camp-delete-confirm" data-kan-id="${esc(id)}">Excluir definitivamente</button></div>`);
}
function doDelCamp(id) {
  DB.chars.forEach(function (c) { if (c.campId === id) c.campId = null; });
  DB.camps = DB.camps.filter(function (k) { return k.id !== id; });
  save();
  closeModal();
  toast('Campanha excluída.');
  CUR.camp = null;
  go('camps');
}

function renderCamp() {
  const k = getCamp(CUR.camp);
  const host = $('#v-camp');
  if (!k) {
    host.innerHTML = `<div class="empty"><b>Campanha não encontrada</b>Ela pode ter sido excluída.<div><button class="btn" data-kan-action="nav-camps">Voltar às campanhas</button></div></div>`;
    return;
  }
  if (CAMP_TABS.map(function (t) { return t[0]; }).indexOf(CTAB) < 0) CTAB = 'info';
  host.innerHTML = `
  <div class="sheet-head">
    ${k.capa ? `<img class="sheet-av" src="${esc(kanSafeImageUrl(k.capa))}" alt="">` : `<div class="sheet-av-ph">${esc((k.name || '?').slice(0, 1).toUpperCase())}</div>`}
    <div style="min-width:0;flex:1">
      <div class="eyebrow">Campanha</div>
      <h1>${esc(k.name)}</h1>
      <div class="row" style="margin-top:7px;gap:6px">
        <span class="tag red">${esc(k.status)}</span>
        ${k.mestre ? `<span class="tag">Mestre: ${esc(k.mestre)}</span>` : ''}
        <span class="tag">${DB.chars.filter(function (c) { return c.campId === k.id; }).length} agentes</span>
      </div>
    </div>
    <div class="actions">
      <button class="btn sm" data-kan-action="nav-camps">← Campanhas</button>
      <button class="btn sm" data-kan-action="camp-export" data-kan-id="${esc(k.id)}">Compartilhar</button>
      <button class="btn sm" data-kan-action="camp-print" data-kan-id="${esc(k.id)}">Imprimir</button>
      <button class="btn sm danger" data-kan-action="camp-delete" data-kan-id="${esc(k.id)}">Excluir</button>
    </div>
  </div>
  <div class="camp-tabs-nav">
    <button id="campTabsLeft" class="camp-tabs-arrow" type="button" aria-label="Voltar opções da campanha" data-kan-action="camp-tabs-left" style="display:none">‹</button>
    <div class="tabs" role="tablist">
      ${CAMP_TABS.map(function (t) {
        return `<button role="tab" aria-selected="${CTAB === t[0]}" class="${CTAB === t[0] ? 'on' : ''}" data-kan-action="camp-tab" data-kan-tab="${esc(t[0])}">${t[1]}</button>`;
      }).join('')}
    </div>
    <button id="campTabsRight" class="camp-tabs-arrow" type="button" aria-label="Avançar opções da campanha" data-kan-action="camp-tabs-right">›</button>
  </div>
  <div class="camp-tabs-slider"><input id="campTabsSlider" type="range" min="0" max="1000" value="0" step="1" aria-label="Deslizar abas da campanha" data-kan-input="campaign-tabs-slider"></div>
  <div id="campBody"></div>`;
  const tabStrip=$('#v-camp .tabs');
  if(tabStrip){
    tabStrip.addEventListener('scroll',function(){syncCampTabsSlider();syncCampTabsArrows();},{passive:true});
    requestAnimationFrame(function(){syncCampTabsSlider();syncCampTabsArrows();});
  }
  renderCampBody();
}
function syncCampTabsArrows(){
  const tabs=$('#v-camp .tabs'),left=$('#campTabsLeft'),right=$('#campTabsRight');if(!tabs||!left||!right)return;
  const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
  left.style.display=max>2&&tabs.scrollLeft>2?'flex':'none';
  right.style.display=max>2&&tabs.scrollLeft<max-2?'flex':'none';
}
function campTabsArrow(direction){
  const tabs=$('#v-camp .tabs');if(!tabs)return;
  tabs.scrollBy({left:direction*Math.max(180,tabs.clientWidth*.7),behavior:'smooth'});
}
function syncCampTabsSlider(){
  const tabs=$('#v-camp .tabs'),slider=$('#campTabsSlider');if(!tabs||!slider)return;
  const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
  slider.value=max?String(Math.round(tabs.scrollLeft/max*1000)):'0';
  slider.parentElement.style.display=max>2?'block':'none';
}
function campTabsSlide(value){
  const tabs=$('#v-camp .tabs');if(!tabs)return;
  const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
  tabs.scrollLeft=max*(Number(value)||0)/1000;
}
function campTab(t) { CTAB = t; renderCamp(); }

function renderCampBody() {
  const k = getCamp(CUR.camp);
  const box = $('#campBody');
  if (!k || !box) return;
  if (CTAB === 'info') box.innerHTML = campPaneInfo(k);
  else if (CTAB === 'escudo') box.innerHTML = campPaneEscudo(k);
  else if (CTAB === 'elenco') box.innerHTML = campPaneElenco(k);
  else if (CTAB === 'participantes') { box.innerHTML = campPaneParticipants(k); kmsRefreshCampaignMembers(); }
  else if (CTAB === 'sessoes') box.innerHTML = campPaneSessoes(k);
  else if (CTAB === 'dados') box.innerHTML = campPaneDiceHistory(k);
  else if (CTAB === 'npcs') box.innerHTML = campPaneNpcs(k);
  else if (CTAB === 'objetivos') box.innerHTML = campPaneObj(k);
  else if (CTAB === 'bestiario') box.innerHTML = campPaneBest(k);
  else if (CTAB === 'homebrew') box.innerHTML = campPaneHomebrew(k);
  else if (CTAB === 'mesa') box.innerHTML = campPaneMesa(k);
  else if (CTAB === 'regras') box.innerHTML = campPaneRegras(k);
  else box.innerHTML = campPaneNotas(k);
  wireCamp();
  if (CTAB === 'dados') refreshCampDiceHistory(k.id);
}

function campPaneParticipants(k) {
  return `<div class="panel">
    <div class="row" style="align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <div><h2>Participantes da campanha</h2><p class="hint">Nome de cada pessoa que entrou na campanha, função e agente escolhido.</p></div>
      <button class="btn sm" type="button" data-kan-action="campaign-members-refresh">↻ Atualizar lista</button>
    </div>
    <div id="kmsCampaignMembers"><div class="empty">Carregando participantes…</div></div>
  </div>`;
}
function campPaneAgents(k) {
  const options = DB.chars.slice().sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt-BR')).map(c=>
    `<option value="${esc(c.remoteId||c.id)}">${esc(c.name)} · ${esc(c.classe||'Agente')} · NEX ${Number(c.nex)||0}%</option>`
  ).join('');
  return `<div class="panel">
    <h2>Adicionar agente</h2>
    <p class="hint">Escolha uma ficha que já existe na sua conta para vinculá-la a esta campanha. Cada jogador escolhe um agente da própria conta.</p>
    ${options ? `<div class="field"><label for="kmsCampaignAgentSelect">Agente já criado</label><select id="kmsCampaignAgentSelect"><option value="">Não vincular agente</option>${options}</select></div>
    <button class="btn primary" type="button" data-kan-action="campaign-agent-assign">Salvar agente na campanha</button>` : `<div class="empty"><b>Nenhum agente encontrado</b>Crie uma ficha na aba Agentes e volte aqui para selecioná-la.</div>`}
    <p class="hint" id="kmsCampaignAgentStatus"></p>
    <p class="hint">Para ver quem entrou na campanha, abra a aba <b>Participantes</b>.</p>
  </div>`;
}
async function kmsRefreshCampaignMembers(){
  const box=$('#kmsCampaignMembers'),k=getCamp(CUR.camp);
  if(!box||!k)return;
  if(!KMS_CURRENT_USER){box.innerHTML='<p class="hint">Entre na sua conta para ver os participantes.</p>';return;}
  if(!k.remoteId){box.innerHTML='<p class="hint">Sincronizando campanha com a nuvem…</p>';try{await kmsSyncCloud();}catch(e){box.textContent=e.message||'Não foi possível sincronizar.';return;}}
  if(!k.remoteId){box.innerHTML='<p class="hint">Esta campanha ainda não tem um identificador na nuvem. Tente atualizar a página.</p>';return;}
  box.innerHTML='<p class="hint">Buscando participantes…</p>';
  const {data,error}=await kmsCloud.rpc('get_campaign_members',{p_campaign_id:k.remoteId});
  if(error){box.innerHTML=`<p class="hint warn">${esc(error.message||'Não foi possível carregar os participantes.')}</p>`;return;}
  const rows=Array.isArray(data)?data:[];
  if(!rows.length){box.innerHTML='<div class="empty">Nenhum participante listado ainda.</div>';return;}
  box.innerHTML=rows.map(m=>{
    const name=m.display_name||'Jogador';
    const avatar=m.avatar_url?'<img class="kms-member-avatar" src="'+esc(kanSafeImageUrl(m.avatar_url))+'" alt="" data-kan-error="fallback-next-sibling">':'';
    const initial=esc(String(name).trim().slice(0,1).toUpperCase()||'J');
    return '<div class="list-item kms-member-row"><div class="kms-member-avatar-wrap">'+avatar+'<span class="kms-member-avatar-fallback" '+(m.avatar_url?'hidden':'')+'>'+initial+'</span></div><div class="li-body"><b>'+esc(name)+'</b><div class="li-sub">'+(m.role==='gm'?'Mestre':'Jogador')+(m.character_name?' · Agente: '+esc(m.character_name):' · Ainda não escolheu um agente')+'</div></div><span class="tag">'+(m.character_name?'Agente vinculado':'Participante')+'</span></div>';
  }).join('');
  const mine=rows.find(m=>m.member_user_id===KMS_CURRENT_USER.id);
  const select=$('#kmsCampaignAgentSelect');
  if(select&&mine?.character_id)select.value=mine.character_id;
}
async function kmsAssignCampaignAgent(){
  const k=getCamp(CUR.camp),select=$('#kmsCampaignAgentSelect'),status=$('#kmsCampaignAgentStatus');
  if(!k||!select||!KMS_CURRENT_USER)return;
  if(!k.remoteId){try{await kmsSyncCloud();}catch(e){if(status)status.textContent=e.message||'Falha ao sincronizar a campanha.';return;}}
  if(!k.remoteId){if(status)status.textContent='A campanha ainda não foi sincronizada.';return;}
  const chosen=select.value;
  const character=chosen?DB.chars.find(c=>(c.remoteId||c.id)===chosen):null;
  if(chosen&&!character){if(status)status.textContent='Não encontrei essa ficha na sua conta. Atualize a página.';return;}
  if(status)status.textContent='Salvando…';
  const {error}=await kmsCloud.rpc('set_campaign_character',{p_campaign_id:k.remoteId,p_character_id:chosen||null});
  if(error){if(status)status.textContent=error.message||'Não foi possível vincular o agente.';return;}
  if(character){character.campId=k.id;touchChar(character);save();}
  if(status)status.textContent=chosen?'Agente vinculado à campanha!':'Agente desvinculado da campanha.';
  await kmsRefreshCampaignMembers();
}

function campPaneEscudo(k) {
  const elenco=DB.chars.filter(c=>c.campId===k.id);
  const privados=(k.handouts||[]).filter(h=>h.privado);
  return `<div class="grid g2"><div class="panel"><h2>Escudo do mestre · Agentes</h2><p class="hint">Visão rápida dos recursos dos personagens vinculados.</p>
    ${elenco.length?elenco.map(c=>`<div class="list-item"><div class="li-body"><b>${esc(c.name)}</b><div class="li-sub">${esc(c.classe)} · NEX ${clamp(Number(c.nex)||0,0,99)}%</div><div class="grid g3" style="margin-top:8px"><div><small>PV</small><b>${c.res.pv}/${c.res.pvMax}</b></div><div><small>PE</small><b>${c.res.pe}/${c.res.peMax}</b></div><div><small>SAN</small><b>${c.res.san}/${c.res.sanMax}</b></div></div>${c.condicoes?`<p class="hint warn">Condições: ${esc(c.condicoes)}</p>`:''}</div><button class="btn sm" data-kan-action="char-open" data-kan-id="${esc(c.id)}">Abrir ficha</button></div>`).join(''):`<div class="empty"><b>Nenhum agente vinculado</b>Adicione agentes na aba Agentes.</div>`}
    </div><div class="panel"><h2>Rolagem rápida</h2><p class="hint">Role dados sem sair do escudo do mestre.</p><div class="grid g2"><div class="field"><label>Quantidade</label><input id="gmDiceQty" type="number" min="1" max="30" value="1"></div><div class="field"><label>Faces</label><select id="gmDiceFaces"><option>4</option><option>6</option><option>8</option><option>10</option><option>12</option><option selected>20</option><option>100</option></select></div><div class="field"><label>Bônus</label><input id="gmDiceBonus" type="number" value="0"></div><div class="field" style="justify-content:end"><button class="btn primary" data-kan-action="gm-dice-roll">Rolar</button></div></div><div id="gmDiceOut" class="dice-out">O resultado aparecerá aqui.</div>
    <div class="divider"></div><h3>Materiais privados</h3>${privados.length?privados.map(h=>`<details class="list-item"><summary><b>${esc(h.titulo)}</b> · ${esc(h.tipo)}</summary><p style="white-space:pre-wrap">${esc(h.conteudo)}</p></details>`).join(''):`<p class="hint">Nenhum handout privado. Crie materiais na aba Mesa virtual.</p>`}</div></div>`;
}
function gmRollDice(){const q=clamp(parseInt(($('#gmDiceQty')||{}).value,10)||1,1,30),f=parseInt(($('#gmDiceFaces')||{}).value,10)||20,b=parseInt(($('#gmDiceBonus')||{}).value,10)||0;const rs=Array.from({length:q},()=>1+Math.floor(Math.random()*f));const total=rs.reduce((a,v)=>a+v,0)+b;const out=$('#gmDiceOut');if(out)out.innerHTML=`<div class="dice-total">${total}</div><div>${q}d${f}${b?sign(b):''}</div><div class="mono">[${rs.join(', ')}]</div>`;const k=getCamp(CUR.camp);if(k)recordCampRoll(k.id,{expression:q+'d'+f+(b?sign(b):''),result:total,dice:rs,details:'Rolagem rápida do mestre'});}

function campPaneInfo(k) {
  const elenco = DB.chars.filter(function (c) { return c.campId === k.id; });
  return `<div class="grid g2">
    <div class="panel">
      <h2>Informações gerais</h2>
      <div class="field"><label>Nome da campanha</label><input data-cf="name" value="${esc(k.name)}"></div>
      <div class="field" style="margin-top:10px"><label>Mestre</label><input data-cf="mestre" value="${esc(k.mestre)}" placeholder="Quem narra"></div>
      <div class="field" style="margin-top:10px"><label>Sistema</label><input data-cf="sistema" value="${esc(k.sistema)}"></div>
      <div class="field" style="margin-top:10px"><label>Status</label><select data-cf="status">
        ${STATUS.map(function (s) { return `<option ${k.status === s ? 'selected' : ''}>${s}</option>`; }).join('')}
      </select></div>
      <div class="field" style="margin-top:10px"><label>Sinopse</label><textarea data-cf="sinopse" rows="4" placeholder="O que está acontecendo...">${esc(k.sinopse)}</textarea></div>
      <div class="check-row" style="margin-top:12px">
        <input type="checkbox" id="campEdit" data-cfc="editChars" ${k.editChars ? 'checked' : ''}>
        <label for="campEdit">Permitir que o mestre edite as fichas vinculadas (atalhos para abrir e alterar as fichas deste navegador)</label>
      </div>
    </div>
    <div class="panel">
      <h2>Capa e resumo</h2>
      ${k.capa ? `<img class="cover" src="${esc(kanSafeImageUrl(k.capa))}" alt="">
        <div class="actions" style="margin-bottom:12px"><button class="btn sm danger" data-kan-action="camp-photo-remove" data-kan-id="${esc(k.id)}">Remover capa</button></div>` : `<div class="cover-ph">${esc((k.name || '?').slice(0, 1).toUpperCase())}</div>`}
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="file-btn btn sm">Trocar capa<input type="file" accept="image/*" data-kan-change="photo-campaign" data-kan-id="${esc(k.id)}"></label>
      </div>
      <div class="divider"></div>
      <h3>Agentes vinculados</h3>
      ${elenco.length ? `<div class="note-list">${elenco.map(function (c) {
        return `<div class="list-item"><div class="li-body"><b>${esc(c.name)}</b><div class="li-sub">${esc(c.classe)} · NEX ${clamp(Number(c.nex)||0,0,99)}%</div></div>
          <button class="btn sm" data-kan-action="char-open" data-kan-id="${esc(c.id)}">Abrir</button></div>`;
      }).join('')}</div>` : `<p class="hint">Nenhum agente marcado ainda. Vá em <b>Agentes</b> para vincular.</p>`}
      <div class="divider"></div>
      <div class="stat-row" style="margin:0">
        <div class="stat"><b>${(k.sessoes || []).length}</b><span>Sessões</span></div>
        <div class="stat"><b>${(k.npcs || []).length}</b><span>NPCs</span></div>
        <div class="stat"><b>${(k.objetivos || []).filter(function (o) { return o.feito; }).length}/${(k.objetivos || []).length}</b><span>Objetivos</span></div>
      </div>
    </div>
  </div>`;
}

function campPaneElenco(k) {
  const vinculados = DB.chars.filter(function (c) { return c.campId === k.id; });
  const livres = DB.chars.filter(function (c) { return c.campId !== k.id; });
  return `<div class="panel">
    <h2>Personagens vinculados</h2>
    <p class="hint">Marque os agentes que participam desta campanha. As fichas continuam salvas no arquivo geral.</p>
    <div class="divider"></div>
    ${vinculados.length ? vinculados.map(function (c) {
      return `<div class="list-item">
        ${c.foto ? `<img class="avatar" src="${esc(kanSafeImageUrl(c.foto))}" alt="">` : `<div class="avatar-ph">${esc((c.name || '?').slice(0, 1).toUpperCase())}</div>`}
        <div class="li-body"><b>${esc(c.name)}</b><div class="li-sub">${esc(c.classe)} · NEX ${clamp(Number(c.nex)||0,0,99)}% · ${esc(c.elemento)}</div></div>
        <button class="btn sm" data-kan-action="char-open" data-kan-id="${esc(c.id)}">Ficha</button>
        <button class="btn sm ghost" data-kan-action="camp-unlink-char" data-kan-id="${esc(c.id)}">Desvincular</button>
      </div>`;
    }).join('') : `<p class="hint">Nenhum agente nesta campanha ainda.</p>`}
    <div class="divider"></div>
    <h3>Adicionar do arquivo</h3>
    ${livres.length ? livres.map(function (c) {
      return `<div class="list-item">
        <div class="li-body"><b>${esc(c.name)}</b><div class="li-sub">${esc(c.classe)} · NEX ${clamp(Number(c.nex)||0,0,99)}%${c.campId && getCamp(c.campId) ? ' · ' + esc(getCamp(c.campId).name) : ''}</div></div>
        <button class="btn sm primary" data-kan-action="camp-link-char" data-kan-id="${esc(c.id)}">＋ Vincular</button>
      </div>`;
    }).join('') : `<p class="hint">Todos os agentes do arquivo já estão aqui.</p>`}
    <div class="mfoot" style="justify-content:flex-start"><button class="btn sm" data-kan-action="char-create">＋ Criar novo agente</button></div>
  </div>`;
}
function linkChar(id) {
  const c = getChar(id), k = getCamp(CUR.camp);
  if (!c || !k) return;
  c.campId = k.id;
  touchChar(c); touchCamp(k);
  renderCampBody();
  toast('Agente vinculado.');
}
function unlinkChar(id) {
  const c = getChar(id), k = getCamp(CUR.camp);
  if (!c) return;
  c.campId = null;
  touchChar(c);
  if (k) touchCamp(k);
  renderCampBody();
  toast('Agente desvinculado.');
}

function campPaneSessoes(k) {
  const list = (k.sessoes || []).slice().sort(function (a, b) { return a.num - b.num; });
  const prox = list.reduce(function (m, s) { return Math.max(m, Number(s.num) || 0); }, 0) + 1;
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap">
      <h2 style="margin:0">Sessões</h2>
      <button class="btn sm primary" data-kan-action="camp-add-session">＋ Registrar sessão</button>
    </div>
    <p class="hint">Próxima sessão sugerida: <b>#${prox}</b>. Salvas automaticamente.</p>
    <div class="divider"></div>
    ${list.length ? list.map(function (s) {
      return `<div class="list-item" style="flex-direction:column;align-items:stretch">
        <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
          <div class="field" style="width:86px"><label>Nº</label><input type="number" min="1" data-list="sessoes" data-lid="${esc(s.id)}" data-k="num" value="${Number(s.num)||1}"></div>
          <div class="field" style="width:150px"><label>Data</label><input type="date" data-list="sessoes" data-lid="${esc(s.id)}" data-k="data" value="${esc(s.data)}"></div>
          <div class="field" style="flex:1;min-width:160px"><label>Título</label><input data-list="sessoes" data-lid="${esc(s.id)}" data-k="titulo" value="${esc(s.titulo)}" placeholder="O que aconteceu"></div>
          <button class="btn sm danger" data-kan-action="camp-delete-session" data-kan-id="${esc(s.id)}" aria-label="Remover sessão">×</button>
        </div>
        <div class="field" style="margin-top:8px"><label>Resumo / acontecimentos</label>
          <textarea rows="3" data-list="sessoes" data-lid="${esc(s.id)}" data-k="resumo" placeholder="Investigação, combates, pistas...">${esc(s.resumo)}</textarea></div>
      </div>`;
    }).join('') : `<div class="empty"><b>Nenhuma sessão registrada</b>Comece pela primeira sessão da campanha.</div>`}
  </div>`;
}
function addSessao() {
  const k = getCamp(CUR.camp);
  if (!k) return;
  const num = (k.sessoes || []).reduce(function (m, s) { return Math.max(m, Number(s.num) || 0); }, 0) + 1;
  const t = new Date();
  const iso = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  k.sessoes.push({ id: uid(), num: num, data: iso, titulo: 'Sessão ' + num, resumo: '' });
  touchCamp(k);
  renderCampBody();
}
function delSessao(id) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.sessoes = k.sessoes.filter(function (s) { return s.id !== id; });
  touchCamp(k);
  renderCampBody();
  toast('Sessão removida.');
}

function campPaneNpcs(k) {
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap">
      <h2 style="margin:0">NPCs importantes</h2>
      <div class="actions"><button class="btn sm ghost" data-kan-action="names-open">Gerar nomes</button>
      <button class="btn sm primary" data-kan-action="camp-add-npc">＋ Adicionar NPC</button></div>
    </div>
    <div class="divider"></div>
    ${(k.npcs || []).length ? k.npcs.map(function (n) {
      return `<div class="list-item" style="flex-direction:column;align-items:stretch">
        <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
          <div class="field" style="flex:1;min-width:150px"><label>Nome</label><input data-list="npcs" data-lid="${esc(n.id)}" data-k="nome" value="${esc(n.nome)}"></div>
          <div class="field" style="flex:1;min-width:150px"><label>Papel</label><input data-list="npcs" data-lid="${esc(n.id)}" data-k="papel" value="${esc(n.papel)}" placeholder="Testemunha, cultista, contato..."></div>
          <button class="btn sm danger" data-kan-action="camp-delete-npc" data-kan-id="${esc(n.id)}" aria-label="Remover NPC">×</button>
        </div>
        <div class="field" style="margin-top:8px"><label>Descrição / o que sabe</label>
          <textarea rows="2" data-list="npcs" data-lid="${esc(n.id)}" data-k="desc">${esc(n.desc)}</textarea></div>
      </div>`;
    }).join('') : `<div class="empty"><b>Nenhum NPC</b>Registre quem os agentes vão encontrar.</div>`}
  </div>`;
}
function addNpc() {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.npcs.push({ id: uid(), nome: 'Novo NPC', papel: '', desc: '' });
  touchCamp(k);
  renderCampBody();
}
function delNpc(id) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.npcs = k.npcs.filter(function (n) { return n.id !== id; });
  touchCamp(k);
  renderCampBody();
}

function campPaneObj(k) {
  const list = k.objetivos || [];
  const done = list.filter(function (o) { return o.feito; }).length;
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap">
      <h2 style="margin:0">Missões e objetivos</h2>
      <button class="btn sm primary" data-kan-action="camp-add-object">＋ Adicionar objetivo</button>
    </div>
    ${list.length ? `<div class="progress" aria-label="Progresso dos objetivos"><i style="width:${pct(done, list.length)}%"></i></div>
      <p class="hint">${done} de ${list.length} concluído(s).</p>` : ''}
    <div class="divider"></div>
    ${list.length ? list.map(function (o) {
      return `<div class="list-item" style="flex-direction:column;align-items:stretch">
        <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
          <div class="check-row" style="padding-bottom:8px">
            <input type="checkbox" id="obj_${esc(o.id)}" data-list="objetivos" data-lid="${esc(o.id)}" data-k="feito" ${o.feito ? 'checked' : ''}>
            <label for="obj_${esc(o.id)}" style="${o.feito ? 'text-decoration:line-through;color:var(--txt3)' : ''}">Concluído</label>
          </div>
          <div class="field" style="flex:1;min-width:170px"><label>Objetivo</label><input data-list="objetivos" data-lid="${esc(o.id)}" data-k="txt" value="${esc(o.txt)}"></div>
          <button class="btn sm danger" data-kan-action="camp-delete-object" data-kan-id="${esc(o.id)}" aria-label="Remover objetivo">×</button>
        </div>
        <div class="field" style="margin-top:8px"><label>Detalhes</label>
          <textarea rows="2" data-list="objetivos" data-lid="${esc(o.id)}" data-k="desc">${esc(o.desc)}</textarea></div>
      </div>`;
    }).join('') : `<div class="empty"><b>Nenhum objetivo</b>O que os agentes precisam descobrir ou impedir?</div>`}
  </div>`;
}
function addObj() {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.objetivos.push({ id: uid(), txt: '', desc: '', feito: false });
  touchCamp(k);
  renderCampBody();
}
function delObj(id) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.objetivos = k.objetivos.filter(function (o) { return o.id !== id; });
  touchCamp(k);
  renderCampBody();
}

function campPaneBest(k) {
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap">
      <h2 style="margin:0">Bestiário</h2>
      <button class="btn sm primary" data-kan-action="camp-add-creature">＋ Adicionar criatura</button>
    </div>
    <p class="hint">Fichas de criaturas ficam dentro da campanha. VD, PV e Defesa são texto livre: use os valores do seu livro ou da sua mesa.</p>
    <div class="divider"></div>
    ${(k.bestiario || []).length ? k.bestiario.map(function (b) {
      return `<div class="crea-card">
        ${b.foto ? `<img src="${esc(kanSafeImageUrl(b.foto))}" alt="">` : ''}
        <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
          <div class="field" style="flex:1;min-width:150px"><label>Nome da criatura</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="nome" value="${esc(b.nome)}"></div>
          <div class="field" style="width:76px"><label>VD</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="vd" value="${esc(b.vd)}"></div>
          <div class="field" style="width:90px"><label>PV</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="pv" value="${esc(b.pv)}"></div>
          <div class="field" style="width:90px"><label>Defesa</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="def" value="${esc(b.def)}"></div>
          <button class="btn sm danger" data-kan-action="camp-delete-creature" data-kan-id="${esc(b.id)}" aria-label="Remover criatura">×</button>
        </div>
        <div class="grid g3" style="margin-top:8px"><div class="field"><label>Deslocamento</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="desloc" value="${esc(b.desloc||'')}"></div><div class="field"><label>Sentidos / percepção</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="sentidos" value="${esc(b.sentidos||'')}"></div><div class="field"><label>Resistências</label><input data-list="bestiario" data-lid="${esc(b.id)}" data-k="resistencias" value="${esc(b.resistencias||'')}"></div></div><div class="field" style="margin-top:8px"><label>Ações e características (texto livre)</label><textarea rows="3" data-list="bestiario" data-lid="${esc(b.id)}" data-k="acoes">${esc(b.acoes||'')}</textarea></div><div class="field" style="margin-top:8px"><label>Descrição / notas</label><textarea rows="2" data-list="bestiario" data-lid="${esc(b.id)}" data-k="desc">${esc(b.desc)}</textarea></div>
        <div class="row" style="gap:8px;margin-top:8px">
          <label class="file-btn btn sm">${b.foto ? 'Trocar imagem' : 'Adicionar imagem'}<input type="file" accept="image/*" data-kan-change="photo-creature" data-kan-id="${esc(k.id)}" data-kan-key="${esc(b.id)}"></label>
          ${b.foto ? `<button class="btn sm ghost" data-kan-action="camp-creature-photo-remove" data-kan-id="${esc(k.id)}" data-kan-key="${esc(b.id)}">Remover imagem</button>` : ''}
        </div>
      </div>`;
    }).join('') : `<div class="empty"><b>Bestiário vazio</b>As criaturas que os agentes já enfrentaram (ou vão enfrentar).</div>`}
  </div>`;
}
function addCria() {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.bestiario.push({ id: uid(), nome: 'Nova criatura', vd: '', pv: '', def: '', desloc:'', resistencias:'', sentidos:'', acoes:'', desc: '', foto: '' });
  touchCamp(k);
  renderCampBody();
}
function delCria(id) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  k.bestiario = k.bestiario.filter(function (b) { return b.id !== id; });
  touchCamp(k);
  renderCampBody();
}

function campPaneHomebrew(k) {
  return `<div class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><div><h2>Biblioteca Homebrew</h2><p class="hint">Crie conteúdos próprios da campanha: habilidades, rituais, itens e regras da casa.</p></div><button class="btn primary" data-kan-action="homebrew-add">＋ Criar conteúdo</button></div>
  ${(k.homebrew||[]).length ? k.homebrew.map(h=>`<div class="list-item" style="align-items:flex-start"><div class="li-body"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b>${esc(h.nome||'Sem título')}</b><span class="tag">${esc(h.tipo)}</span></div><div class="hint">${h.custo?'Custo: '+esc(h.custo)+' · ':''}${h.requisito?'Requisito: '+esc(h.requisito):''}</div><p style="white-space:pre-wrap;margin:8px 0 0">${esc(h.descricao)}</p></div><div class="row"><button class="btn sm" data-kan-action="camp-edit-homebrew" data-kan-id="${esc(h.id)}">Editar</button><button class="btn sm danger" data-kan-action="camp-delete-homebrew" data-kan-id="${esc(h.id)}">Excluir</button></div></div>`).join('') : `<div class="empty"><b>Nenhum conteúdo próprio</b>Cadastre regras e opções criadas pelo seu grupo.</div>`}</div>`;
}
function homebrewModal(item) {
  const h=item||{id:uid(),tipo:'Habilidade',nome:'',custo:'',requisito:'',descricao:''};
  openModal(`<h2>${item?'Editar conteúdo':'Novo conteúdo Homebrew'}</h2><div class="grid g2"><div class="field"><label>Tipo</label><select id="hbTipo">${['Habilidade','Ritual','Item','Regra','Origem','Trilha','Outro'].map(x=>`<option ${h.tipo===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Nome</label><input id="hbNome" value="${esc(h.nome)}"></div><div class="field"><label>Custo</label><input id="hbCusto" value="${esc(h.custo)}" placeholder="Opcional"></div><div class="field"><label>Requisitos</label><input id="hbReq" value="${esc(h.requisito)}" placeholder="Opcional"></div><div class="field" style="grid-column:1/-1"><label>Descrição e regras</label><textarea id="hbDesc" rows="6">${esc(h.descricao)}</textarea></div></div><div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="camp-save-homebrew" data-kan-id="${esc(h.id)}">Salvar</button></div>`,true);
}
function addHomebrew(){homebrewModal(null);}
function editHomebrew(id){const k=getCamp(CUR.camp),h=k&&(k.homebrew||[]).find(x=>x.id===id);if(h)homebrewModal(h);}
function saveHomebrew(id){const k=getCamp(CUR.camp);if(!k)return;let h=(k.homebrew||[]).find(x=>x.id===id);if(!h){h={id};k.homebrew=k.homebrew||[];k.homebrew.push(h);}h.tipo=$('#hbTipo').value;h.nome=$('#hbNome').value.trim()||'Sem título';h.custo=$('#hbCusto').value.trim();h.requisito=$('#hbReq').value.trim();h.descricao=$('#hbDesc').value;touchCamp(k);closeModal();renderCampBody();toast('Conteúdo Homebrew salvo.');}
function delHomebrew(id){const k=getCamp(CUR.camp);if(!k)return;k.homebrew=(k.homebrew||[]).filter(x=>x.id!==id);touchCamp(k);renderCampBody();}

function campPaneRegras(k) {
  const f = k.regras.formulas;
  const keys = [['pv', 'Fórmula de PV máximo'], ['pe', 'Fórmula de PE máximo'], ['san', 'Fórmula de SAN máximo'], ['det', 'Fórmula de Determinação máxima'], ['defesa', 'Fórmula de Defesa']];
  return `<div class="panel">
    <h2>Regras e fórmulas da mesa</h2>
    <p class="hint warn">O K.A.N calcula PV, PE, SAN e Determinação pela classe, atributos e NEX. Determinação segue a regra opcional de Sobrevivendo ao Horror e tem fórmula própria. Se sua mesa usar regras diferentes, configure cada fórmula aqui. Fórmulas aceitam VIG, PRE, AGI, FOR, INT e NEX.</p>
    <div class="divider"></div>
    <div class="grid g2">
      ${keys.map(function (p) {
        return `<div class="field"><label>${p[1]}</label><input data-cfr="${p[0]}" value="${esc(f[p[0]] || '')}" placeholder="Opcional"></div>`;
      }).join('')}
    </div>
    <div class="field" style="margin-top:10px"><label>Observações de regras (variações da casa, limites, etc.)</label>
      <textarea rows="4" data-cfr-obs="1" placeholder="Ex.: ajustes da nossa mesa...">${esc(k.regras.obs || '')}</textarea></div>
  </div>`;
}

function campRollNick(){
  const u=KMS_CURRENT_USER;
  if(!u)return 'Jogador';
  if(typeof u==='string')return u;
  return u.user_metadata?.display_name || u.user_metadata?.username || u.email?.split('@')[0] || 'Jogador';
}
async function recordAgentCampRoll(character,roll){
  if(!character)return;
  let camp=character.campId?getCamp(character.campId):null;
  if(!camp&&KMS_CURRENT_USER?.id&&character.remoteId){
    const {data,error}=await kmsCloud.from('campaign_members').select('campaign_id').eq('user_id',KMS_CURRENT_USER.id).eq('character_id',character.remoteId).limit(1).maybeSingle();
    if(error){console.warn('Não foi possível localizar a campanha do agente:',error.message);toast('Não consegui identificar a campanha deste agente. Confira a aba Agentes da campanha.',true);return;}
    if(data?.campaign_id)camp=DB.camps.find(x=>x.remoteId===data.campaign_id)||null;
  }
  if(!camp)return;
  await recordCampRoll(camp.id,roll);
}
async function recordCampRoll(campId,roll){
  const k=getCamp(campId);if(!k)return;
  if(KMS_CURRENT_USER?.id&&!k.remoteId){
    try{await kmsSyncCloud();}catch(e){console.warn('Falha ao sincronizar campanha antes da rolagem:',e);}
  }
  const values=Array.isArray(roll.dice)?roll.dice:[];
  const entry={id:uid(),player_nick:campRollNick(),dice_expression:String(roll.expression||'Rolagem'),expression:String(roll.expression||'Rolagem'),result:Number(roll.result)||0,dice_values:values,dice:values,details:String(roll.details||''),created_at:new Date().toISOString(),remoteSaved:false};
  if(!Array.isArray(k.historicoDados))k.historicoDados=[];
  k.historicoDados.push(entry);k.historicoDados=k.historicoDados.slice(-200);
  k.updated=Date.now();save();
  if(KMS_CURRENT_USER?.id&&k.remoteId){
    const {error}=await kmsCloud.from('campaign_dice_rolls').insert({campaign_id:k.remoteId,user_id:KMS_CURRENT_USER.id,player_nick:entry.player_nick,dice_expression:entry.dice_expression,result:entry.result,dice_values:entry.dice_values,details:entry.details});
    if(error){
      console.error('Histórico de dados:',error.message);
      toast('A rolagem foi feita, mas o histórico online recusou o registro: '+error.message,true);
    }else{
      entry.remoteSaved=true;save();
    }
  }
  if(CUR.camp===campId&&CTAB==='dados')await refreshCampDiceHistory(campId);
}

function renderCampDiceRows(rows){
  if(!rows.length)return '<div class="empty">Nenhuma rolagem registrada nesta campanha ainda.</div>';
  return '<div class="note-list">'+rows.map(r=>'<div class="list-item"><div class="li-body"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><b>'+esc(r.player_nick||'Jogador')+'</b><span class="tag red">'+esc(String(r.result))+'</span></div><div class="li-sub">'+esc(r.dice_expression||'')+' · ['+(Array.isArray(r.dice_values)?r.dice_values:(Array.isArray(r.dice)?r.dice:[])).map(v=>esc(String(v))).join(', ')+']</div>'+(r.details?'<div class="hint">'+esc(r.details)+'</div>':'')+'<div class="li-sub">'+esc(new Date(r.created_at||Date.now()).toLocaleString('pt-BR'))+'</div></div></div>').join('')+'</div>';
}
async function refreshCampDiceHistory(campId){
  const box=$('#campDiceHistory'),k=getCamp(campId);if(!box||!k)return;
  const local=(k.historicoDados||[]).filter(r=>!r.remoteSaved).slice().reverse();
  box.innerHTML=renderCampDiceRows(local);
  if(!KMS_CURRENT_USER||typeof KMS_CURRENT_USER!=='object'||!KMS_CURRENT_USER.id||!k.remoteId)return;
  const {data,error}=await kmsCloud.from('campaign_dice_rolls').select('id,player_nick,dice_expression,result,dice_values,details,created_at').eq('campaign_id',k.remoteId).order('created_at',{ascending:false}).limit(100);
  if(error){
    console.warn('Não foi possível atualizar o histórico compartilhado:',error.message);
    if($('#campDiceHistory')&&CUR.camp===campId)$('#campDiceHistory').innerHTML=renderCampDiceRows(local);
    return;
  }
  if($('#campDiceHistory')&&CUR.camp===campId&&CTAB==='dados')$('#campDiceHistory').innerHTML=renderCampDiceRows([...(data||[]),...local]);
}
function campPaneDiceHistory(k){
  return '<div class="panel"><div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><h2>Histórico de dados</h2><p class="hint">Rolagens desta campanha, com o nick de quem rolou e o resultado. Compartilhado com os participantes conectados.</p></div><button class="btn sm" data-kan-action="camp-dice-history-refresh" data-kan-id="'+esc(k.id)+'">↻ Atualizar</button></div><div class="divider"></div><div id="campDiceHistory">'+renderCampDiceRows((k.historicoDados||[]).slice().reverse())+'</div></div>';
}

function campPaneNotas(k) {
  return `<div class="panel">
    <h2>Anotações do mestre</h2>
    <p class="hint">Só para você: ganchos, segredos, o que vem depois. Salvo automaticamente.</p>
    <div class="field" style="margin-top:10px"><textarea rows="16" data-cf="notas" placeholder="Ideias, pistas, reviravoltas...">${esc(k.notas)}</textarea></div>
  </div>`;
}

function campPaneMesa(k) {
  const scenes = k.cenas || [], docs = k.handouts || [];
  return `
  <div class="panel">
    <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div><h2 style="margin-bottom:4px">Cenas e mapas</h2><p class="hint">Adicione imagens de mapas, locais e ambientes. As imagens ficam guardadas no arquivo desta campanha.</p></div>
      <div class="row" style="gap:7px;flex-wrap:wrap"><button class="btn primary" data-kan-action="board-open">▦ Mesa Virtual</button><button class="btn" data-kan-action="scene-add">＋ Nova cena</button></div>
    </div>
    ${scenes.length ? `<div class="grid g2" style="margin-top:14px">${scenes.map(x => `<article class="panel" style="padding:12px;cursor:pointer" data-kan-action="board-open-scene" data-kan-id="${esc(x.id)}" title="Clique para abrir a mesa 2D desta cena">
      ${x.imagem ? `<img src="${esc(kanSafeImageUrl(x.imagem))}" alt="${esc(x.nome)}" style="width:100%;max-height:260px;object-fit:contain;background:#08070a;border-radius:9px;border:1px solid var(--line)">` : `<div class="empty" style="padding:28px">Sem imagem</div>`}
      <h3 style="margin:12px 0 5px">${esc(x.nome)}</h3><p class="hint" style="white-space:pre-wrap">${esc(x.descricao)}</p>
      ${x.notas ? `<details style="margin-top:8px"><summary>Notas do mestre</summary><p class="hint" style="white-space:pre-wrap;margin-top:8px">${esc(x.notas)}</p></details>` : ''}
      <div class="row" style="gap:7px;margin-top:12px;flex-wrap:wrap"><button class="btn sm primary" data-kan-action="board-open-scene-stop" data-kan-id="${esc(x.id)}">Abrir mesa 2D</button><button class="btn sm" data-kan-action="scene-edit-stop" data-kan-id="${esc(x.id)}">Editar</button><button class="btn sm danger" data-kan-action="scene-delete-stop" data-kan-id="${esc(x.id)}">Excluir</button></div>
    </article>`).join('')}</div>` : `<div class="empty" style="margin-top:14px"><b>Nenhuma cena criada</b>Adicione o primeiro mapa ou local da campanha.</div>`}
  </div>
  <div class="panel">
    <div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><h2 style="margin-bottom:4px">Handouts, pistas e documentos</h2><p class="hint">Guarde textos para entregar aos jogadores. Marque como privado para identificar material exclusivo do mestre.</p></div><button class="btn primary" data-kan-action="handout-add">＋ Novo material</button></div>
    ${docs.length ? docs.map(x => `<div class="list-item"><div class="li-body"><b>${esc(x.titulo)} ${x.privado ? '<span class="tag red">Privado do mestre</span>' : '<span class="tag ok">Para jogadores</span>'}</b><div class="li-sub">${esc(x.tipo)}</div><div class="li-desc">${esc(x.conteudo)}</div></div><div class="row" style="gap:6px"><button class="btn sm" data-kan-action="handout-edit" data-kan-id="${esc(x.id)}">Editar</button><button class="btn sm danger" data-kan-action="handout-delete" data-kan-id="${esc(x.id)}">Excluir</button></div></div>`).join('') : `<div class="empty" style="margin-top:14px"><b>Nenhum material adicionado</b>Crie pistas, cartas, relatórios e documentos.</div>`}
  </div>`;
}
function addScene() { sceneModal(null); }
function editScene(id) { const k=getCamp(CUR.camp), x=(k.cenas||[]).find(v=>v.id===id); if(x) sceneModal(x); }
function sceneModal(x) {
  const k=getCamp(CUR.camp); if(!k) return;
  const v=x||{id:uid(),nome:'',imagem:'',descricao:'',notas:''};
  openModal(`<h2>${x?'Editar cena':'Nova cena'}</h2><div class="grid g2">
    <div class="field"><label>Nome da cena</label><input id="sceneName" value="${esc(v.nome)}" placeholder="Ex.: Subsolo do hospital"></div>
    <div class="field"><label>Imagem do mapa (opcional)</label><input id="sceneImage" type="file" accept="image/*"></div>
    <div class="field" style="grid-column:1/-1"><label>Descrição visível</label><textarea id="sceneDesc" placeholder="Descreva o local...">${esc(v.descricao)}</textarea></div>
    <div class="field" style="grid-column:1/-1"><label>Notas do mestre</label><textarea id="sceneNotes" placeholder="Segredos, eventos, armadilhas...">${esc(v.notas)}</textarea></div>
  </div><p class="hint" style="margin-top:8px">Dica: use imagens JPG ou PNG. O K.A.N reduz imagens grandes para economizar espaço.</p>
  <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="scene-save" data-kan-id="${esc(v.id)}">Salvar cena</button></div>` , true);
  window.__sceneEditing = { id:v.id, imagem:v.imagem };
}
function kanProcessImage(file,maxSide,quality,done,maxBytes){
  const finish=value=>{if(typeof done==='function')done(value);};
  if(!file)return finish(null);
  maxBytes=maxBytes||10*1024*1024;
  if(file.size>maxBytes||!['image/jpeg','image/png','image/webp'].includes(String(file.type||'').toLowerCase()))return finish(false);
  const header=new FileReader();
  header.onerror=()=>finish(false);
  header.onload=()=>{
    const b=new Uint8Array(header.result||new ArrayBuffer(0));
    const jpeg=b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255;
    const png=b.length>=8&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10;
    const webp=b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP';
    if(!(jpeg||png||webp))return finish(false);
    const reader=new FileReader();
    reader.onerror=()=>finish(false);
    reader.onload=()=>{
      const img=new Image();
      img.onerror=()=>finish(false);
      img.onload=()=>{
        if(!img.width||!img.height||img.width>10000||img.height>10000||img.width*img.height>40000000)return finish(false);
        const scale=Math.min(1,maxSide/Math.max(img.width,img.height));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        const ctx=canvas.getContext('2d');if(!ctx)return finish(false);
        try{ctx.drawImage(img,0,0,canvas.width,canvas.height);const out=canvas.toDataURL('image/jpeg',quality);finish(out.startsWith('data:image/jpeg;base64,')?out:false);}catch(_){finish(false);}
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  };
  header.readAsArrayBuffer(file.slice(0,16));
}
function compressImage(file,done){kanProcessImage(file,1800,.78,done,10*1024*1024);}

function saveScene(id) {
  const k=getCamp(CUR.camp), state=window.__sceneEditing; if(!k||!state) return;
  const file=$('#sceneImage').files[0];
  const finish=(img)=>{ if(img===false){toast('Não foi possível carregar essa imagem.',true);return;} let x=(k.cenas||[]).find(v=>v.id===id); if(!x){x={id:id,nome:'',imagem:'',descricao:'',notas:''}; k.cenas=k.cenas||[]; k.cenas.push(x);} x.nome=$('#sceneName').value.trim()||'Cena sem nome'; x.descricao=$('#sceneDesc').value; x.notas=$('#sceneNotes').value; if(img) x.imagem=img; touchCamp(k); closeModal(); renderCampBody(); toast('Cena salva.'); };
  if(file) compressImage(file,finish); else finish(null);
}
function deleteScene(id){const k=getCamp(CUR.camp);if(!k)return;k.cenas=(k.cenas||[]).filter(x=>x.id!==id);touchCamp(k);renderCampBody();toast('Cena removida.');}
function addHandout(){handoutModal(null);}
function editHandout(id){const k=getCamp(CUR.camp),x=(k.handouts||[]).find(v=>v.id===id);if(x)handoutModal(x);}
function handoutModal(x){const v=x||{id:uid(),titulo:'',tipo:'Pista',conteudo:'',privado:false};openModal(`<h2>${x?'Editar material':'Novo material'}</h2><div class="grid g2"><div class="field"><label>Título</label><input id="hoTitle" value="${esc(v.titulo)}" placeholder="Ex.: Relatório confidencial"></div><div class="field"><label>Tipo</label><select id="hoType">${['Pista','Documento','Carta','Fotografia (descrição)','Mensagem','Outro'].map(t=>`<option ${v.tipo===t?'selected':''}>${t}</option>`).join('')}</select></div><div class="field" style="grid-column:1/-1"><label>Conteúdo</label><textarea id="hoContent" style="min-height:180px" placeholder="Escreva o material...">${esc(v.conteudo)}</textarea></div></div><label class="check-row" style="margin-top:10px"><input id="hoPrivate" type="checkbox" ${v.privado?'checked':''}> Material privado do mestre</label><div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button><button class="btn primary" data-kan-action="handout-save" data-kan-id="${esc(v.id)}">Salvar</button></div>`,true);}
function saveHandout(id){const k=getCamp(CUR.camp);if(!k)return;let x=(k.handouts||[]).find(v=>v.id===id);if(!x){x={id:id};k.handouts=k.handouts||[];k.handouts.push(x);}x.titulo=$('#hoTitle').value.trim()||'Sem título';x.tipo=$('#hoType').value;x.conteudo=$('#hoContent').value;x.privado=$('#hoPrivate').checked;touchCamp(k);closeModal();renderCampBody();toast('Material salvo.');}
function deleteHandout(id){const k=getCamp(CUR.camp);if(!k)return;k.handouts=(k.handouts||[]).filter(x=>x.id!==id);touchCamp(k);renderCampBody();toast('Material removido.');}
function exportCamp(id){const k=getCamp(id);if(!k)return;const chars=DB.chars.filter(c=>c.campId===id);const payload={app:'kamsamida',kind:'campaign',v:2,exported:new Date().toISOString(),campaign:k,chars:chars};const name=(k.name||'campanha').replace(/[^\wÀ-ÿ- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase();if(download('kamsamida-campanha-'+name+'.json',JSON.stringify(payload,null,2)))toast('Campanha pronta para compartilhar.');}
function importCamp(input){
  const file=input.files&&input.files[0];if(!file)return;
  if(file.size>8*1024*1024){toast('O arquivo precisa ter até 8 MB.',true);input.value='';return;}
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const d=kanCleanImportedData(JSON.parse(String(reader.result)));
      if(d.app!=='kamsamida'||d.kind!=='campaign'||!d.campaign||typeof d.campaign!=='object'||Array.isArray(d.campaign)||!Array.isArray(d.chars||[])||(d.chars||[]).length>100||!(d.chars||[]).every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw new Error('Arquivo inválido');
      const k=normCamp(d.campaign);k.id=uid();k.remoteId=null;k.ownerId=null;
      const imported=(d.chars||[]).map(raw=>normChar(raw));
      imported.forEach(c=>{c.id=uid();c.remoteId=null;c.campId=k.id;});
      DB.chars.push(...imported);DB.camps.push(k);save();toast('Campanha e personagens importados.');renderCamps();
    }catch(e){toast('Arquivo inválido, perigoso ou grande demais. Nada foi importado.',true);}
    input.value='';
  };
  reader.onerror=()=>{toast('Não foi possível ler o arquivo.',true);input.value='';};
  reader.readAsText(file);
}
function wireCamp() {
  const box = $('#campBody');
  if (!box) return;
  $$('[data-cf]', box).forEach(function (el) {
    el.addEventListener('input', campField);
    el.addEventListener('change', campField);
  });
  $$('[data-cfc]', box).forEach(function (el) {
    el.addEventListener('change', function () {
      const k = getCamp(CUR.camp);
      if (!k) return;
      k.editChars = !!el.checked;
      touchCamp(k);
    });
  });
  $$('[data-cfr]', box).forEach(function (el) {
    el.addEventListener('input', function () {
      const k = getCamp(CUR.camp);
      if (!k) return;
      k.regras.formulas[el.getAttribute('data-cfr')] = el.value;
      touchCamp(k);
    });
  });
  $$('[data-cfr-obs]', box).forEach(function (el) {
    el.addEventListener('input', function () {
      const k = getCamp(CUR.camp);
      if (!k) return;
      k.regras.obs = el.value;
      touchCamp(k);
    });
  });
  $$('[data-list]', box).forEach(function (el) {
    el.addEventListener('change', campList);
    if (el.tagName === 'TEXTAREA' || el.type === 'text' || el.type === 'date') el.addEventListener('input', campList);
  });
}
function campField(e) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  const el = e.target;
  const f = el.getAttribute('data-cf');
  if (!f) return;
  k[f] = el.value;
  touchCamp(k);
  if (f === 'name') {
    const h1 = $('#v-camp .sheet-head h1');
    if (h1) h1.textContent = el.value || '';
  }
  if (f === 'status') {
    const tag = $('#v-camp .sheet-head .tag.red');
    if (tag) tag.textContent = el.value;
  }
}
function campList(e) {
  const k = getCamp(CUR.camp);
  if (!k) return;
  const el = e.target;
  const list = el.getAttribute('data-list');
  const lid = el.getAttribute('data-lid');
  const key = el.getAttribute('data-k');
  if (!list || !lid || !key) return;
  const item = (k[list] || []).filter(function (i) { return i.id === lid; })[0];
  if (!item) return;
  if (el.type === 'checkbox') item[key] = !!el.checked;
  else if (el.type === 'number') item[key] = Number(el.value) || 0;
  else item[key] = el.value;
  touchCamp(k);
  if (key === 'feito') renderCampBody();
}

/* =========================================================
   FERRAMENTAS DE MESA
   ========================================================= */
function tools() {
  if (!DB.meta.tools) DB.meta.tools = { dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 };
  return DB.meta.tools;
}

function renderTools() {
  const t = tools();
  const init = (t.init || []).slice().sort(function (a, b) { return b.v - a.v; });
  $('#v-tools').innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Apoio à sessão</div><h1>Ferramentas</h1>
      <div class="sub">Dados, iniciativa, nomes, cronômetro e anotações rápidas.</div></div>
  </div>
  <div class="grid g2">
    <div class="panel">
      <h2>Rolagem de dados</h2>
      <div class="row" style="gap:10px;align-items:flex-end;flex-wrap:wrap">
        <div class="field" style="width:110px"><label for="dQtd">Quantidade</label><input id="dQtd" type="number" min="1" max="30" value="1"></div>
        <div class="field" style="width:110px"><label for="dFace">Faces</label><select id="dFace">
          <option>4</option><option>6</option><option>8</option><option>10</option><option>12</option><option selected>20</option><option>100</option>
        </select></div>
        <div class="field" style="width:120px"><label for="dBonus">Bônus / penalidade</label><input id="dBonus" type="number" value="0"></div>
        <button class="btn primary" data-kan-action="dice-roll">Rolar dados</button>
      </div>
      <div class="dice-out" id="diceOut">O resultado aparecerá aqui.</div>
    </div>
    <div class="panel">
      <h2>Iniciativa da mesa</h2>
      <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap">
        <div class="field" style="flex:1;min-width:150px"><label for="iName">Nome</label><input id="iName" placeholder="Agente, NPC, criatura"></div>
        <div class="field" style="width:90px"><label for="iVal">Iniciativa</label><input id="iVal" type="number" value="0"></div>
        <button class="btn primary" data-kan-action="initiative-add">Adicionar</button>
      </div>
      <div class="divider"></div>
      ${init.length ? init.map(function (r, i) {
        return `<div class="init-row ${i === 0 ? 'first' : ''}"><b>${i + 1}.</b><span style="flex:1">${esc(r.nome)}</span><b>${r.v}</b>
          <button class="btn sm ghost" data-kan-action="initiative-delete" data-kan-id="${esc(r.id)}" aria-label="Remover">×</button></div>`;
      }).join('') : `<p class="hint">Ninguém na ordem ainda.</p>`}
      <div class="row" style="gap:8px;margin-top:10px">
        <button class="btn sm" data-kan-action="initiative-roll">Rolar 1d20 para todos</button>
        <button class="btn sm ghost" data-kan-action="initiative-clear">Limpar</button>
      </div>
    </div>
    <div class="panel">
      <h2>Cronômetro da mesa</h2>
      <div class="clock" id="clock">00:00</div>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">
        <button class="btn primary" id="clockBtn" data-kan-action="clock-toggle">Iniciar</button>
        <button class="btn ghost" data-kan-action="clock-reset">Zerar</button>
      </div>
      <div class="divider"></div>
      <h3>Gerador de nomes</h3>
      <p class="hint">Nomes de NPCs para investigação e horror.</p>
      <button class="btn" data-kan-action="names-open">Gerar 5 nomes</button>
    </div>
    <div class="panel">
      <h2>Anotações rápidas</h2>
      <p class="hint">Salvas neste navegador. ${DB.meta.tools.notesAt ? 'Última edição: ' + fmtDate(DB.meta.tools.notesAt) : ''}</p>
      <div class="field" style="margin-top:10px"><textarea id="quickNotes" rows="12" placeholder="Pistas, nomes, valores...">${esc(DB.meta.tools.notes || '')}</textarea></div>
      <div class="row" style="gap:8px;margin-top:10px">
        <button class="btn primary" data-kan-action="notes-save">Salvar anotações</button>
        <button class="btn ghost" data-kan-action="notes-clear">Limpar</button>
      </div>
    </div>
  </div>`;
  updateClock();
}

function rollDice() {
  const q = clamp(parseInt(($('#dQtd') || {}).value, 10) || 1, 1, 30);
  const f = parseInt(($('#dFace') || {}).value, 10) || 20;
  const b = parseInt(($('#dBonus') || {}).value, 10) || 0;
  const rolls = [];
  let sum = 0;
  for (let i = 0; i < q; i++) { const r = Math.floor(Math.random() * f) + 1; rolls.push(r); sum += r; }
  const total = sum + b;
  const out = $('#diceOut');
  if (out) {
    out.innerHTML = `<div class="dice-total">${total}</div>
      <div style="margin-top:6px">${q}d${f}${b ? (b > 0 ? ' + ' + b : ' - ' + Math.abs(b)) : ''}</div>
      <div class="mono" style="margin-top:6px;color:var(--txt2)">[${rolls.join(', ')}]</div>`;
    out.className = 'dice-out';
  }
  markDirty();
  const camp=getCamp(CUR.camp);
  if(camp)recordCampRoll(camp.id,{expression:q+'d'+f+(b?(b>0?'+':'')+b:''),result:total,dice:rolls,details:'Rolagem pela aba Ferramentas'});
}
function addInit() {
  const n = (($('#iName') || {}).value || '').trim();
  const v = parseInt(($('#iVal') || {}).value, 10) || 0;
  if (!n) { toast('Diga o nome de quem entra na ordem.', true); return; }
  tools().init.push({ id: uid(), nome: n, v: v });
  markDirty();
  renderTools();
}
function delInit(id) {
  const t = tools();
  t.init = t.init.filter(function (r) { return r.id !== id; });
  markDirty();
  renderTools();
}
function clearInit() {
  tools().init = [];
  markDirty();
  renderTools();
  toast('Ordem de iniciativa limpa.');
}
function rollInit() {
  const t = tools();
  if (!t.init.length) { toast('Adicione alguém primeiro.', true); return; }
  t.init.forEach(function (r) { r.v = Math.floor(Math.random() * 20) + 1; });
  markDirty();
  renderTools();
  toast('Iniciativa rolada para todos.');
}

function fmtClock(s) {
  const m = Math.floor(s / 60), r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}
function updateClock() {
  const el = $('#clock'), btn = $('#clockBtn');
  if (el) el.textContent = fmtClock(TIMER.sec);
  if (btn) btn.textContent = TIMER.run ? 'Pausar' : 'Iniciar';
}
function toggleClock() {
  if (TIMER.run) {
    clearInterval(TIMER.iv);
    TIMER.run = false;
    TIMER.iv = null;
  } else {
    TIMER.run = true;
    TIMER.iv = setInterval(function () { TIMER.sec++; updateClock(); }, 1000);
  }
  updateClock();
}
function resetClock() {
  clearInterval(TIMER.iv);
  TIMER.run = false; TIMER.iv = null; TIMER.sec = 0;
  updateClock();
}

function gerarNomesModal() {
  const list = [];
  for (let i = 0; i < 5; i++) {
    const fem = Math.random() < 0.5;
    const n = fem ? NOMES_F[Math.floor(Math.random() * NOMES_F.length)] : NOMES_M[Math.floor(Math.random() * NOMES_M.length)];
    const s = SOBRENOMES[Math.floor(Math.random() * SOBRENOMES.length)];
    list.push(n + ' ' + s);
  }
  openModal(`<h2>Nomes de NPCs</h2>
    <div class="msub">Clique em um nome para copiar.</div>
    ${list.map(function (n) { return `<div class="list-item"><div class="li-body"><b>${esc(n)}</b></div>
      <button class="btn sm" data-kan-action="copy-text" data-kan-text="${esc(n)}">Copiar</button></div>`; }).join('')}
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Fechar</button>
      <button class="btn primary" data-kan-action="names-open">Gerar outros</button></div>`);
}
function copyText(txt) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt);
      toast('Copiado: ' + txt);
      return;
    }
  } catch (e) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
    toast('Copiado: ' + txt);
  } catch (e) { toast('Não foi possível copiar.', true); }
}
function saveQuickNotes() {
  const el = $('#quickNotes');
  const t = tools();
  t.notes = el ? el.value : '';
  t.notesAt = Date.now();
  markDirty();
  toast('Anotações salvas.');
}
function clearQuickNotes() {
  const el = $('#quickNotes');
  if (el) el.value = '';
  const t = tools();
  t.notes = ''; t.notesAt = Date.now();
  markDirty();
  toast('Anotações limpas.');
}

/* =========================================================
   DADOS / BACKUP
   ========================================================= */
function renderData() {
  const size = storeSize();
  $('#v-data').innerHTML = `
  <div class="page-head">
    <div><div class="eyebrow">Arquivo local</div><h1>Dados</h1>
      <div class="sub">Tudo fica neste navegador. Faça backups com frequência.</div></div>
  </div>
  <div class="grid g2">
    <div class="panel">
      <h2>Backup completo</h2>
      <p class="hint">Baixa um arquivo .json com todas as fichas, campanhas e ferramentas. Guarde no Drive ou mande no grupo da mesa.</p>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn primary" data-kan-action="data-export-all">Exportar backup</button>
        <label class="file-btn btn">Importar backup<input type="file" accept=".json,application/json" data-kan-change="import-all"></label>
      </div>
      <div class="divider"></div>
      <div class="stat-row" style="margin:0">
        <div class="stat"><b>${DB.chars.length}</b><span>Personagens</span></div>
        <div class="stat"><b>${DB.camps.length}</b><span>Campanhas</span></div>
      </div>
    </div>
    <div class="panel">
      <h2>Fichas e impressão</h2>
      <p class="hint">Exporte uma ficha só para passar a um amigo, ou imprima para levar para a mesa.</p>
      <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap">
        <button class="btn" data-kan-action="data-export-char">Exportar uma ficha</button>
        <button class="btn" data-kan-action="data-print-current">Imprimir ficha aberta</button>
      </div>
      <div class="divider"></div>
      <h2 style="color:var(--red2)">Zona de risco</h2>
      <p class="hint">Apaga tudo deste navegador. Não há como desfazer sem um backup.</p>
      <button class="btn danger" style="margin-top:10px" data-kan-action="data-wipe-open">Apagar todos os dados</button>
    </div>
  </div>
  <div class="panel">
    <h2>Sobre o K.A.N</h2>
    <p class="hint">Ferramenta de fã, independente e não oficial, sem vínculo com os criadores ou titulares de Ordem Paranormal. Não substitui o livro de regras: os valores de PV, PE, SAN e Defesa são editáveis e devem ser conferidos com o material da sua mesa.</p>
    <p class="hint">Versão 1.0 · arquivo único, funciona offline · tema escuro, elementos e controle do mestre.</p>
  </div>`;
}

function download(name, text, type) {
  try {
    const blob = new Blob([text], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
    return true;
  } catch (e) {
    toast('Não foi possível baixar o arquivo.', true);
    return false;
  }
}
function stamp() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function exportAll() {
  const payload = { app: 'kamsamida', v: 1, exported: new Date().toISOString(), chars: DB.chars, camps: DB.camps, meta: DB.meta };
  if (download('kamsamida-backup-' + stamp() + '.json', JSON.stringify(payload, null, 2))) toast('Backup exportado.');
}
function importAll(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) { toast('O backup precisa ter até 8 MB.', true); input.value=''; return; }
  const reader = new FileReader();
  reader.onload = function () {
    let d = null;
    try { d = kanCleanImportedData(JSON.parse(String(reader.result))); } catch (e) { d = null; }
    if (!d || (!Array.isArray(d.chars) && !Array.isArray(d.camps)) || (d.chars||[]).length>500 || (d.camps||[]).length>200 || !(d.chars||[]).every(x=>x&&typeof x==='object'&&!Array.isArray(x)) || !(d.camps||[]).every(x=>x&&typeof x==='object'&&!Array.isArray(x))) {
      toast('Arquivo inválido: não parece um backup do K.A.N', true);
      input.value = '';
      return;
    }
    const nc = (d.chars || []).length, nk = (d.camps || []).length;
    openModal(`<h2>Importar backup</h2>
      <div class="msub">O arquivo tem <b>${nc}</b> agente(s) e <b>${nk}</b> campanha(s).</div>
      <p class="hint">Escolha como importar. "Mesclar" mantém o que já existe e adiciona o que vier do arquivo.</p>
      <div class="mfoot">
        <button class="btn ghost" data-kan-action="modal-close">Cancelar</button>
        <button class="btn" data-kan-action="data-import-merge">Mesclar</button>
        <button class="btn danger" data-kan-action="data-import-replace">Substituir tudo</button>
      </div>`);
    window.__pendingImport = d;
    input.value = '';
  };
  reader.onerror = function () {
    toast('Não foi possível ler o arquivo de backup.', true);
    input.value = '';
  };
  try { reader.readAsText(file); }
  catch (_) {
    toast('Não foi possível abrir o arquivo de backup.', true);
    input.value = '';
  }
}
function doImport(mode) {
  const d = window.__pendingImport;
  if (!d) { closeModal(); return; }
  if (mode === 'replace') {
    DB.chars = (d.chars || []).map(normChar);
    DB.camps = (d.camps || []).map(normCamp);
    if (d.meta && d.meta.tools) DB.meta.tools = Object.assign({ dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 }, d.meta.tools);
  } else {
    const charIds = {};
    DB.chars.forEach(function (c) { charIds[c.id] = true; });
    const importedCampaigns = kanResolveImportedCampaignIds(DB.camps, (d.camps || []).map(normCamp));
    importedCampaigns.campaigns.forEach(function (k) { DB.camps.push(k); });
    (d.chars || []).map(normChar).forEach(function (c) {
      if (charIds[c.id]) c.id = uid();
      charIds[c.id] = true;
      if (c.campId && importedCampaigns.idMap[c.campId]) c.campId = importedCampaigns.idMap[c.campId];
      if (c.campId && !getCamp(c.campId)) c.campId = null;
      DB.chars.push(c);
    });
  }
  window.__pendingImport = null;
  save();
  closeModal();
  toast('Backup importado.');
  go('home');
}
function exportCharModal() {
  if (!DB.chars.length) { toast('Nenhum agente para exportar.', true); return; }
  openModal(`<h2>Exportar ficha</h2>
    <div class="msub">Escolha o agente. O arquivo .json pode ser importado por outra pessoa.</div>
    <div class="field"><label for="exChar">Agente</label><select id="exChar">
      ${DB.chars.map(function (c) { return `<option value="${esc(c.id)}">${esc(c.name)}</option>`; }).join('')}
    </select></div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button>
      <button class="btn primary" data-kan-action="data-export-char-confirm">Baixar ficha</button></div>`);
}
function doExportChar() {
  const sel = $('#exChar');
  const c = sel ? getChar(sel.value) : null;
  if (!c) { toast('Escolha um agente.', true); return; }
  const payload = { app: 'kamsamida', kind: 'char', v: 1, chars: [c], camps: [] };
  const nome = (c.name || 'agente').replace(/[^\wÀ-ÿ\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase();
  if (download('kamsamida-' + nome + '.json', JSON.stringify(payload, null, 2))) {
    closeModal();
    toast('Ficha exportada.');
  }
}
function wipeAll() {
  openModal(`<h2>Apagar todos os dados</h2>
    <div class="msub">Todas as fichas, campanhas e anotações deste navegador serão apagadas. Isso não pode ser desfeito.</div>
    <p class="hint warn">Se você ainda não exportou um backup, cancele e faça isso primeiro.</p>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Cancelar</button>
      <button class="btn danger" data-kan-action="data-wipe-confirm">Continuar</button></div>`);
}
function wipeConfirm() {
  openModal(`<h2>Tem certeza?</h2>
    <div class="msub">Última confirmação: apagar tudo agora.</div>
    <div class="mfoot"><button class="btn ghost" data-kan-action="modal-close">Não, cancelar</button>
      <button class="btn danger" data-kan-action="data-wipe-confirmed">Sim, apagar tudo</button></div>`);
}
function doWipe() {
  DB = { chars: [], camps: [], meta: { v: 1, tools: { dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 } } };
  try { localStorage.removeItem(KEY); } catch (e) {}
  closeModal();
  toast('Todos os dados foram apagados.');
  go('home');
}

/* =========================================================
   BUSCA GLOBAL
   ========================================================= */
function searchOpen() {
  openModal(`<h2>Busca global</h2>
    <div class="msub">Agentes, campanhas, NPCs, sessões e criaturas.</div>
    <div class="field"><label for="gq">O que você procura?</label>
      <input id="gq" placeholder="Ex.: Helena, cultista, sessão 3" autocomplete="off"></div>
    <div id="gres" style="margin-top:12px"></div>`);
  const inp = $('#gq');
  if (inp) {
    inp.addEventListener('input', function () { globalSearch(inp.value); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 60);
  }
  globalSearch('');
}
function globalSearch(q) {
  const box = $('#gres');
  if (!box) return;
  const s = String(q || '').toLowerCase().trim();
  const hits = [];
  DB.chars.forEach(function (c) {
    const hay = [c.name, c.player, c.classe, c.trilha, c.origem, c.elemento, c.aparencia].join(' ').toLowerCase();
    if (!s || hay.indexOf(s) >= 0) hits.push({ t: c.name, sub: 'Agente · ' + c.classe + ' · NEX ' + c.nex + '%', kind: 'char', id: c.id });
  });
  DB.camps.forEach(function (k) {
    const hay = [k.name, k.mestre, k.sinopse, k.status].join(' ').toLowerCase();
    if (!s || hay.indexOf(s) >= 0) hits.push({ t: k.name, sub: 'Campanha · ' + k.status, kind: 'camp', id: k.id });
    (k.npcs || []).forEach(function (n) {
      const h2 = [n.nome, n.papel, n.desc].join(' ').toLowerCase();
      if (s && h2.indexOf(s) >= 0) hits.push({ t: n.nome, sub: 'NPC em ' + k.name, kind: 'camp', id: k.id });
    });
    (k.sessoes || []).forEach(function (x) {
      const h3 = [x.titulo, x.resumo, 'sessão ' + x.num].join(' ').toLowerCase();
      if (s && h3.indexOf(s) >= 0) hits.push({ t: 'Sessão ' + x.num + ': ' + (x.titulo || ''), sub: k.name, kind: 'camp', id: k.id });
    });
    (k.bestiario || []).forEach(function (b) {
      const h4 = [b.nome, b.desc].join(' ').toLowerCase();
      if (s && h4.indexOf(s) >= 0) hits.push({ t: b.nome, sub: 'Criatura em ' + k.name, kind: 'camp', id: k.id });
    });
  });
  const list = hits.slice(0, 25);
  box.innerHTML = list.length ? list.map(function (h) {
    return `<div class="list-item" style="cursor:pointer" data-kan-action="search-result-open" data-kan-kind="${h.kind}" data-kan-id="${esc(h.id)}">
      <div class="li-body"><b>${esc(h.t)}</b><div class="li-sub">${esc(h.sub)}</div></div></div>`;
  }).join('') : `<p class="hint">${s ? 'Nada encontrado.' : 'Digite para buscar.'}</p>`;
}

/* =========================================================
   IMPRESSÃO
   ========================================================= */
function printCurrent() {
  if (CUR.char && getChar(CUR.char)) { printSheet(CUR.char); return; }
  if (CUR.camp && getCamp(CUR.camp)) { printCamp(CUR.camp); return; }
  toast('Abra uma ficha ou campanha para imprimir.', true);
}
function printSheet(id) {
  const c = getChar(id);
  if (!c) return;
  const camp = c.campId ? getCamp(c.campId) : null;
  const per = PERICIAS.map(function (p) {
    const s = c.pericias[p[0]] || { treino: false, bonus: 0 };
    return `<tr><td>${esc(p[2] || p[0])}</td><td>${ATTR_ABBR[p[1]] || ''}</td>
      <td>${s.treino ? 'OK' : '—'}</td><td>${sign(s.bonus)}</td><td><b>${sign(skillTotal(c, p[0], p[1]))}</b></td></tr>`;
  }).join('');
  const inv = (c.inv || []).map(function (i) { return `<tr><td>${esc(i.nome)}</td><td>${i.qtd}</td><td>${esc(i.cat)}</td><td>${esc(i.desc)}</td></tr>`; }).join('');
  const rit = (c.rit || []).map(function (r) { return `<tr><td>${esc(r.nome)}</td><td>${esc(r.tipo)}</td><td>${esc(r.elemento)}</td><td>${r.pe}</td><td>${esc(r.desc)}</td></tr>`; }).join('');
  const hab = (c.hab || []).map(function (h) { return `<tr><td>${esc(h.nome)}</td><td>${esc(h.desc)}</td></tr>`; }).join('');
  const wrap = $('#printWrap');
  wrap.innerHTML = `
    <div class="panel">
      <h1>${esc(c.name)}</h1>
      <p>${esc(c.classe)} · NEX ${clamp(Number(c.nex)||0,0,99)}% · ${esc(c.origem)}${c.elemento !== 'Nenhum' ? ' · ' + esc(c.elemento) : ''}${camp ? ' · ' + esc(camp.name) : ''}</p>
      <p>Jogador: ${esc(c.player || '—')} · Trilha: ${esc(c.trilha || '—')} · Patente: ${esc(c.patente || '—')} · Idade: ${esc(c.idade || '—')}</p>
      ${c.aparencia ? `<p>Aparência: ${esc(c.aparencia)}</p>` : ''}
    </div>
    <div class="panel">
      <h2>Recursos</h2>
      <p>PV ${c.res.pv}/${c.res.pvMax} · PE ${c.res.pe}/${c.res.peMax} · SAN ${c.res.san}/${c.res.sanMax} · Determinação ${c.res.det}/${c.res.detMax}</p>
      <p>Defesa ${c.res.defesa} · Deslocamento ${c.res.desloc} m ${c.condicoes ? '· Condições: ' + esc(c.condicoes) : ''}</p>
      <h2>Atributos</h2>
      <p>${ATTRS.map(function (a) { return ATTR_ABBR[a[0]] + ' ' + c.attrs[a[0]]; }).join(' · ')}</p>
    </div>
    <div class="panel">
      <h2>Perícias</h2>
      <table class="tbl"><thead><tr><th>Perícia</th><th>Attr</th><th>Treino</th><th>Bônus</th><th>Total</th></tr></thead><tbody>${per}</tbody></table>
    </div>
    <div class="panel">
      <h2>Inventário</h2>
      ${inv ? `<table class="tbl"><thead><tr><th>Item</th><th>Qtd</th><th>Categoria</th><th>Descrição</th></tr></thead><tbody>${inv}</tbody></table>` : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>Rituais e habilidades</h2>
      ${rit ? `<table class="tbl"><thead><tr><th>Nome</th><th>Tipo</th><th>Elemento</th><th>PE</th><th>Descrição</th></tr></thead><tbody>${rit}</tbody></table>` : '<p>—</p>'}
      ${hab ? `<table class="tbl"><thead><tr><th>Habilidade do elemento</th><th>Efeito</th></tr></thead><tbody>${hab}</tbody></table>` : ''}
    </div>
    <div class="panel">
      <h2>História e anotações</h2>
      <p>${esc(c.historia || '—')}</p>
      ${c.notas ? `<p>${esc(c.notas)}</p>` : ''}
    </div>`;
  window.print();
}
function printCamp(id) {
  const k = getCamp(id);
  if (!k) return;
  const elenco = DB.chars.filter(function (c) { return c.campId === k.id; });
  const wrap = $('#printWrap');
  wrap.innerHTML = `
    <div class="panel">
      <h1>${esc(k.name)}</h1>
      <p>Mestre: ${esc(k.mestre || '—')} · ${esc(k.sistema)} · ${esc(k.status)}</p>
      ${k.sinopse ? `<p>${esc(k.sinopse)}</p>` : ''}
    </div>
    <div class="panel">
      <h2>Agentes</h2>
      ${elenco.length ? elenco.map(function (c) { return `<p><b>${esc(c.name)}</b> — ${esc(c.classe)}, NEX ${clamp(Number(c.nex)||0,0,99)}%</p>`; }).join('') : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>Sessões</h2>
      ${(k.sessoes || []).length ? (k.sessoes || []).slice().sort(function (a, b) { return a.num - b.num; }).map(function (s) {
        return `<p><b>#${Number(s.num)||1} ${esc(s.titulo)}</b> ${esc(s.data)}<br>${esc(s.resumo)}</p>`;
      }).join('') : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>NPCs</h2>
      ${(k.npcs || []).length ? k.npcs.map(function (n) { return `<p><b>${esc(n.nome)}</b> — ${esc(n.papel)}<br>${esc(n.desc)}</p>`; }).join('') : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>Objetivos</h2>
      ${(k.objetivos || []).length ? k.objetivos.map(function (o) { return `<p>${o.feito ? 'OK' : 'Pendente'} <b>${esc(o.txt)}</b> — ${esc(o.desc)}</p>`; }).join('') : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>Bestiário</h2>
      ${(k.bestiario || []).length ? k.bestiario.map(function (b) { return `<p><b>${esc(b.nome)}</b> — VD ${esc(b.vd)}, PV ${esc(b.pv)}, Defesa ${esc(b.def)}<br>${esc(b.desc)}</p>`; }).join('') : '<p>—</p>'}
    </div>
    <div class="panel">
      <h2>Notas do mestre</h2>
      <p>${esc(k.notas || '—')}</p>
    </div>`;
  window.print();
}


/* =========================================================
   MESA 2D COLABORATIVA (WebRTC via PeerJS)
   ========================================================= */
let BOARD = { activeSceneId:null, keepRequestedScene:false, mode:'virtual', panMode:false, cameraDrag:null, drawing:false, ruler:false, rulerStart:null, rulerMeasurement:null, activePath:null, dragging:null, draggingObject:null, selectedToken:null, dragFrame:0, pendingDrag:null, recentTokenPositions:new Map(), expiryTimers:new Set(), animatedDice:new Set() };
function boardCamp(){return CUR.camp ? getCamp(CUR.camp) : null;}
function boardNormalizeSize(b){if(!b)return b;const cell=Math.max(10,Math.min(200,Number(b.gridSize)||50));b.gridSize=cell;b.largura=cell*100;b.altura=cell*100;return b;}
function boardData(k=boardCamp()){if(!k)return null;if(BOARD.activeSceneId){const scene=(k.cenas||[]).find(x=>String(x.id)===String(BOARD.activeSceneId));if(!scene)return null;scene.mesa2d=Object.assign({mapa:scene.imagem||'',tokens:[],objetos:[],desenhos:[],dadosRolados:[],grid:true,gridSize:50,metersPerCell:1.5,mapFit:'contain',zoom:1,fog:false,fogMask:'',combat:{round:1,turn:0,entries:[]},chatMessages:[],largura:5000,altura:5000},scene.mesa2d||{});if(!Array.isArray(scene.mesa2d.tokens))scene.mesa2d.tokens=[];if(!Array.isArray(scene.mesa2d.objetos))scene.mesa2d.objetos=[];if(!Array.isArray(scene.mesa2d.desenhos))scene.mesa2d.desenhos=[];if(!Array.isArray(scene.mesa2d.dadosRolados))scene.mesa2d.dadosRolados=[];return boardNormalizeSize(scene.mesa2d);}k.mesa2d=Object.assign({mapa:'',tokens:[],objetos:[],desenhos:[],dadosRolados:[],grid:true,gridSize:50,metersPerCell:1.5,mapFit:'contain',zoom:1,fog:false,fogMask:'',combat:{round:1,turn:0,entries:[]},chatMessages:[],largura:5000,altura:5000},k.mesa2d||{});k.mesa2d.combat=Object.assign({round:1,turn:0,entries:[]},k.mesa2d.combat||{});if(!Array.isArray(k.mesa2d.chatMessages))k.mesa2d.chatMessages=[];return boardNormalizeSize(k.mesa2d);}

/* ---------- FERRAMENTAS AVANÇADAS DA MESA VIRTUAL ---------- */
let BOARD_FOG_MODE='reveal',BOARD_FOG_POINTER=null;
function boardIsMaster(){const k=boardCamp();if(!k)return false;if(k.ownerId!=null&&k.ownerId!=='')return !!KMS_CURRENT_USER&&String(k.ownerId)===String(KMS_CURRENT_USER.id);return true;}
function boardTogglePanel(name){const allowed=['combat','chat','library','options','resources','extensions'];if(!allowed.includes(name))return;const target=$('#board'+name.charAt(0).toUpperCase()+name.slice(1)+'Panel');if(!target)return;const opening=target.hidden;allowed.forEach(n=>{const el=$('#board'+n.charAt(0).toUpperCase()+n.slice(1)+'Panel');if(el)el.hidden=true;});target.hidden=!opening;if(!opening)return;if(name==='combat')boardRenderCombat();if(name==='chat'){boardRenderChat();const log=$('#boardChatLog');if(log)log.scrollTop=log.scrollHeight;}if(name==='library')boardRenderLibrary();if(name==='options')boardRenderOptions();if(name==='resources')boardRenderResources();if(name==='extensions')boardRenderExtensions();}
function boardRenderFog(){
 const b=boardData(),canvas=$('#boardFogCanvas');if(!b||!canvas)return;
 const master=boardIsMaster();
 canvas.style.display=b.fog?'block':'none';
 canvas.style.pointerEvents='none';
 canvas.style.opacity=master?'0.14':'1';
 const w=Math.max(1,Number(b.largura)||1100),h=Math.max(1,Number(b.altura)||720);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;canvas.dataset.mask='__unset__';canvas.dataset.baseFog='';}
 const ctx=canvas.getContext('2d'),src=b.fogMask||'';
 if(canvas.dataset.mask!==src||(b.fog&&!src&&canvas.dataset.baseFog!=='yes')){
  ctx.clearRect(0,0,w,h);
  if(src){const img=new Image();img.onload=()=>{ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);canvas.dataset.mask=src;canvas.dataset.baseFog='yes';};img.src=src;}
  else if(b.fog){ctx.fillStyle='rgba(0,0,0,1)';ctx.fillRect(0,0,w,h);canvas.dataset.mask='';canvas.dataset.baseFog='yes';}
  else{canvas.dataset.mask='';canvas.dataset.baseFog='';}
 }
 const btn=$('#boardFogBtn');
 if(btn){btn.style.display='';btn.disabled=false;btn.textContent='Névoa';btn.classList.toggle('primary',!!b.fog);btn.setAttribute('aria-pressed',b.fog?'true':'false');btn.dataset.tooltip='Névoa: ativar ou desativar';}
}
function boardToggleFog(){
  const b=boardData();if(!b)return;
  b.fog=!b.fog;
  boardSave();
  boardRenderFog();
  const btn=$('#boardFogBtn');
  if(btn){btn.classList.toggle('primary',!!b.fog);btn.setAttribute('aria-pressed',b.fog?'true':'false');}
  toast(b.fog?'Névoa ativada.':'Névoa desativada.');
}
function boardEditTokenMeta(id){const b=boardData(),t=(b.tokens||[]).find(x=>x.id===id);if(!t)return;const s=prompt('Condição ou estado visual do token (ex.: Ferido, Caído). Vazio remove:',t.statusLabel||'');if(s===null)return;const pv=prompt('PV atual (vazio remove a barra de vida):',t.pvMax>0?String(t.pv):'');if(pv===null)return;if(pv.trim()===''){delete t.pv;delete t.pvMax;}else{const max=prompt('PV máximo:',String(t.pvMax||Math.max(1,Number(pv)||1)));if(max===null)return;const m=Number(max),v=Number(pv);if(!Number.isFinite(m)||m<=0||!Number.isFinite(v))return toast('Valores de PV inválidos.',true);t.pvMax=m;t.pv=Math.max(0,Math.min(m,v));}t.statusLabel=s.trim().slice(0,28);if(!t.statusLabel)delete t.statusLabel;boardSave();boardRender();}
function boardCombat(){const b=boardData();if(!b)return null;b.combat=Object.assign({round:1,turn:0,entries:[]},b.combat||{});if(!Array.isArray(b.combat.entries))b.combat.entries=[];return b.combat;}
function boardRenderCombat(){const p=$('#boardCombatPanel');if(!p||p.hidden)return;const k=boardCamp(),c=boardCombat();if(!k||!c)return;const linked=DB.chars.filter(x=>x.campId===k.id);p.innerHTML='<div class="row" style="justify-content:space-between"><h3>Combate e iniciativa</h3><button class="btn sm" data-kan-action="board-panel-combat">Fechar</button></div><span class="tag">Rodada '+(Number(c.round)||1)+'</span> <span class="tag">Participantes: '+c.entries.length+'</span><div class="field"><label>Agente</label><select id="boardCombatAgent"><option value="">Escolha um agente</option>'+linked.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select></div><button class="btn sm" data-kan-action="board-combat-add-agent">＋ Agente</button><button class="btn sm" data-kan-action="board-combat-add-npc">＋ NPC/inimigo</button><button class="btn sm primary" data-kan-action="board-combat-roll-all">Rolar iniciativa</button><button class="btn sm primary" data-kan-action="board-combat-next">Próximo turno</button><button class="btn sm" data-kan-action="board-combat-reset">Limpar combate</button><div class="divider"></div>'+(c.entries.length?c.entries.map((e,i)=>'<div class="board-combat-row '+(i===Number(c.turn)?'active':'')+'"><b>'+esc(e.name)+'</b> · Iniciativa '+(Number(e.init)||0)+'<br><small>'+esc(e.kind||'Participante')+(e.hp!==null&&e.hp!==undefined?' · PV '+e.hp+'/'+(e.maxHp||e.hp):'')+'</small><br><button class="btn sm" data-kan-action="board-combat-edit" data-kan-index="'+i+'">Editar PV</button><button class="btn sm danger" data-kan-action="board-combat-remove" data-kan-index="'+i+'">Remover</button></div>').join(''):'<p class="hint">Adicione participantes para organizar o combate.</p>');}
function boardRenderChat(){const p=$('#boardChatPanel');if(!p||p.hidden)return;const b=boardData();if(!b)return;const msgs=Array.isArray(b.chatMessages)?b.chatMessages:[];p.innerHTML='<div class="row" style="justify-content:space-between"><h3>Chat da mesa</h3><button class="btn sm" data-kan-action="board-panel-chat">Fechar</button></div><div class="board-chat-log" id="boardChatLog">'+(msgs.length?msgs.map(m=>'<div class="board-chat-msg"><b>'+esc(m.name||'Jogador')+'</b> <small>'+new Date(m.at||Date.now()).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(m.text||'')+'</div></div>').join(''):'<p class="hint">Nenhuma mensagem ainda.</p>')+'</div><form class="board-chat-form" ><input id="boardChatInput" maxlength="1000" placeholder="Escreva uma mensagem…"><button class="btn sm primary" type="submit">Enviar</button></form>';const log=$('#boardChatLog');if(log)log.scrollTop=log.scrollHeight;}
function boardRenderLibrary(){const p=$('#boardLibraryPanel');if(!p||p.hidden)return;const k=boardCamp();if(!k)return;const a=Array.isArray(k.homebrew)?k.homebrew:[];p.innerHTML='<div class="row" style="justify-content:space-between"><h3>▤ Biblioteca da campanha</h3><button class="btn sm" data-kan-action="board-panel-library">Fechar</button></div><p class="hint">Conteúdos Homebrew disponíveis durante a sessão.</p><button class="btn sm primary" data-kan-action="board-homebrew-add">＋ Criar conteúdo</button><div class="divider"></div>'+(a.length?a.map(x=>'<div class="board-library-item"><b>'+esc(x.nome||'Sem título')+'</b> · '+esc(x.tipo||'Conteúdo')+'<p>'+esc(x.descricao||'')+'</p><button class="btn sm" data-kan-action="board-homebrew-edit" data-kan-id="'+esc(x.id)+'">Editar</button></div>').join(''):'<p class="hint">Ainda não há conteúdos Homebrew nesta campanha.</p>');}
function boardCombatAddAgent(){const k=boardCamp(),c=boardCombat(),s=$('#boardCombatAgent'),a=s&&DB.chars.find(x=>x.id===s.value);if(!k||!c||!a)return;if(c.entries.some(x=>x.agentId===a.id))return toast('Agente já adicionado.',true);c.entries.push({id:uid(),agentId:a.id,name:a.name,kind:'Agente',init:0,hp:Number(a.res.pv)||null,maxHp:Number(a.res.pvMax)||null});boardSave();boardRenderCombat();}
function boardCombatAddNPC(){const c=boardCombat();if(!c)return;const n=prompt('Nome do NPC ou inimigo:','Criatura');if(n===null||!n.trim())return;const v=prompt('Bônus de iniciativa:','0');if(v===null)return;const bonus=Number(v);if(!Number.isFinite(bonus))return toast('Bônus inválido.',true);const h=prompt('PV máximo (opcional):','');if(h===null)return;const hp=h.trim()===''?null:Number(h);if(hp!==null&&(!Number.isFinite(hp)||hp<0))return toast('PV inválidos.',true);c.entries.push({id:uid(),name:n.trim().slice(0,60),kind:'NPC/inimigo',bonus,init:bonus,hp,maxHp:hp});boardSave();boardRenderCombat();}
function boardCombatRollAll(){const c=boardCombat();if(!c||!c.entries.length)return toast('Adicione participantes primeiro.',true);c.entries.forEach(e=>{let b=Number(e.bonus)||0;if(e.agentId){const a=DB.chars.find(x=>x.id===e.agentId);if(a)b=Number(a.attrs.agi)||0;}e.init=1+Math.floor(Math.random()*20)+b;});c.entries.sort((a,b)=>Number(b.init)-Number(a.init));c.turn=0;c.round=1;boardSave();boardRenderCombat();}
function boardCombatNext(){const c=boardCombat();if(!c||!c.entries.length)return toast('Sem participantes.',true);c.turn=(Number(c.turn)||0)+1;if(c.turn>=c.entries.length){c.turn=0;c.round=(Number(c.round)||1)+1;}boardSave();boardRenderCombat();}
function boardCombatReset(){const c=boardCombat();if(!c||!confirm('Limpar a ordem de combate?'))return;c.entries=[];c.turn=0;c.round=1;boardSave();boardRenderCombat();}
function boardCombatEdit(i){const c=boardCombat(),e=c&&c.entries[i];if(!e)return;const v=prompt('PV atual (vazio remove PV):',e.hp===null?'':String(e.hp));if(v===null)return;if(v.trim()===''){e.hp=null;e.maxHp=null;}else{const n=Number(v);if(!Number.isFinite(n)||n<0)return toast('PV inválidos.',true);e.hp=n;const m=prompt('PV máximo:',String(e.maxHp||n));if(m===null)return;if(!Number.isFinite(Number(m))||Number(m)<0)return toast('PV máximo inválido.',true);e.maxHp=Number(m);}boardSave();boardRenderCombat();}
function boardCombatRemove(i){const c=boardCombat();if(!c)return;c.entries.splice(i,1);c.turn=Math.max(0,Math.min(c.turn,c.entries.length-1));boardSave();boardRenderCombat();}
function boardChatSend(){const input=$('#boardChatInput'),v=(input&&input.value||'').trim(),k=boardCamp();if(!v||!k||!KMS_CURRENT_USER)return;const m=KMS_CURRENT_USER.user_metadata||{},name=String(m.display_name||m.username||(KMS_CURRENT_USER.email||'Jogador').split('@')[0]).slice(0,32),msg={id:uid(),name,text:v.slice(0,1000),at:new Date().toISOString(),userId:KMS_CURRENT_USER.id};const b=boardData(k);b.chatMessages.push(msg);b.chatMessages=b.chatMessages.slice(-150);input.value='';boardSave();if(BOARD_RT_CHANNEL)BOARD_RT_CHANNEL.send({type:'broadcast',event:'board_chat_message',payload:msg}).catch(e=>console.warn(e));boardRenderChat();}
function boardExportPDF(){const k=boardCamp(),b=boardData(k);if(!k||!b)return;const w=window.open('','_blank');if(!w)return toast('Permita abrir uma nova janela para exportar o mapa.',true);const tokens=(b.tokens||[]).map(t=>'<div style="position:absolute;left:'+Number(t.x||50)+'%;top:'+Number(t.y||50)+'%;transform:translate(-50%,-50%);width:'+Math.max(10,Math.min(140,Number(t.tamanho)||54))+'px;height:'+Math.max(10,Math.min(140,Number(t.tamanho)||54))+'px;border-radius:'+(t.formato==='retangular'?'6px':'50%')+';background:'+kanSafeColor(t.cor,'#a61f35')+';border:2px solid #fff;display:flex;align-items:center;justify-content:center;color:white;font:bold 10px Arial;overflow:hidden">'+(t.imagem?'<img src="'+esc(kanSafeImageUrl(t.imagem))+'" style="width:100%;height:100%;object-fit:cover">':esc(t.icone||'●'))+'<span style="position:absolute;top:100%;left:50%;transform:translateX(-50%);color:#111;white-space:nowrap">'+esc(t.nome||'Token')+'</span></div>').join('');const grid=b.grid?'background-image:linear-gradient(#8886 1px,transparent 1px),linear-gradient(90deg,#8886 1px,transparent 1px);background-size:'+(Number(b.gridSize)||50)+'px '+(Number(b.gridSize)||50)+'px;':'';w.document.write('<!doctype html><html lang="pt-br"><meta charset="utf-8"><title>Mapa - '+esc(k.name)+'</title><style>@page{size:landscape;margin:12mm}body{font-family:Arial;color:#111}.map{position:relative;width:100%;height:75vh;border:1px solid #555;background:#eee;overflow:hidden;'+grid+'}.map img.bg{width:100%;height:100%;object-fit:contain}@media print{button{display:none}}</style><h1>'+esc(k.name)+' — Mapa virtual</h1><div class="map">'+(b.mapa?'<img class="bg" src="'+esc(kanSafeImageUrl(b.mapa))+'">':'')+tokens+'</div><p>Exportado pelo K.A.N · Mesa Virtual</p><button type="button" data-kan-action="window-print">Imprimir / Salvar em PDF</button></html>');w.document.close();w.addEventListener('load',function(){setTimeout(function(){w.print();},500);},{once:true});w.document.addEventListener('click',function(event){if(event.target.closest('[data-kan-action="window-print"]'))w.print();});}

function openBoard(sceneId=null){BOARD.mode='virtual';BOARD.activeSceneId=sceneId||null;BOARD.keepRequestedScene=!!sceneId;const heading=$('#boardHeading');if(heading)heading.textContent='K.A.N · MESA VIRTUAL';BOARD.selectedToken=null;BOARD.ruler=false;BOARD.rulerStart=null;BOARD.rulerMeasurement=null;const k=boardCamp(),overlay=$('#boardOverlay');if(!k){toast('Abra uma campanha antes de abrir o mapa virtual.',true);return;}if(!overlay){toast('A janela do mapa não foi carregada. Atualize a página.',true);return;}if(!sceneId)k.mesa2d=Object.assign({mapa:'',tokens:[],objetos:[],desenhos:[],dadosRolados:[],grid:true,gridSize:50,metersPerCell:1.5,mapFit:'contain',zoom:1,fog:false,largura:1100,altura:720},k.mesa2d||{}); const activeData=boardData(k);if(!activeData){toast('Mapa não encontrado.',true);return;}if(!sceneId&&!activeData.objetos)activeData.objetos=[];overlay.classList.add('on');document.body.style.overflow='hidden';boardRender();boardStartRealtime().catch(e=>{console.warn('K.A.N realtime:',e);boardSetStatus('Sincronização online indisponível · '+(e.message||'verifique sua conexão'));});}

function closeBoard(){if(BOARD.drawing)BOARD.drawing=false;if(BOARD_RT_CHANNEL){kmsCloud.removeChannel(BOARD_RT_CHANNEL);BOARD_RT_CHANNEL=null;}BOARD_RT_TRACKED_CAMPAIGN=null;boardRenderPlayers();const overlay=$('#boardOverlay');if(overlay)overlay.classList.remove('on');document.body.style.overflow='';}
function boardRenderTokenControls(b){
  const selected=(b&&b.tokens||[]).find(t=>t.id===BOARD.selectedToken),layer=$('#boardTokenControls'),stage=$('#boardStage');
  if(!layer||!stage)return;
  if(!selected){layer.innerHTML='';return;}
  const token=document.querySelector('#boardTokens .board-token[data-token="'+CSS.escape(selected.id)+'"]');
  if(!token){layer.innerHTML='';return;}
  let toolbar=layer.querySelector('.board-token-toolbar');
  if(!toolbar||toolbar.dataset.tokenToolbarFor!==selected.id){
    layer.innerHTML='<div class="board-token-toolbar" data-token-toolbar-for="'+esc(selected.id)+'"><button type="button" data-size-change="-1" title="Diminuir token" aria-label="Diminuir token">−</button><button type="button" data-size-change="1" title="Aumentar token" aria-label="Aumentar token">+</button><button type="button" data-token-meta title="Editar estado e PV" aria-label="Editar estado e PV">PV</button><button type="button" data-token-remove title="Remover token" aria-label="Remover token">×</button></div>';
    toolbar=layer.querySelector('.board-token-toolbar');
    const id=selected.id;
    toolbar.querySelectorAll('[data-size-change],[data-token-remove],[data-token-meta]').forEach(btn=>{
      btn.onpointerdown=e=>{e.preventDefault();e.stopPropagation();};
      btn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(btn.hasAttribute('data-token-remove'))boardRemoveToken(id);else if(btn.hasAttribute('data-token-meta'))boardEditTokenMeta(id);else boardChangeTokenSize(id,Number(btn.dataset.sizeChange));});
    });
  }
  const tokenRect=token.getBoundingClientRect(),stageRect=stage.getBoundingClientRect();
  let top=tokenRect.top-stageRect.top-38;
  if(top<6)top=tokenRect.bottom-stageRect.top+6;
  const left=tokenRect.left-stageRect.left+tokenRect.width/2;
  toolbar.style.left=left+'px';toolbar.style.top=top+'px';
}
function boardTokenTransform(x,y,b){const px=clamp(Number(x)||0,0,100)/100*(Number(b?.largura)||1100),py=clamp(Number(y)||0,0,100)/100*(Number(b?.altura)||720);return 'translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%)';}
function boardTokenPositionStyle(x,y,b){return 'left:0;top:0;transform:'+boardTokenTransform(x,y,b)+';'}
function boardRender(){const k=boardCamp();if(!k)return;const b=boardData(k);$('#boardMap').src=kanSafeImageUrl(b.mapa);$('#boardMap').style.display=b.mapa?'block':'none';$('#boardMap').style.objectFit=b.mapFit||'contain';$('#boardGrid').style.display=b.grid?'block':'none';$('#boardGrid').style.setProperty('--board-grid-size',(Number(b.gridSize)||50)+'px');$('#boardGrid').classList.toggle('hex',b.gridType==='hex');const gridTypeBtn=$('#boardGridTypeBtn');if(gridTypeBtn){gridTypeBtn.textContent=b.gridType==='hex'?'⬡':'▦';gridTypeBtn.dataset.tooltip='Grade '+(b.gridType==='hex'?'hexagonal':'quadrada');gridTypeBtn.classList.toggle('primary',b.gridType==='hex');}$('#boardWorld').style.width=(Number(b.largura)||1100)+'px';$('#boardWorld').style.height=(Number(b.altura)||720)+'px';$('#boardWorld').style.transform='translate(-50%,-50%) scale('+Math.max(0.25,Math.min(3,Number(b.zoom)||1))+')';$('#boardWorld').classList.toggle('no-grid',!b.grid);$('#boardTokens').innerHTML=(b.tokens||[]).map(t=>{const size=Math.max(10,Math.min(140,Number(t.tamanho)||54));return `<div class="board-token${t.formato==='retangular'?' non-circular':''}${BOARD.selectedToken===t.id?' selected':''}" data-token="${esc(t.id)}" style="${boardTokenPositionStyle(t.x,t.y,b)};width:${size}px;height:${Math.round(size*(t.formato==='retangular'?1.25:1))}px;background:${kanSafeColor(t.cor,'#a61f35')}">${t.imagem?`<img src="${esc(kanSafeImageUrl(t.imagem))}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:${t.formato==='retangular'?'6px':'50%'}">`:`<span>${esc(t.icone||'●')}</span>`}${t.statusLabel?'<span class="board-token-state">'+esc(t.statusLabel)+'</span>':''}${Number(t.pvMax)>0?'<span class="board-token-hp"><i style="width:'+Math.max(0,Math.min(100,Number(t.pv||0)/Number(t.pvMax)*100))+'%"></i></span>':''}<small>${esc(t.nome||'Token')}</small></div>`;}).join('');boardRenderTokenControls(b);$('#boardObjects').innerHTML=(b.objetos||[]).filter(o=>o.imagem).map(o=>`<img class="board-object" data-object="${esc(o.id)}" src="${esc(kanSafeImageUrl(o.imagem))}" alt="${esc(o.nome||'Imagem do mapa')}" title="Arraste; duplo clique para editar; botão direito para remover" style="left:${Math.max(0,Math.min(100,Number(o.x)||0))}%;top:${Math.max(0,Math.min(100,Number(o.y)||0))}%;width:${Math.max(10,Math.min(2000,Number(o.largura)||150))}px;height:${Math.max(10,Math.min(2000,Number(o.altura)||110))}px;transform:translate(-50%,-50%) rotate(${Math.max(-360,Math.min(360,Number(o.rotacao)||0))}deg)">`).join('');boardRenderPrivateNotes();boardRenderPublicNotes();const now=Date.now(),allRolled=Array.isArray(b.dadosRolados)?b.dadosRolados:[],rolled=allRolled.filter(d=>now-(Number(d.createdAt)||now)<6000);if(rolled.length!==allRolled.length){b.dadosRolados=rolled;if(!BOARD_DICE_EXPIRY_SAVE){BOARD_DICE_EXPIRY_SAVE=true;setTimeout(()=>{BOARD_DICE_EXPIRY_SAVE=false;boardSave();},0);}}clearTimeout(BOARD_DICE_EXPIRY_TIMER);if(rolled.length){const nextExpiry=Math.min(...rolled.map(d=>(Number(d.createdAt)||now)+6000));BOARD_DICE_EXPIRY_TIMER=setTimeout(()=>{const current=boardCamp();if(!current)return;const before=(boardData(current).dadosRolados||[]).length;boardData(current).dadosRolados=(boardData(current).dadosRolados||[]).filter(d=>Date.now()-(Number(d.createdAt)||Date.now())<6000);boardRender();if(boardData(current).dadosRolados.length!==before)boardSave();},Math.max(0,nextExpiry-Date.now()));}const batches={};rolled.forEach(d=>{if(d.batchId){(batches[d.batchId]??=[]).push(d);}});const totals=Object.values(batches).map(group=>{const x=group.reduce((a,d)=>a+Number(d.x),0)/group.length,y=group.reduce((a,d)=>a+Number(d.y),0)/group.length-9;return `<div class="board-dice-total" style="left:${x}%;top:${Math.max(5,y)}%">Total: ${group.reduce((a,d)=>a+Number(d.valor),0)}</div>`;}).join('');const diceLayer=$('#boardDiceLayer'),diceWorld=$('#boardWorld'),diceStage=$('#boardStage');if(diceLayer&&diceWorld&&diceStage){const wr=diceWorld.getBoundingClientRect(),sr=diceStage.getBoundingClientRect();diceLayer.style.left=(wr.left-sr.left)+'px';diceLayer.style.top=(wr.top-sr.top)+'px';diceLayer.style.width=wr.width+'px';diceLayer.style.height=wr.height+'px';}$('#boardDiceLayer').innerHTML=rolled.map(d=>{const fresh=!BOARD.animatedDice.has(d.id);BOARD.animatedDice.add(d.id);return `<div class="board-die${fresh?' rolling':''}" data-die="${esc(d.id)}" style="left:${Math.max(0,Math.min(100,Number(d.x)||0))}%;top:${Math.max(0,Math.min(100,Number(d.y)||0))}%"><b>${Number(d.valor)}</b><small>D${Number(d.faces)}</small></div>`;}).join('')+totals;$('#boardRulerBtn').classList.toggle('primary',BOARD.ruler);$('#boardRuler').setAttribute('viewBox',`0 0 ${Number(b.largura)||1100} ${Number(b.altura)||720}`);$('#boardRuler').innerHTML=BOARD.rulerMeasurement?`<line x1="${Number(BOARD.rulerMeasurement.x1)||0}" y1="${Number(BOARD.rulerMeasurement.y1)||0}" x2="${Number(BOARD.rulerMeasurement.x2)||0}" y2="${Number(BOARD.rulerMeasurement.y2)||0}"/><text x="${(Number(BOARD.rulerMeasurement.x1||0)+Number(BOARD.rulerMeasurement.x2||0))/2}" y="${(Number(BOARD.rulerMeasurement.y1||0)+Number(BOARD.rulerMeasurement.y2||0))/2-12}" fill="#ffe28a" stroke="#171217" stroke-width="3" paint-order="stroke" font-size="22" text-anchor="middle">${esc(BOARD.rulerMeasurement.label)}</text>`:(BOARD.rulerStart?`<line x1="${Number(BOARD.rulerStart.x)||0}" y1="${Number(BOARD.rulerStart.y)||0}" x2="${Number(BOARD.rulerStart.x)||0}" y2="${Number(BOARD.rulerStart.y)||0}"/>`:'');$('#boardDraw').innerHTML=(b.desenhos||[]).map(d=>`<path d="${esc(d.d)}"/>`).join('');$('#boardDraw').style.pointerEvents=BOARD.drawing?'auto':'none';$('#boardDrawBtn').classList.toggle('primary',BOARD.drawing);const isMaster=!!(k.ownerId&&KMS_CURRENT_USER&&k.ownerId===KMS_CURRENT_USER.id);const fog=$('#boardFog');if(fog){fog.style.display='none';}const fogBtn=$('#boardFogBtn');if(fogBtn){fogBtn.style.display='';fogBtn.disabled=false;fogBtn.dataset.tooltip='Névoa: ativar ou desativar';fogBtn.textContent='🌫 Névoa';fogBtn.classList.toggle('primary',!!b.fog);}const gridBtn=$('#boardGridBtn');if(gridBtn)gridBtn.classList.toggle('primary',!!b.grid);boardRenderFog();boardRenderCombat();boardRenderChat();boardRenderLibrary();boardWireTokens();boardWireObjects();}
let BOARD_RT_CHANNEL=null,BOARD_RT_TIMER=null,BOARD_RT_BUSY=false,BOARD_RT_PENDING=false,BOARD_RT_LAST_REMOTE=0,BOARD_RT_TRACKED_CAMPAIGN=null,BOARD_DICE_EXPIRY_TIMER=null,BOARD_DICE_EXPIRY_SAVE=false;
function boardTogglePlayers(){
  const panel=$("#boardPlayers");
  const toggle=$("#boardPlayersToggle");
  if(!panel||!toggle)return;
  const collapsed=panel.classList.toggle("collapsed");
  toggle.setAttribute("aria-expanded",String(!collapsed));
}
function boardRenderPlayers(){
  const list=$('#boardPlayersList'),count=$('#boardPlayersCount');if(!list||!count)return;
  const states=BOARD_RT_CHANNEL?BOARD_RT_CHANNEL.presenceState():{};
  const players=new Map();
  Object.keys(states||{}).forEach(key=>(Array.isArray(states[key])?states[key]:[]).forEach(p=>{if(p&&p.user_id)players.set(String(p.user_id),p);}));
  const current=boardCamp(),selfId=KMS_CURRENT_USER?.id?String(KMS_CURRENT_USER.id):'';
  // O Supabase pode confirmar o track antes de refletir a própria presença no snapshot local.
  // Nesse caso, mantém o mestre visível sem inventar presença quando o anúncio falhou.
  if(selfId&&!players.has(selfId)){
    const meta=KMS_CURRENT_USER.user_metadata||{};
    players.set(selfId,{user_id:selfId,display_name:String(meta.display_name||meta.username||(KMS_CURRENT_USER.email||'Jogador').split('@')[0]).slice(0,32),local_only:true});
  }
  const ordered=Array.from(players.values()).sort((a,b)=>String(a.display_name||'Jogador').localeCompare(String(b.display_name||'Jogador'),'pt-BR'));
  const masterId=current?.ownerId?String(current.ownerId):null;
  count.textContent=String(ordered.length);
  list.innerHTML=ordered.length?ordered.map(p=>'<div class="board-player"><span class="board-player-dot"></span><span class="board-player-name">'+esc(p.display_name||'Jogador')+(String(p.user_id)===masterId?' <span class="board-master-mark" title="Mestre da campanha">M</span>':'')+(String(p.user_id)===selfId?' (você)':'')+(p.local_only?' · aguardando conexão':'')+'</span></div>').join(''):(!KMS_CURRENT_USER?'<div class="board-players-empty">Entre na sua conta para ver quem está conectado.</div>':'<div class="board-players-empty">Ninguém conectado ainda.</div>');
}
async function boardStartRealtime(){
  const k=boardCamp();if(!k||!KMS_CURRENT_USER)return;
  if(!k.remoteId){await kmsSyncCloud();if(!k.remoteId)throw new Error('A campanha ainda não foi sincronizada com a nuvem.');}
  if(BOARD_RT_CHANNEL){await kmsCloud.removeChannel(BOARD_RT_CHANNEL);BOARD_RT_CHANNEL=null;}BOARD_RT_TRACKED_CAMPAIGN=null;
  const campaignId=k.remoteId;
  BOARD_RT_LAST_REMOTE=0;
  const {error:accessError}=await kmsCloud.rpc('get_campaign_members',{p_campaign_id:campaignId});
  if(accessError){
    console.warn('Falha ao confirmar acesso à campanha:',accessError);
    const detail=String(accessError.message||'').trim();
    if(/não tem acesso|não é mestre nem participante|not authorized/i.test(detail)){
      throw new Error('Esta conta não está vinculada à campanha. Peça ao mestre um convite e entre usando esta conta.');
    }
    throw new Error('Não foi possível confirmar o acesso à campanha: '+(detail||'erro ao consultar participantes'));
  }
  const applyRemote=row=>{
    if(!row||!row.state)return;
    const current=boardCamp();if(!current||current.remoteId!==campaignId)return;
    const stamp=Date.parse(row.updated_at||'')||Date.now();
    if(stamp<BOARD_RT_LAST_REMOTE)return;
    BOARD_RT_LAST_REMOTE=stamp;
    const remote=row.state;if(BOARD.keepRequestedScene){BOARD.keepRequestedScene=false;if((remote.scene_id||null)!==(BOARD.activeSceneId||null)){boardPersistRealtime();return;}}if(remote.scene_id!==undefined)BOARD.activeSceneId=remote.scene_id||null;
    const remoteMesa=remote.mesa2d||remote||{};
    const now=Date.now();
    const protectedPositions=new Map();
    (boardData(current).tokens||[]).forEach(t=>{const lock=BOARD.recentTokenPositions.get(t.id);if(lock&&lock.until>now)protectedPositions.set(t.id,{x:lock.x,y:lock.y});else if(lock)BOARD.recentTokenPositions.delete(t.id);});
    const activeDrag=BOARD.dragging?{id:BOARD.dragging.id,x:(boardData(current).tokens||[]).find(t=>t.id===BOARD.dragging.id)?.x,y:(boardData(current).tokens||[]).find(t=>t.id===BOARD.dragging.id)?.y}:null;
    const localDice=Array.isArray(boardData(current)?.dadosRolados)?boardData(current).dadosRolados:[];
    const remoteDice=Array.isArray(remoteMesa.dadosRolados)?remoteMesa.dadosRolados:[];
    const mergedDice=new Map();
    remoteDice.concat(localDice).forEach(d=>{if(d&&d.id)mergedDice.set(d.id,d);});
    Object.assign(boardData(current),{tokens:[],objetos:[],desenhos:[],dadosRolados:[]},remoteMesa,{dadosRolados:Array.from(mergedDice.values()).slice(-100)});
    protectedPositions.forEach((pos,id)=>{const token=(boardData(current).tokens||[]).find(t=>t.id===id);if(token){token.x=pos.x;token.y=pos.y;}});
    if(activeDrag){const dragged=(boardData(current).tokens||[]).find(t=>t.id===activeDrag.id);if(dragged){dragged.x=activeDrag.x;dragged.y=activeDrag.y;}}
    try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){console.warn('Não foi possível guardar a mesa recebida localmente:',e);}
    if(!BOARD.dragging)boardRender();boardSetStatus('');
  };
  const {data,error}=await kmsCloud.from('campaign_board_state').select('state,updated_by,updated_at').eq('campaign_id',campaignId).maybeSingle();
  if(error)throw error;
  if(data)applyRemote(data);else await boardPersistRealtime();
  BOARD_RT_CHANNEL=kmsCloud.channel('kan-board:'+campaignId,{config:{private:true,broadcast:{self:false},presence:{key:KMS_CURRENT_USER.id}}})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'campaign_dice_rolls',filter:'campaign_id=eq.'+campaignId},payload=>{
      if(CUR.camp===k.id&&CTAB==='dados')refreshCampDiceHistory(k.id);
    })
    .on('broadcast',{event:'board_dice_roll'},message=>{
      const p=message&&message.payload;if(!p||!Array.isArray(p.dadosRolados))return;
      const current=boardCamp();if(!current||current.remoteId!==campaignId)return;
      boardData(current).dadosRolados=Array.isArray(boardData(current).dadosRolados)?boardData(current).dadosRolados:[];
      const known=new Set(boardData(current).dadosRolados.map(d=>d.id));
      p.dadosRolados.forEach(d=>{if(d&&d.id&&!known.has(d.id)){boardData(current).dadosRolados.push(d);known.add(d.id);}});
      boardData(current).dadosRolados=boardData(current).dadosRolados.slice(-100);
      try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){console.warn('Não foi possível guardar a rolagem recebida:',e);}
      boardRender();boardSetStatus('Seu amigo rolou os dados!');
    })
    .on('broadcast',{event:'board_position'},message=>{
      const p=message&&message.payload;if(!p||!['token','object'].includes(p.entity)||!p.id||false)return;
      const current=boardCamp();if(!current||current.remoteId!==campaignId)return;
      const x=Number(p.x),y=Number(p.y);if(!Number.isFinite(x)||!Number.isFinite(y))return;
      const items=p.entity==='token'?boardData(current).tokens:boardData(current).objetos;
      const item=(items||[]).find(v=>v.id===p.id);if(!item)return;
      item.x=x;item.y=y;
      if(p.entity==='token')BOARD.recentTokenPositions.set(p.id,{x,y,until:Date.now()+1800});
      const selector=p.entity==='token'?'[data-token="'+CSS.escape(p.id)+'"]':'[data-object="'+CSS.escape(p.id)+'"]';
      const el=document.querySelector('#'+(p.entity==='token'?'boardTokens':'boardObjects')+' '+selector);
      if(el){el.classList.add('remote-smooth');if(p.entity==='token')el.style.transform=boardTokenPositionStyle(x,y,boardData(current)).replace('left:0;top:0;','');else{el.style.left=x+'%';el.style.top=y+'%';}}
    })
    .on('broadcast',{event:'board_chat_message'},message=>{const p=message&&message.payload;if(!p||!p.id||!p.text)return;const current=boardCamp();if(!current||current.remoteId!==campaignId)return;const b=boardData(current);b.chatMessages=Array.isArray(b.chatMessages)?b.chatMessages:[];if(!b.chatMessages.some(m=>m.id===p.id)){b.chatMessages.push(p);b.chatMessages=b.chatMessages.slice(-150);try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){}boardRenderChat();}})
    .on('postgres_changes',{event:'*',schema:'public',table:'campaign_board_state',filter:'campaign_id=eq.'+campaignId},payload=>{if(payload.new&&payload.new.updated_by===KMS_CURRENT_USER?.id)return;applyRemote(payload.new);})
    .on('presence',{event:'sync'},boardRenderPlayers)
    .subscribe(async (status,channelError)=>{
      if(status==='SUBSCRIBED'){
        const meta=KMS_CURRENT_USER.user_metadata||{};
        const displayName=String(meta.display_name||meta.username||(KMS_CURRENT_USER.email||'Jogador').split('@')[0]).slice(0,32);
        const {error:presenceError}=await BOARD_RT_CHANNEL.track({user_id:String(KMS_CURRENT_USER.id),display_name:displayName,joined_at:new Date().toISOString()});
        if(presenceError){
          BOARD_RT_TRACKED_CAMPAIGN=null;
          console.warn('Falha ao anunciar presença:',presenceError);
          boardRenderPlayers();
          boardSetStatus('Não foi possível registrar sua presença: '+(presenceError.message||'erro no canal'));
        }else{
          BOARD_RT_TRACKED_CAMPAIGN=String(campaignId);
          boardRenderPlayers();
          boardSetStatus('');
        }
      }else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){
        const detail=String(channelError?.message||channelError||'').trim();
        console.warn('Canal em tempo real da mesa:',{status,error:channelError});
        boardSetStatus('Conexão da mesa interrompida ('+status+')'+(detail?' · '+detail:'')+' · tentando reconectar');
      }
    });
}
async function boardPersistRealtime(){
  const k=boardCamp();if(!k||!KMS_CURRENT_USER||!k.remoteId)return;
  if(BOARD_RT_BUSY){BOARD_RT_PENDING=true;return;}
  BOARD_RT_BUSY=true;
  try{
    const raw=CUR.camp?getCamp(CUR.camp):null;const state={scene_id:BOARD.activeSceneId||null,mesa2d:JSON.parse(JSON.stringify(boardData(raw)||{}))};
    const {error}=await kmsCloud.rpc('save_campaign_board_state',{p_campaign_id:k.remoteId,p_state:state});
    if(error)throw error;
  }catch(e){
    console.warn('Falha ao sincronizar mesa:',{message:e?.message,code:e?.code,details:e?.details,hint:e?.hint,error:e});
    const detail=String(e?.message||'verifique acesso').trim();
    const code=String(e?.code||'').trim();
    boardSetStatus('Erro ao sincronizar mesa · '+detail+(code?' ('+code+')':''));
  }
  finally{BOARD_RT_BUSY=false;if(BOARD_RT_PENDING){BOARD_RT_PENDING=false;clearTimeout(BOARD_RT_TIMER);BOARD_RT_TIMER=setTimeout(()=>boardPersistRealtime(),80);}}
}
function boardSave(){const k=boardCamp();if(!k)return;touchCamp(k);save();clearTimeout(BOARD_RT_TIMER);BOARD_RT_TIMER=setTimeout(()=>boardPersistRealtime(),180);}

function boardSetStatus(t){const e=$('#boardStatus');if(e)e.textContent=t;}
function boardUploadMap(){$('#boardMapFile').click();}
function boardRemoveMap(){const k=boardCamp();if(!k||!boardData(k).mapa){toast('Não há mapa para remover.',true);return;}if(!confirm('Remover o mapa atual? Tokens, desenhos e imagens adicionais serão mantidos.'))return;boardData(k).mapa='';if(BOARD.activeSceneId){const scene=(k.cenas||[]).find(x=>x.id===BOARD.activeSceneId);if(scene)scene.imagem='';}boardSave();boardRender();toast('Mapa removido.');}
function boardEditMap(){const k=boardCamp();if(!k||!boardData(k).mapa){toast('Adicione um mapa primeiro.',true);return;}const atual=boardData(k).mapFit||'contain';const escolha=prompt('Como deseja ajustar o mapa?\n1 = Mostrar a imagem inteira (sem cortar)\n2 = Preencher a mesa (pode cortar as bordas)',atual==='cover'?'2':'1');if(escolha===null)return;if(!['1','2'].includes(escolha)){toast('Escolha 1 ou 2.',true);return;}boardData(k).mapFit=escolha==='2'?'cover':'contain';boardSave();boardRender();toast('Ajuste do mapa atualizado.');}
function boardSetGridSize(){const k=boardCamp();if(!k)return;const v=prompt('Tamanho de cada quadrado da grade em pixels (10 a 200):',String(boardData(k).gridSize||50));if(v===null)return;const n=Number(v);if(!Number.isFinite(n)||n<10||n>200){toast('Digite um valor entre 10 e 200.',true);return;}const b=boardData(k);b.gridSize=n;b.largura=n*100;b.altura=n*100;boardSave();boardRender();toast('Grade ajustada: '+n+' px por quadrado. Mesa mantida em 100 × 100 quadrados.');}
function boardSetGridMeters(){const k=boardCamp();if(!k)return;const v=prompt('Quantos metros representa cada quadrado? (ex.: 1,5)',String(boardData(k).metersPerCell||1.5));if(v===null)return;const n=Number(v.replace(',','.'));if(!Number.isFinite(n)||n<=0||n>100){toast('Digite uma distância válida em metros.',true);return;}boardData(k).metersPerCell=n;boardSave();toast('Cada quadrado agora representa '+n.toLocaleString('pt-BR')+' m.');}
function boardResizeMap(){const k=boardCamp();if(!k)return;const b=boardData(k);b.largura=(Number(b.gridSize)||50)*100;b.altura=(Number(b.gridSize)||50)*100;boardSave();boardRender();toast('A mesa possui 100 × 100 quadrados. Para mudar o tamanho visual dos quadrados, use Tamanho da grade.');}
function boardMapSelected(input){const f=input.files&&input.files[0];if(!f)return;compressImage(f,data=>{if(!data){toast('Não foi possível carregar o mapa.',true);return;}const k=boardCamp();if(!k)return;boardData(k).mapa=data;if(BOARD.activeSceneId){const scene=(k.cenas||[]).find(x=>x.id===BOARD.activeSceneId);if(scene)scene.imagem=data;}boardSave();boardRender();toast('Mapa atualizado.');input.value='';});}
function boardChangeTokenSize(id,direction){const k=boardCamp();if(!k)return;const t=boardData(k).tokens.find(x=>x.id===id);if(!t)return;const current=Math.max(10,Math.min(140,Number(t.tamanho)||54));t.tamanho=Math.max(10,Math.min(140,current+direction*6));boardSave();boardRender();}
function boardAddToken(){const nome=prompt('Nome do token:','Personagem');if(nome===null)return;const icone=prompt('Ícone ou emoji do token:','●')||'●';const k=boardCamp();if(!k)return;boardData(k).tokens.push({id:uid(),nome:nome||'Token',icone:icone.slice(0,5),cor:'#a61f35',x:50,y:50});boardSave();boardRender();}
function boardAddImageToken(){$('#boardTokenFile').click();}
function boardAddRectToken(){$('#boardRectTokenFile').click();}
function boardRemoveToken(id){const k=boardCamp();if(!k)return;boardData(k).tokens=boardData(k).tokens.filter(t=>t.id!==id);if(BOARD.selectedToken===id)BOARD.selectedToken=null;boardSave();boardRender();}
function boardRectTokenSelected(input){const f=input.files&&input.files[0];if(!f)return;compressImage(f,data=>{if(!data){toast('Não foi possível carregar a imagem do token.',true);input.value='';return;}const nome=prompt('Nome do token não circular:','Personagem');if(nome===null){input.value='';return;}const k=boardCamp();if(!k)return;boardData(k).tokens.push({id:uid(),nome:nome||'Token',icone:'',imagem:data,formato:'retangular',tamanho:72,cor:'#a61f35',x:50,y:50});boardSave();boardRender();input.value='';});}
function boardTokenSelected(input){const f=input.files&&input.files[0];if(!f)return;compressImage(f,data=>{if(!data){toast('Não foi possível carregar a imagem do token.',true);return;}const nome=prompt('Nome do token:','Personagem');if(nome===null)return;const k=boardCamp();if(!k)return;boardData(k).tokens.push({id:uid(),nome:nome||'Token',icone:'',imagem:data,cor:'#a61f35',x:50,y:50});boardSave();boardRender();input.value='';});}
function boardAddImageObject(){$('#boardObjectFile').click();}
function boardObjectSelected(input){const f=input.files&&input.files[0];if(!f)return;compressImage(f,data=>{if(!data){toast('Não foi possível carregar a imagem.',true);return;}const nome=prompt('Nome da imagem:','Imagem');if(nome===null){input.value='';return;}const k=boardCamp();if(!k)return;boardData(k).objetos=boardData(k).objetos||[];boardData(k).objetos.push({id:uid(),nome:nome||'Imagem',imagem:data,x:50,y:50,largura:150,altura:110,rotacao:0});boardSave();boardRender();input.value='';});}
function boardWireObjects(){
  const stage=$('#boardWorld');if(!stage)return;
  if(!document.__kanBoardObjectDragBound){
    document.__kanBoardObjectDragBound=true;
    document.addEventListener('pointermove',e=>{
      const drag=BOARD.draggingObject;if(!drag||drag.pointerId!==e.pointerId)return;
      const rect=stage.getBoundingClientRect(),o=boardData().objetos.find(x=>x.id===drag.id);
      if(!o||!rect.width||!rect.height)return;
      if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>3)drag.moved=true;
      e.preventDefault();
      o.x=Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100-drag.offsetX));
      o.y=Math.max(0,Math.min(100,(e.clientY-rect.top)/rect.height*100-drag.offsetY));
      drag.el.style.left=o.x+'%';drag.el.style.top=o.y+'%';
      boardBroadcastLive('object',o.id,o.x,o.y);
    },true);
    const finishObjectDrag=e=>{
      const drag=BOARD.draggingObject;if(!drag||drag.pointerId!==e.pointerId)return;
      if(e.type==='pointerup'){
        const rect=stage.getBoundingClientRect(),o=boardData().objetos.find(x=>x.id===drag.id);
        if(o&&rect.width&&rect.height){
          o.x=Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100-drag.offsetX));
          o.y=Math.max(0,Math.min(100,(e.clientY-rect.top)/rect.height*100-drag.offsetY));
          drag.el.style.left=o.x+'%';drag.el.style.top=o.y+'%';
        }
      }
      if(drag.button===2&&drag.moved)drag.el.dataset.rightDraggedAt=String(Date.now());BOARD.draggingObject=null;boardSave();
    };
    document.addEventListener('pointerup',finishObjectDrag,true);
    document.addEventListener('pointercancel',finishObjectDrag,true);
  }
  stage.querySelectorAll('.board-object').forEach(el=>{
    const getObject=()=>boardData().objetos.find(x=>x.id===el.dataset.object);
    el.style.pointerEvents='auto';el.style.touchAction='none';el.style.userSelect='none';el.style.webkitUserSelect='none';
    el.onpointerdown=e=>{
      const o=getObject();if(!o||BOARD.drawing||BOARD.ruler)return;
      const rightText=e.button===2&&o.tipo==='texto';
      if(e.button!==0&&!rightText)return;
      const rect=stage.getBoundingClientRect();if(!rect.width||!rect.height)return;
      e.preventDefault();e.stopPropagation();el.classList.remove('remote-smooth');
      const pointerX=(e.clientX-rect.left)/rect.width*100,pointerY=(e.clientY-rect.top)/rect.height*100;
      BOARD.draggingObject={id:el.dataset.object,pointerId:e.pointerId,el,button:e.button,startX:e.clientX,startY:e.clientY,moved:false,offsetX:pointerX-Number(o.x||0),offsetY:pointerY-Number(o.y||0)};
    };
    el.ondblclick=()=>{
      const o=getObject();if(!o)return;
      if(o.tipo==='texto'){const value=prompt('Editar anotação:',o.texto||'');if(value===null)return;if(!value.trim()){toast('O texto não pode ficar vazio.',true);return;}o.texto=value.trim().slice(0,500);boardSave();boardRender();return;}
      const w=prompt('Largura da imagem em pixels:',String(o.largura||150));if(w===null)return;
      const h=prompt('Altura da imagem em pixels:',String(o.altura||110));if(h===null)return;
      const rot=prompt('Rotação em graus:',String(o.rotacao||0));if(rot===null)return;
      o.largura=Math.max(30,Math.min(800,Number(w)||150));o.altura=Math.max(30,Math.min(800,Number(h)||110));o.rotacao=Number(rot)||0;boardSave();boardRender();
    };
    el.oncontextmenu=e=>{e.preventDefault();if(Date.now()-Number(el.dataset.rightDraggedAt||0)<900){delete el.dataset.rightDraggedAt;return;}const k=boardCamp();if(k&&confirm(el.classList.contains('board-text-note')?'Remover esta anotação?':'Remover esta imagem?')){boardData(k).objetos=boardData(k).objetos.filter(x=>x.id!==el.dataset.object);boardSave();boardRender();}};
  });
}
function boardClearObjects(){const k=boardCamp();if(!k)return;if(!confirm('Remover todas as imagens adicionadas ao mapa?'))return;boardData(k).objetos=[];boardSave();boardRender();}
function boardToggleRuler(){BOARD.ruler=!BOARD.ruler;BOARD.rulerStart=null;boardRender();toast(BOARD.ruler?'Régua ativada: clique no início e depois no fim.':'Régua desativada.');}
function boardToggleGrid(){const k=boardCamp();if(!k)return;boardData(k).grid=!boardData(k).grid;boardSave();boardRender();}
function boardToggleGridType(){const k=boardCamp();if(!k)return;boardData(k).gridType=boardData(k).gridType==='hex'?'square':'hex';boardData(k).grid=true;boardSave();boardRender();toast(boardData(k).gridType==='hex'?'Grade hexagonal ativada.':'Grade quadrada ativada.');}
const BOARD_PRIVATE_NOTES_KEY='kan_private_board_notes_v2';
function boardPrivateNotesKey(){const k=boardCamp();return BOARD_PRIVATE_NOTES_KEY+':'+String(KMS_CURRENT_USER?.id||'guest')+':'+String(k?.remoteId||k?.id||CUR.camp||'campaign')+':'+String(BOARD.activeSceneId||'main');}
function boardGetPrivateNotes(){try{const a=JSON.parse(localStorage.getItem(boardPrivateNotesKey())||'[]');return Array.isArray(a)?a:[];}catch(_){return[];}}
function boardSavePrivateNotes(notes){try{localStorage.setItem(boardPrivateNotesKey(),JSON.stringify(notes));}catch(e){toast('Não foi possível salvar a anotação neste navegador.',true);}}
function boardAddPrivateNote(){const stage=$('#boardStage');if(!stage)return;const texto=prompt('Escreva sua anotação privada:','');if(texto===null||!texto.trim())return;const rect=stage.getBoundingClientRect(),notes=boardGetPrivateNotes();notes.push({id:uid(),texto:texto.trim().slice(0,3000),x:Math.max(8,(rect.width-220)/2),y:Math.max(8,(rect.height-130)/2),w:220,h:130});boardSavePrivateNotes(notes);boardRenderPrivateNotes();toast('Anotação privada salva somente neste navegador e nesta conta.');}

function boardGetPublicNotes(){const b=boardData();if(!b)return[];b.anotacoesPublicas=Array.isArray(b.anotacoesPublicas)?b.anotacoesPublicas:[];return b.anotacoesPublicas;}
function boardSavePublicNotes(notes){const b=boardData();if(!b)return;b.anotacoesPublicas=notes;boardSave();}
function boardAddPublicNote(){const stage=$('#boardStage'),k=boardCamp();if(!stage||!k)return;const texto=prompt('Escreva uma anotação pública (todos na mesa poderão ver):','');if(texto===null||!texto.trim())return;const rect=stage.getBoundingClientRect(),notes=boardGetPublicNotes();notes.push({id:uid(),texto:texto.trim().slice(0,3000),x:Math.max(8,(rect.width-220)/2),y:Math.max(8,(rect.height-130)/2),w:220,h:130,autor:String(KMS_CURRENT_USER?.user_metadata?.display_name||KMS_CURRENT_USER?.user_metadata?.username||'Jogador').slice(0,32)});boardSavePublicNotes(notes);boardRenderPublicNotes();toast('Anotação pública salva e sincronizada para todos na mesa.');}
function boardRenderPublicNotes(){const layer=$('#boardPublicNotes');if(!layer)return;layer.innerHTML=boardGetPublicNotes().map(n=>'<div class="board-public-note" data-public-note="'+esc(n.id)+'" style="left:'+clamp(Number(n.x)||0,-5000,15000)+'px;top:'+clamp(Number(n.y)||0,-5000,15000)+'px;width:'+clamp(Number(n.w)||220,130,900)+'px;height:'+clamp(Number(n.h)||130,76,900)+'px"><div class="board-public-note-head"><span>PÚBLICO · '+esc(n.autor||'MESA')+'</span><span class="board-private-note-size-controls"><button type="button" class="board-private-note-size-btn" data-public-size="down" title="Diminuir anotação" aria-label="Diminuir anotação">−</button><button type="button" class="board-private-note-size-btn" data-public-size="up" title="Aumentar anotação" aria-label="Aumentar anotação">+</button></span></div><textarea class="board-private-note-text" maxlength="3000" aria-label="Anotação pública">'+esc(n.texto||'')+'</textarea><span class="board-private-note-hint">botão direito: excluir para todos</span><span class="board-private-note-resize" title="Arraste para redimensionar"></span></div>').join('');}
if(!document.__kanPublicNotesBound){document.__kanPublicNotesBound=true;let drag=null;
document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('.board-public-note');if(!el||e.button!==0)return;const id=el.dataset.publicNote,n=boardGetPublicNotes().find(x=>x.id===id);if(!n||e.target.closest('.board-private-note-size-btn'))return;
if(e.target.closest('.board-private-note-resize')){e.preventDefault();e.stopPropagation();drag={type:'resize',id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,startW:el.offsetWidth,startH:el.offsetHeight,el,notes:boardGetPublicNotes()};return;}
if(e.target.closest('.board-public-note-head')){e.preventDefault();e.stopPropagation();drag={type:'move',id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,startLeft:Number(n.x)||0,startTop:Number(n.y)||0,el,notes:boardGetPublicNotes()};}},true);
document.addEventListener('pointermove',e=>{if(!drag||drag.pointerId!==e.pointerId)return;const n=drag.notes.find(x=>x.id===drag.id);if(!n)return;e.preventDefault();if(drag.type==='move'){n.x=drag.startLeft+e.clientX-drag.startX;n.y=drag.startTop+e.clientY-drag.startY;drag.el.style.left=n.x+'px';drag.el.style.top=n.y+'px';}else{n.w=Math.max(130,Math.min(900,drag.startW+e.clientX-drag.startX));n.h=Math.max(76,Math.min(900,drag.startH+e.clientY-drag.startY));drag.el.style.width=n.w+'px';drag.el.style.height=n.h+'px';}},true);
const finish=()=>{if(!drag)return;boardSavePublicNotes(drag.notes);drag=null;};document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);
document.addEventListener('click',e=>{const btn=e.target.closest?.('[data-public-size]');if(!btn)return;const el=btn.closest('.board-public-note');if(!el)return;const notes=boardGetPublicNotes(),n=notes.find(x=>x.id===el.dataset.publicNote);if(!n)return;const dir=btn.dataset.publicSize==='up'?1:-1;n.w=Math.max(130,Math.min(900,(Number(n.w)||220)+dir*30));n.h=Math.max(76,Math.min(900,(Number(n.h)||130)+dir*20));el.style.width=n.w+'px';el.style.height=n.h+'px';boardSavePublicNotes(notes);},true);
document.addEventListener('input',e=>{const el=e.target.closest?.('.board-public-note');if(!el||!e.target.matches('.board-private-note-text'))return;const notes=boardGetPublicNotes(),n=notes.find(x=>x.id===el.dataset.publicNote);if(n){n.texto=e.target.value;boardSavePublicNotes(notes);}},true);
document.addEventListener('contextmenu',e=>{const el=e.target.closest?.('.board-public-note');if(!el)return;e.preventDefault();e.stopPropagation();if(!confirm('Excluir esta anotação pública para todos na mesa?'))return;boardSavePublicNotes(boardGetPublicNotes().filter(n=>n.id!==el.dataset.publicNote));boardRenderPublicNotes();},true);
}
function boardRenderPrivateNotes(){const layer=$('#boardPrivateNotes');if(!layer)return;layer.innerHTML=boardGetPrivateNotes().map(n=>'<div class="board-private-note" data-private-note="'+esc(n.id)+'" style="left:'+clamp(Number(n.x)||0,-5000,15000)+'px;top:'+clamp(Number(n.y)||0,-5000,15000)+'px;width:'+clamp(Number(n.w)||220,130,900)+'px;height:'+clamp(Number(n.h)||130,76,900)+'px"><div class="board-private-note-head"><span>PRIVADO · ARRASTE PARA MOVER</span><span class="board-private-note-size-controls"><button type="button" class="board-private-note-size-btn" data-note-size="down" title="Diminuir anotação" aria-label="Diminuir anotação">−</button><button type="button" class="board-private-note-size-btn" data-note-size="up" title="Aumentar anotação" aria-label="Aumentar anotação">+</button></span></div><textarea class="board-private-note-text" maxlength="3000" aria-label="Anotação privada">'+esc(n.texto||'')+'</textarea><span class="board-private-note-hint">botão direito: excluir</span><span class="board-private-note-resize" title="Arraste para redimensionar"></span></div>').join('');}
if(!document.__kanPrivateNotesBound){document.__kanPrivateNotesBound=true;let drag=null;
document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('.board-private-note');if(!el||e.button!==0)return;const id=el.dataset.privateNote,n=boardGetPrivateNotes().find(x=>x.id===id);if(!n||e.target.closest('.board-private-note-size-btn'))return;
if(e.target.closest('.board-private-note-resize')){e.preventDefault();e.stopPropagation();drag={type:'resize',id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,startW:el.offsetWidth,startH:el.offsetHeight,el,notes:boardGetPrivateNotes()};return;}
if(e.target.closest('.board-private-note-head')){e.preventDefault();e.stopPropagation();drag={type:'move',id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,startLeft:Number(n.x)||0,startTop:Number(n.y)||0,el,notes:boardGetPrivateNotes()};}},true);
document.addEventListener('pointermove',e=>{if(!drag||drag.pointerId!==e.pointerId)return;const n=drag.notes.find(x=>x.id===drag.id);if(!n)return;e.preventDefault();if(drag.type==='move'){n.x=drag.startLeft+e.clientX-drag.startX;n.y=drag.startTop+e.clientY-drag.startY;drag.el.style.left=n.x+'px';drag.el.style.top=n.y+'px';}else{n.w=Math.max(130,Math.min(900,drag.startW+e.clientX-drag.startX));n.h=Math.max(76,Math.min(900,drag.startH+e.clientY-drag.startY));drag.el.style.width=n.w+'px';drag.el.style.height=n.h+'px';}},true);
const finish=()=>{if(!drag)return;boardSavePrivateNotes(drag.notes);drag=null;};document.addEventListener('pointerup',finish,true);document.addEventListener('pointercancel',finish,true);
document.addEventListener('click',e=>{const btn=e.target.closest?.('.board-private-note-size-btn');if(!btn)return;const el=btn.closest('.board-private-note');if(!el)return;const notes=boardGetPrivateNotes(),n=notes.find(x=>x.id===el.dataset.privateNote);if(!n)return;const dir=btn.dataset.noteSize==='up'?1:-1;n.w=Math.max(130,Math.min(900,(Number(n.w)||220)+dir*30));n.h=Math.max(76,Math.min(900,(Number(n.h)||130)+dir*20));el.style.width=n.w+'px';el.style.height=n.h+'px';boardSavePrivateNotes(notes);},true);
document.addEventListener('input',e=>{const el=e.target.closest?.('.board-private-note');if(!el||!e.target.matches('.board-private-note-text'))return;const notes=boardGetPrivateNotes(),n=notes.find(x=>x.id===el.dataset.privateNote);if(n){n.texto=e.target.value;boardSavePrivateNotes(notes);}},true);
document.addEventListener('contextmenu',e=>{const el=e.target.closest?.('.board-private-note');if(!el)return;e.preventDefault();e.stopPropagation();if(!confirm('Excluir esta anotação privada?'))return;boardSavePrivateNotes(boardGetPrivateNotes().filter(n=>n.id!==el.dataset.privateNote));boardRenderPrivateNotes();},true);
}

function boardToggleDraw(){BOARD.drawing=!BOARD.drawing;boardRender();}

function boardToggleDiceMenu(){
  const m=$('#boardDiceMenu'),btn=$('#boardDiceBtn'),overlay=$('#boardOverlay');
  if(!m||!btn||!overlay)return;
  const placeholderId='boardDiceMenuPlaceholder';
  let placeholder=document.getElementById(placeholderId);
  if(!m.hidden){
    m.hidden=true;
    if(placeholder&&placeholder.parentNode){placeholder.parentNode.insertBefore(m,placeholder);placeholder.remove();}
    m.style.position='';m.style.left='';m.style.top='';m.style.right='';m.style.width='';
    return;
  }
  if(m.parentElement===overlay&&placeholder&&placeholder.parentNode){placeholder.parentNode.insertBefore(m,placeholder);placeholder.remove();}
  const wrap=m.closest('.board-dice-wrap');
  if(!wrap)return;
  placeholder=document.createElement('span');placeholder.id=placeholderId;placeholder.hidden=true;
  wrap.insertBefore(placeholder,m);
  const rect=btn.getBoundingClientRect(),menuWidth=Math.min(230,window.innerWidth-20);
  const left=Math.max(10,Math.min(rect.left,window.innerWidth-menuWidth-10));
  m.hidden=false;
  m.style.position='fixed';m.style.left=left+'px';m.style.top=Math.min(window.innerHeight-150,rect.bottom+7)+'px';
  m.style.right='auto';m.style.width=menuWidth+'px';
  overlay.appendChild(m);
}
async function boardRollDie(faces){
  const k=boardCamp();if(!k)return;
  if(![4,5,6,8,10,12,20,100].includes(Number(faces)))return;
  const raw=prompt('Quantos dados D'+faces+' deseja rolar de uma vez? (1 a 100)','1');if(raw===null)return;
  const quantidade=Math.floor(Number(raw));if(!Number.isFinite(quantidade)||quantidade<1||quantidade>100){toast('Escolha uma quantidade entre 1 e 100.',true);return;}
  boardData(k).dadosRolados=Array.isArray(boardData(k).dadosRolados)?boardData(k).dadosRolados:[];
  const stage=$('#boardStage'),world=$('#boardWorld'),stageRect=stage?.getBoundingClientRect(),worldRect=world?.getBoundingClientRect();
  const visibleLeft=stageRect&&worldRect?Math.max(0,stageRect.left-worldRect.left):0;
  const visibleRight=stageRect&&worldRect?Math.min(worldRect.width,stageRect.right-worldRect.left):(worldRect?.width||window.innerWidth);
  const visibleTop=stageRect&&worldRect?Math.max(0,stageRect.top-worldRect.top):0;
  const visibleBottom=stageRect&&worldRect?Math.min(worldRect.height,stageRect.bottom-worldRect.top):(worldRect?.height||window.innerHeight);
  const safeX1=Math.min(Math.max(visibleLeft+42,8),Math.max(8,visibleRight-42)),safeX2=Math.max(safeX1,visibleRight-42);
  const safeY1=Math.min(Math.max(visibleTop+42,8),Math.max(8,visibleBottom-42)),safeY2=Math.max(safeY1,visibleBottom-42);
  const worldWidth=worldRect?.width||1100,worldHeight=worldRect?.height||720;
  const batchId=uid(),createdAt=Date.now(),lancados=[];let total=0;
  for(let i=0;i<quantidade;i++){const valor=1+Math.floor(Math.random()*Number(faces));total+=valor;const px=safeX1+Math.random()*(safeX2-safeX1),py=safeY1+Math.random()*(safeY2-safeY1);lancados.push({id:uid(),batchId,createdAt,faces:Number(faces),valor,x:px/worldWidth*100,y:py/worldHeight*100});}
  boardData(k).dadosRolados.push(...lancados);boardData(k).dadosRolados=boardData(k).dadosRolados.slice(-100);
  const menu=$('#boardDiceMenu');if(menu)menu.hidden=true;
  boardRender();boardSave();
  clearTimeout(BOARD_RT_TIMER);
  await boardPersistRealtime();
  if(BOARD_RT_CHANNEL){
    BOARD_RT_CHANNEL.send({type:'broadcast',event:'board_dice_roll',payload:{dadosRolados:lancados}})
      .then(status=>{if(status&&status!=='ok')console.warn('Falha ao compartilhar rolagem:',status);})
      .catch(err=>console.warn('Falha ao compartilhar rolagem:',err));
  }
  await recordCampRoll(k.id,{expression:quantidade+'d'+faces,result:total,dice:lancados.map(d=>d.valor),details:'Rolagem pela mesa virtual'});
  boardSetStatus('Rolagem: '+quantidade+'×D'+faces+' = '+total);
  toast(quantidade>1?quantidade+' dados D'+faces+' · Total: '+total:'D'+faces+' caiu em '+total+'!');
  return total;
}
function boardClearDraw(){const k=boardCamp();if(!k)return;if(!confirm('Apagar todos os desenhos deste mapa?'))return;boardData(k).desenhos=[];boardSave();boardRender();}
function boardZoom(delta){const k=boardCamp();if(!k)return;boardData(k).zoom=Math.max(.35,Math.min(2.5,(Number(boardData(k).zoom)||1)+delta));boardSave();boardRender();}
function boardWireTokens(){
  const layer=$('#boardTokens'),world=$('#boardWorld');if(!layer||!world)return;
  if(!BOARD.dragListenersInstalled){
    BOARD.dragListenersInstalled=true;
    document.addEventListener('pointerdown',e=>{
      if(BOARD.drawing||BOARD.ruler||!e.target||!e.target.closest)return;
      const el=e.target.closest('.board-token');if(!el||!layer.contains(el))return;
      e.preventDefault();e.stopPropagation();
      const id=el.dataset.token;
      BOARD.selectedToken=id;
      BOARD.dragging={id,pointerId:e.pointerId,el};
      el.classList.remove('remote-smooth');
      el.style.transition='none';
      world.querySelectorAll('.board-token').forEach(token=>token.classList.toggle('selected',token.dataset.token===id));
      boardRenderTokenControls(boardData());
      try{el.setPointerCapture(e.pointerId);}catch(_){}
    },true);
    document.addEventListener('pointermove',e=>{
      if(!BOARD.dragging||BOARD.dragging.pointerId!==e.pointerId)return;
      e.preventDefault();
      BOARD.pendingDrag={id:BOARD.dragging.id,clientX:e.clientX,clientY:e.clientY,el:BOARD.dragging.el};
      if(!BOARD.dragFrame)BOARD.dragFrame=requestAnimationFrame(()=>{
        BOARD.dragFrame=0;
        const p=BOARD.pendingDrag;BOARD.pendingDrag=null;
        if(!p||!BOARD.dragging||BOARD.dragging.id!==p.id)return;
        const r=world.getBoundingClientRect(),k=boardCamp(),t=k&&boardData(k).tokens.find(x=>x.id===p.id);
        if(!t||!r.width||!r.height)return;
        t.x=Math.max(2,Math.min(98,(p.clientX-r.left)/r.width*100));
        t.y=Math.max(2,Math.min(98,(p.clientY-r.top)/r.height*100));
        p.el.style.left='0';p.el.style.top='0';p.el.style.transform=boardTokenTransform(t.x,t.y,boardData(k));
        const controls=$('#boardTokenControls');if(controls)controls.style.visibility='hidden';
        boardBroadcastLive('token',t.id,t.x,t.y);
      });
    },{passive:false});
    const finish=e=>{
      if(!BOARD.dragging||BOARD.dragging.pointerId!==e.pointerId)return;
      if(BOARD.dragFrame){cancelAnimationFrame(BOARD.dragFrame);BOARD.dragFrame=0;}
      const p=BOARD.pendingDrag;BOARD.pendingDrag=null;
      const k=boardCamp(),t=k&&boardData(k).tokens.find(x=>x.id===BOARD.dragging.id);
      if(p&&t){
        const r=world.getBoundingClientRect();
        if(r.width&&r.height){t.x=Math.max(2,Math.min(98,(p.clientX-r.left)/r.width*100));t.y=Math.max(2,Math.min(98,(p.clientY-r.top)/r.height*100));}
        p.el.style.left='0';p.el.style.top='0';p.el.style.transform=boardTokenTransform(t.x,t.y,boardData(k));
      }
      const dragged=BOARD.dragging;
      if(t)BOARD.recentTokenPositions.set(t.id,{x:t.x,y:t.y,until:Date.now()+1800});
      BOARD.dragging=null;
      try{if(dragged.el.hasPointerCapture(e.pointerId))dragged.el.releasePointerCapture(e.pointerId);}catch(_){}
      const controls=$('#boardTokenControls');if(controls)controls.style.visibility='visible';
      boardRenderTokenControls(boardData());
      boardSave();
    };
    document.addEventListener('pointerup',finish);
    document.addEventListener('pointercancel',finish);
  }
  layer.ondblclick=e=>{
    const el=e.target.closest('.board-token');if(!el)return;
    const k=boardCamp(),t=k&&boardData(k).tokens.find(x=>x.id===el.dataset.token);if(!t)return;
    const n=prompt('Nome do token:',t.nome);if(n!==null)t.nome=n;
    const ic=prompt('Ícone/emoji:',t.icone);if(ic!==null)t.icone=ic.slice(0,5);
    boardSave();boardRender();
  };
  layer.oncontextmenu=e=>{
    const el=e.target.closest('.board-token');if(!el)return;
    e.preventDefault();if(confirm('Remover este token?'))boardRemoveToken(el.dataset.token);
  };
}
function boardDrawStart(e){if(!BOARD.drawing||!$('#boardOverlay').classList.contains('on'))return;const svg=$('#boardDraw'),r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*1100,y=(e.clientY-r.top)/r.height*720;BOARD.activePath={d:`M ${x.toFixed(1)} ${y.toFixed(1)}`};const k=boardCamp();boardData(k).desenhos.push(BOARD.activePath);const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',BOARD.activePath.d);svg.appendChild(path);BOARD.activePathEl=path;}
function boardDrawMove(e){if(!BOARD.activePath)return;const svg=$('#boardDraw'),r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*1100,y=(e.clientY-r.top)/r.height*720;BOARD.activePath.d+=` L ${x.toFixed(1)} ${y.toFixed(1)}`;if(BOARD.activePathEl)BOARD.activePathEl.setAttribute('d',BOARD.activePath.d);}
function boardDrawEnd(){if(BOARD.activePath){BOARD.activePath=null;BOARD.activePathEl=null;boardSave();}}
let BOARD_LAST_LIVE_BROADCAST=0;
function boardBroadcastLive(entity,id,x,y){
  if(entity&&id){
    const now=performance.now();
    if(BOARD_RT_CHANNEL&&now-BOARD_LAST_LIVE_BROADCAST>=24){
      BOARD_LAST_LIVE_BROADCAST=now;
      BOARD_RT_CHANNEL.send({type:'broadcast',event:'board_position',payload:{entity,id,x:Number(x),y:Number(y),mode:BOARD.mode}})
        .then(status=>{if(status&&status!=='ok')console.warn('Falha ao transmitir posição:',status);})
        .catch(err=>console.warn('Falha ao transmitir posição:',err));
    }
    return;
  }
  clearTimeout(BOARD_RT_TIMER);BOARD_RT_TIMER=setTimeout(()=>boardPersistRealtime(),260);
}
$('#boardStage')?.addEventListener('pointerdown',e=>{if(!e.target.closest('.board-token')){BOARD.selectedToken=null;$('#boardTokens')?.querySelectorAll('.board-token').forEach(token=>token.classList.remove('selected'));boardRenderTokenControls(boardData());}if(BOARD.drawing){boardDrawStart(e);return;}if(BOARD.ruler){const b=boardData()||{},world=$('#boardWorld'),r=world.getBoundingClientRect(),w=Number(b.largura)||1100,h=Number(b.altura)||720;if(!r.width||!r.height)return;const x=Math.max(0,Math.min(w,(e.clientX-r.left)/r.width*w)),y=Math.max(0,Math.min(h,(e.clientY-r.top)/r.height*h));if(!BOARD.rulerStart){BOARD.rulerStart={x,y};BOARD.rulerMeasurement=null;boardRender();}else{const dx=x-BOARD.rulerStart.x,dy=y-BOARD.rulerStart.y,dist=Math.hypot(dx,dy),cell=Number(b.gridSize)||50,meters=(dist/cell)*(Number(b.metersPerCell)||1.5);BOARD.rulerMeasurement={x1:BOARD.rulerStart.x,y1:BOARD.rulerStart.y,x2:x,y2:y,label:meters.toLocaleString('pt-BR',{maximumFractionDigits:2})+' m'};BOARD.rulerStart=null;boardRender();toast('Distância: '+BOARD.rulerMeasurement.label);}return;}});
$('#boardStage')?.addEventListener('pointermove',boardDrawMove);
$('#boardStage')?.addEventListener('pointerup',boardDrawEnd);
$('#boardStage')?.addEventListener('pointercancel',boardDrawEnd);
/* Zoom da mesa: captura global para funcionar mesmo quando a mesa é reaberta ou recriada. */
let BOARD_WHEEL_ZOOM_READY=false;
function boardInstallWheelZoom(){
  /* O zoom é instalado uma única vez em #boardStage por boardInstallCamera.
     Evita dois listeners processarem a mesma rolagem. */
  BOARD_WHEEL_ZOOM_READY=true;
}
boardInstallWheelZoom();


/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */
function initApp() {
  if (KMS_APP_STARTED) return;
  KMS_APP_STARTED = true;
  load();
  // Os campos da ficha são recriados dinamicamente; a delegação no documento
  // mantém NEX, atributos, recursos e demais campos sempre conectados.
  document.addEventListener('input', function (e) {
    const el = e.target;
    if (!el || !el.closest || !el.closest('#sheetBody')) return;
    if (el.matches('[data-f], [data-per], [data-pb], [data-training], [data-list]')) sheetInput(e);
  });
  document.addEventListener('change', function (e) {
    const el = e.target;
    if (!el || !el.closest || !el.closest('#sheetBody')) return;
    if ((el.matches('select[data-f], input[type="checkbox"][data-f]')) || el.matches('[data-per], [data-pb], [data-training], [data-list]')) sheetInput(e);
  });
  go('home');
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); return; }
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (typing) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); createChar(); }
    if (e.key === '/') { e.preventDefault(); searchOpen(); }
  });
  window.addEventListener('beforeunload', function () {
    try { save(); } catch (e) {}
  });
  if (!LS_OK) toast('Este navegador está bloqueando o armazenamento local.', true);
}
function kmsSetAuthMode(mode) {
  KMS_AUTH_MODE = mode === 'register' ? 'register' : 'login';
  $('#authLoginTab').classList.toggle('active', KMS_AUTH_MODE === 'login');
  $('#authRegisterTab').classList.toggle('active', KMS_AUTH_MODE === 'register');
  $('#authSubmit').textContent = KMS_AUTH_MODE === 'login' ? 'Entrar' : 'Criar minha conta';
  $('#kmsPassword').autocomplete = KMS_AUTH_MODE === 'login' ? 'current-password' : 'new-password';
  $('#authError').textContent = '';
  kmsUpdateSubmitState();
}
function kmsUpdateSubmitState() {
  const user = $('#kmsUsername');
  const pass = $('#kmsPassword');
  const submit = $('#authSubmit');
  if (!user || !pass || !submit) return;
  submit.disabled = !(user.value.trim().length >= 3 && pass.value.length >= 6);
}
function kmsReadAccounts() {
  try { const x = JSON.parse(localStorage.getItem(KMS_ACCOUNTS_KEY) || '{}'); return x && typeof x === 'object' ? x : {}; }
  catch (_) { return {}; }
}
const KMS_PASSWORD_ITERATIONS = 600000;
async function kmsPasswordHash(password, salt, iterations) {
  if (!window.crypto || !crypto.subtle) throw new Error('Este navegador não oferece Web Crypto. Abra em um navegador atualizado e em uma origem segura (HTTPS ou localhost).');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode(salt), iterations:iterations || KMS_PASSWORD_ITERATIONS, hash:'SHA-256'}, key, 256);
  return Array.from(new Uint8Array(bits)).map(b=>b.toString(16).padStart(2,'0')).join('');
}
function kmsSafeUsername(value) { return String(value || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''); }
async function kmsSubmitAuth(event) {
  event.preventDefault();
  const username = kmsSafeUsername($('#kmsUsername').value);
  const password = $('#kmsPassword').value;
  const error = $('#authError');
  const submit = $('#authSubmit');
  error.textContent = '';
  if (username.length < 3) { error.textContent = 'Use pelo menos 3 caracteres no usuário (letras, números, _ ou -).'; return; }
  if (password.length < 6) { error.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  submit.disabled = true; submit.textContent = 'Aguarde…';
  try {
    const accounts = kmsReadAccounts();
    if (KMS_AUTH_MODE === 'register') {
      if (accounts[username]) throw new Error('Esse usuário já existe neste navegador. Escolha outro ou entre na conta.');
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b=>b.toString(16).padStart(2,'0')).join('');
      accounts[username] = {salt, hash: await kmsPasswordHash(password, salt, KMS_PASSWORD_ITERATIONS), iterations: KMS_PASSWORD_ITERATIONS, algorithm: 'PBKDF2-SHA256', created: Date.now()};
      localStorage.setItem(KMS_ACCOUNTS_KEY, JSON.stringify(accounts));
      // Dados legados só são importados após confirmação explícita do usuário.
      // A cópia original permanece intacta para evitar atribuição silenciosa a outra conta.
      const old = localStorage.getItem('kamsamida_v1');
      const accountKey = 'kamsamida_user_' + username + '_v1';
      if (old && !localStorage.getItem(accountKey) &&
          confirm('Encontramos dados antigos salvos neste navegador. Eles são seus e você deseja importá-los para esta conta?')) {
        localStorage.setItem(accountKey, old);
      }
      kmsStartSession(username);
    } else {
      const account = accounts[username];
      if (!account) throw new Error('Conta não encontrada neste navegador. Crie uma conta primeiro.');
      const storedIterations = Number(account.iterations) || 120000;
      const hash = await kmsPasswordHash(password, account.salt, storedIterations);
      if (hash !== account.hash) throw new Error('Usuário ou senha incorretos.');
      // Atualiza contas antigas para o custo de derivação mais forte após login válido.
      if (storedIterations < KMS_PASSWORD_ITERATIONS) {
        const newSalt = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b=>b.toString(16).padStart(2,'0')).join('');
        account.salt = newSalt;
        account.hash = await kmsPasswordHash(password, newSalt, KMS_PASSWORD_ITERATIONS);
        account.iterations = KMS_PASSWORD_ITERATIONS;
        account.algorithm = 'PBKDF2-SHA256';
        accounts[username] = account;
        localStorage.setItem(KMS_ACCOUNTS_KEY, JSON.stringify(accounts));
      }
      kmsStartSession(username);
    }
  } catch (e) { error.textContent = e.message || 'Não foi possível entrar.'; }
  finally { submit.textContent = KMS_AUTH_MODE === 'login' ? 'Entrar' : 'Criar minha conta'; kmsUpdateSubmitState(); }
}
function kmsStartSession(username) {
  KMS_CURRENT_USER = username;
  try { localStorage.setItem(KMS_SESSION_KEY, username); } catch (_) {}
  KEY = 'kamsamida_user_' + username + '_v1';
  $('#authGate').hidden = true;
  $('#accountBadge').hidden = false;
  $('#accountName').textContent = 'Conta: ' + username;
  DB = { chars: [], camps: [], meta: { v: 1, tools: { dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 } } };
  if (KMS_APP_STARTED) { load(); go('home'); } else { initApp(); }
}
function kmsLogout() {
  if (!confirm('Deseja sair da sua conta? Seus dados continuarão salvos neste navegador.')) return;
  try { save(); } catch (_) {}
  KMS_CURRENT_USER = null;
  try { localStorage.removeItem(KMS_SESSION_KEY); } catch (_) {}
  $('#accountBadge').hidden = true;
  $('#authGate').hidden = false;
  $('#kmsPassword').value = '';
  kmsSetAuthMode('login');
  $('#kmsUsername').value = '';
  DB = { chars: [], camps: [], meta: { v: 1, tools: { dice: [], init: [], initByCamp: {}, notes: '', notesAt: 0 } } };
}
function kmsRestoreSession() {
  kmsSetAuthMode('login');
  kmsUpdateSubmitState();
  try {
    const remembered = localStorage.getItem(KMS_SESSION_KEY);
    const accounts = kmsReadAccounts();
    if (remembered && accounts[remembered]) { kmsStartSession(remembered); return; }
    if (remembered) localStorage.removeItem(KMS_SESSION_KEY);
  } catch (_) {}
}
// Autenticação online inicializada pela camada no fim do arquivo.
