const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('assets/js/kan-core.js', 'utf8');
const onlineSource = fs.readFileSync('assets/js/kan-online.js', 'utf8');


function extractOnlineFunction(name) {
  const start = onlineSource.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Função online não encontrada: ' + name);
  const brace = onlineSource.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = brace; i < onlineSource.length; i++) {
    const ch = onlineSource[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch.charCodeAt(0) === 96) { quote = ch; continue; }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return onlineSource.slice(start, i + 1);
  }
  throw new Error('Função online sem fechamento: ' + name);
}

function extractFunction(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.notEqual(start, -1, 'Função não encontrada: ' + name);
  const brace = source.indexOf('{', start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch.charCodeAt(0) === 96) {
      quote = ch;
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Função sem fechamento: ' + name);
}

const sandbox = {
  URL,
  location: { href: 'https://kanoficial.github.io/K.A.N/' },
  uid: (() => { let n = 0; return () => 'test-id-' + (++n); })()
};
vm.createContext(sandbox);
vm.runInContext(
  extractFunction('kanSafeImageUrl') + ';' +
  extractFunction('kanSafeColor') + ';' +
  extractFunction('kanResolveImportedCampaignIds') + ';' +
  extractFunction('kanCleanImportedData'),
  sandbox
);

const safeImage = sandbox.kanSafeImageUrl;
const safeColor = sandbox.kanSafeColor;
const cleanImported = sandbox.kanCleanImportedData;
const resolveCampaignIds = sandbox.kanResolveImportedCampaignIds;

assert.equal(safeImage('https://example.com/map.webp'), 'https://example.com/map.webp');
assert.equal(safeImage('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
assert.equal(safeImage('blob:https://example.com/abc'), 'blob:https://example.com/abc');
assert.equal(safeImage('javascript:alert(1)'), '');
assert.equal(safeImage('data:text/html;base64,AAAA'), '');
assert.equal(safeImage('file:///etc/passwd'), '');

assert.equal(safeColor('#a61f35'), '#a61f35');
assert.equal(safeColor('rgba(10, 20, 30, .5)'), 'rgba(10, 20, 30, .5)');
assert.equal(safeColor('url(javascript:alert(1))', '#a61f35'), '#a61f35');
assert.equal(safeColor('expression(alert(1))', '#a61f35'), '#a61f35');

const imported = cleanImported(JSON.parse(
  '{"foto":"data:image/png;base64,AAAA","capa":"data:image/webp;base64,BBBB","imagem":"data:image/gif;base64,CCCC","mapa":"data:text/html;base64,DDDD","remoteId":"remote-123","ownerId":"owner-123","inviteCode":"1234","nested":{"__proto__":{"polluted":true},"id":"id ruim!"}}'
));
assert.equal(imported.foto, 'data:image/png;base64,AAAA');
assert.equal(imported.capa, 'data:image/webp;base64,BBBB');
assert.equal(imported.imagem, 'data:image/gif;base64,CCCC');
assert.equal(imported.mapa, '');
assert.equal('remoteId' in imported, false);
assert.equal('ownerId' in imported, false);
assert.equal('inviteCode' in imported, false);
assert.equal(imported.nested.id, 'id_ruim_');

assert.equal({}.polluted, undefined);

const tombstoneStorage = new Map();
const tombstoneSandbox = {
  KMS_CURRENT_USER: {id:'user-a', user_metadata:{kan_deleted_char_ids:['remote-a']}},
  localStorage: {
    getItem:key=>tombstoneStorage.has(key)?tombstoneStorage.get(key):null,
    setItem:(key,value)=>tombstoneStorage.set(key,String(value))
  }
};
vm.createContext(tombstoneSandbox);
vm.runInContext(
  extractOnlineFunction('kmsDeletedStorageKey') + ';' +
  extractOnlineFunction('kmsDeletedIds'),
  tombstoneSandbox
);
assert.equal(tombstoneSandbox.kmsDeletedStorageKey('char'), 'kan_deleted_char_ids:user-a');
assert.equal(tombstoneSandbox.kmsDeletedStorageKey('camp', {id:'user-b'}), 'kan_deleted_campaign_ids:user-b');
assert.equal(tombstoneSandbox.kmsDeletedStorageKey('char', 'Jogador'), 'kan_deleted_char_ids:local:jogador');
assert.equal(tombstoneSandbox.kmsDeletedStorageKey('char', null), 'kan_deleted_char_ids');
assert.match(source, /dados antigos salvos neste navegador\. Eles são seus e você deseja importá-los para esta conta\?/);
assert.match(source, /Dados legados só são importados após confirmação explícita/);
assert.match(onlineSource, /Nunca atribui dados legados a uma conta sem confirmação explícita/);
assert.match(onlineSource, /dados antigos salvos neste navegador\. Eles são seus e você deseja importá-los para esta conta\?/);
tombstoneStorage.set('kan_deleted_char_ids:user-a', JSON.stringify(['local:a']));
tombstoneStorage.set('kan_deleted_char_ids:user-b', JSON.stringify(['local:b']));
const userADeleted = Array.from(tombstoneSandbox.kmsDeletedIds('char'));
assert.deepEqual(userADeleted.sort(), ['local:a','remote-a']);
tombstoneSandbox.KMS_CURRENT_USER = {id:'user-b', user_metadata:{}};
assert.deepEqual(Array.from(tombstoneSandbox.kmsDeletedIds('char')), ['local:b']);

const authSandbox = {};
vm.createContext(authSandbox);
vm.runInContext(extractOnlineFunction('kmsFriendlyAuthError') + ';' + extractOnlineFunction('kmsCloudConflict'), authSandbox);
assert.equal(authSandbox.kmsFriendlyAuthError({message:'Invalid login credentials'}), 'E-mail ou senha incorretos.');
assert.equal(authSandbox.kmsFriendlyAuthError({message:'Failed to fetch'}), 'Não foi possível conectar ao servidor. Confira sua internet e tente de novo em instantes.');
assert.equal(authSandbox.kmsFriendlyAuthError({message:'Too many requests'}), 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.');
assert.equal(authSandbox.kmsFriendlyAuthError({message:'User already registered'}), 'Este e-mail já está cadastrado. Entre na sua conta.');
assert.equal(authSandbox.kmsFriendlyAuthError({message:'Internal server detail'}), 'Não foi possível acessar sua conta. Confira os dados e tente novamente.');
const conflict = authSandbox.kmsCloudConflict('char', 'char-123');
assert.equal(conflict.code, 'KAN_SYNC_CONFLICT');
assert.equal(conflict.kind, 'char');
assert.equal(conflict.recordId, 'char-123');
assert.match(conflict.message, /Seus dados locais foram preservados/);
assert.match(onlineSource, /\.eq\('version',version\)/);
assert.match(onlineSource, /select\('id,name,data,updated_at,version'\)/);
assert.match(onlineSource, /select\('id,owner_id,title,data,updated_at,version'\)/);
assert.match(onlineSource, /async function kmsOpenConflict\(error\)/);
assert.match(onlineSource, /async function kmsResolveConflict\(choice\)/);
assert.match(onlineSource, /Usar versão da nuvem/);
assert.match(onlineSource, /Manter minha versão/);
assert.match(onlineSource, /Seus dados locais foram preservados/);
const eventsSource = fs.readFileSync('assets/js/kan-events.js', 'utf8');
assert.match(eventsSource, /sync-conflict-cloud/);
assert.match(eventsSource, /sync-conflict-local/);

const existing = [{ id: 'same-campaign' }];
const incoming = [
  { id: 'same-campaign', name: 'Campanha importada' },
  { id: 'new-campaign', name: 'Campanha nova' }
];
const resolved = resolveCampaignIds(existing, incoming);
assert.notEqual(resolved.campaigns[0].id, 'same-campaign');
assert.equal(resolved.idMap['same-campaign'], resolved.campaigns[0].id);
assert.equal(resolved.campaigns[1].id, 'new-campaign');
assert.equal(resolved.idMap['new-campaign'], 'new-campaign');
assert.equal(existing[0].id, 'same-campaign');


const boardSyncSource = source.slice(source.indexOf('async function boardPersistRealtime()'), source.indexOf('\nfunction boardSave()'));
assert.notEqual(boardSyncSource.indexOf('async function boardPersistRealtime()'), -1, 'Rotina de sincronização da mesa não encontrada.');
assert.match(boardSyncSource, /e\?\.code/);
assert.match(boardSyncSource, /e\?\.details/);
assert.match(boardSyncSource, /Erro ao sincronizar mesa/);
assert.match(source, /Não foi possível confirmar o acesso à campanha/);
assert.match(source, /Entre na sua conta para ver quem está conectado/);

assert.match(source, /\.subscribe\(async \(status,channelError\)=>/);
assert.match(source, /Canal em tempo real da mesa:/);
assert.match(source, /Conexão da mesa interrompida \('\+status\+'\)/);

const logoutStart = onlineSource.indexOf('async function kmsLogout()');
const logoutEnd = onlineSource.indexOf('\nfunction save()', logoutStart);
assert.notEqual(logoutStart, -1, 'Rotina de saída da conta não encontrada.');
assert.notEqual(logoutEnd, -1, 'Fim da rotina de saída da conta não encontrado.');
const logoutSource = onlineSource.slice(logoutStart, logoutEnd);
assert.match(logoutSource, /if\(!save\(\)\)return/);
assert.match(logoutSource, /clearTimeout\(kmsCloudTimer\)/);
assert.ok(logoutSource.indexOf('await kmsSyncCloud()') < logoutSource.indexOf('kmsCloud.auth.signOut()'), 'A saída deve aguardar a sincronização na nuvem.');

console.log('Testes de segurança e importação de backups aprovados.');
