
/* Delegação de uploads, importação e falhas de imagem. */
document.addEventListener('change', function (event) {
  const el = event.target;
  if (!el) return;
  const action = el.dataset && el.dataset.kanChange;
  if (action === 'photo-char') pickPhoto(el,'char',el.dataset.kanId);
  else if (action === 'photo-campaign') pickPhoto(el,'camp',el.dataset.kanId);
  else if (action === 'photo-creature') pickPhoto(el,'creature',el.dataset.kanId,el.dataset.kanKey);
  else if (action === 'import-campaign') importCamp(el);
  else if (action === 'import-all') importAll(el);
  else if (action === 'profile-file') kmsProfileFileChanged(event);
  else if (action === 'board-extension-item-toggle') boardToggleExtensionItem(el.dataset.kanId,el.dataset.kanKey);
});
document.addEventListener('error', function (event) {
  const el = event.target;
  if (!el || !el.dataset) return;
  if (el.dataset.kanError === 'fallback-next-sibling') {
    el.hidden = true;
    if (el.nextElementSibling) el.nextElementSibling.hidden = false;
  } else if (el.dataset.kanError === 'remove-unavailable-image') {
    if (el.parentNode) el.parentNode.classList.add('image-unavailable');
    el.remove();
  }
}, true);

/* Delegação dos campos de arquivos, filtros e formulários. */
document.addEventListener('change', function (event) {
  const el = event.target;
  if (!el) return;
  const action = el.dataset && el.dataset.kanChange;
  if (action === 'board-map-file') boardMapSelected(el);
  else if (action === 'board-token-file') boardTokenSelected(el);
  else if (action === 'board-rect-token-file') boardRectTokenSelected(el);
  else if (action === 'board-object-file') boardObjectSelected(el);
  else if (action === 'homebrew-public-file') homebrewPublicFileChanged(el);
  else if (action === 'char-class-filter') { CHCLASS = el.value; renderCharsGrid(); }
  else if (action === 'char-campaign-filter') { CHCAMP = el.value; renderCharsGrid(); }
  else if (action === 'character-class-description') updateClassDescription(el.value);
});
document.addEventListener('input', function (event) {
  const el = event.target;
  if (!el) return;
  if (el.matches('[data-kan-input="char-search"]')) { CHQ = el.value; renderCharsGrid(); }
  else if (el.matches('[data-kan-input="campaign-tabs-slider"]')) campTabsSlide(el.value);
});
document.addEventListener('submit', function (event) {
  if (event.target && event.target.matches('.board-chat-form')) {
    event.preventDefault();
    boardChatSend();
  }
});

/* Eventos delegados dos campos de autenticação e busca pública. */
document.addEventListener('submit', function (event) {
  if (event.target && event.target.id === 'authForm') {
    event.preventDefault();
    kmsSubmitAuth(event);
  }
});
document.addEventListener('input', function (event) {
  const el = event.target;
  if (!el) return;
  if (el.id === 'kmsEmail' || el.id === 'kmsPassword') kmsUpdateSubmitState();
  if (el.matches('[data-kan-input="homebrew-public-search"]')) homebrewPublicRender();
});

/* Delegação progressiva de eventos: ações estáticas migradas nesta etapa. */
document.addEventListener('click', function (event) {
  const control = event.target.closest('[data-kan-action]');
  if (!control) return;
  switch (control.dataset.kanAction) {
    case 'auth-login': kmsSetAuthMode('login'); break;
    case 'auth-register': kmsSetAuthMode('register'); break;
    case 'auth-reset': kmsSendPasswordReset(); break;
    case 'nav-home': go('home'); break;
    case 'search-open': searchOpen(); break;
    case 'profile-open': kmsOpenProfile(); break;
    case 'logout': kmsLogout(); break;
    case 'nav-toggle': document.querySelector('nav.main')?.classList.toggle('open'); break;
    case 'homebrew-create': homebrewPublicCreate(); break;
    case 'modal-backdrop': if (event.target === control) closeModal(); break;
    case 'char-confirm-create': doCreateChar(); break;
    case 'char-rest': descanso(); break;
    case 'char-reset-rec': resetRec(); break;
    case 'item-add-inventory': addItem('inv'); break;
    case 'item-add-attacks': addItem('ataques'); break;
    case 'item-add-rituals': addItem('rit'); break;
    case 'item-add-abilities': addItem('hab'); break;
    case 'camp-add-session': addSessao(); break;
    case 'camp-add-npc': addNpc(); break;
    case 'camp-add-object': addObj(); break;
    case 'camp-add-creature': addCria(); break;
    case 'homebrew-add': addHomebrew(); break;
    case 'board-open': openBoard(); break;
    case 'scene-add': addScene(); break;
    case 'handout-add': addHandout(); break;
    case 'dice-roll': rollDice(); break;
    case 'initiative-add': addInit(); break;
    case 'initiative-roll': rollInit(); break;
    case 'initiative-clear': clearInit(); break;
    case 'clock-toggle': toggleClock(); break;
    case 'clock-reset': resetClock(); break;
    case 'notes-save': saveQuickNotes(); break;
    case 'notes-clear': clearQuickNotes(); break;
    case 'camp-confirm-create': doCreateCamp(); break;
    case 'campaign-members-refresh': kmsRefreshCampaignMembers(); break;
    case 'campaign-agent-assign': kmsAssignCampaignAgent(); break;
    case 'gm-dice-roll': gmRollDice(); break;
    case 'board-combat-add-agent': boardCombatAddAgent(); break;
    case 'board-combat-add-npc': boardCombatAddNPC(); break;
    case 'board-combat-roll-all': boardCombatRollAll(); break;
    case 'board-combat-next': boardCombatNext(); break;
    case 'board-combat-reset': boardCombatReset(); break;
    case 'window-print': window.print(); break;
    case 'profile-password-recover': kmsSaveRecoveredPassword(); break;
    case 'profile-photo-remove': kmsRemoveProfilePhoto(); break;
    case 'profile-save': kmsSaveProfile(); break;
    case 'profile-password-change': kmsChangePassword(); break;
    case 'profile-delete-account': kmsDeleteAccount(); break;
    case 'campaign-invite-share': kmsShareInviteLink(); break;
    case 'campaign-join-code': kmsJoinCampaignByCode(); break;
    case 'board-resources-save-all': boardSaveAllResources(); break;
    case 'board-extension-add': boardAddExtension(); break;
    case 'char-open': openChar(control.dataset.kanId); break;
    case 'char-open-stop': event.stopPropagation(); openChar(control.dataset.kanId); break;
    case 'char-duplicate': dupChar(control.dataset.kanId); break;
    case 'char-duplicate-stop': event.stopPropagation(); dupChar(control.dataset.kanId); break;
    case 'char-delete': delChar(control.dataset.kanId); break;
    case 'char-delete-stop': event.stopPropagation(); delChar(control.dataset.kanId); break;
    case 'char-print': printSheet(control.dataset.kanId); break;
    case 'sheet-tab': sheetTab(control.dataset.kanTab); break;
    case 'char-photo-remove': removePhoto('char',control.dataset.kanId); break;
    case 'resource-adjust': adjRes(control.dataset.kanKey,Number(control.dataset.kanDelta)); break;
    case 'skill-roll': rollSkill(control.dataset.kanSkill,control.dataset.kanAttribute); break;
    case 'item-delete': delItem(control.dataset.kanList,control.dataset.kanId); break;
    case 'action-roll': rollAction(control.dataset.kanId); break;
    case 'action-effect-roll': rollActionEffect(control.dataset.kanId); break;
    case 'data-export-all': exportAll(); break;
    case 'data-export-char': exportCharModal(); break;
    case 'data-print-current': printCurrent(); break;
    case 'data-wipe-open': wipeAll(); break;
    case 'data-import-merge': doImport('merge'); break;
    case 'data-import-replace': doImport('replace'); break;
    case 'data-export-char-confirm': doExportChar(); break;
    case 'data-wipe-confirm': wipeConfirm(); break;
    case 'data-wipe-confirmed': doWipe(); break;
    case 'homebrew-public-submit': homebrewPublicSubmit(); break;
    case 'board-panel-combat': boardTogglePanel('combat'); break;
    case 'modal-close': closeModal(); break;
    case 'sync-conflict-cloud': kmsResolveConflict('cloud').catch(e=>toast(e.message||'Falha ao carregar versão da nuvem.',true)); break;
    case 'sync-conflict-local': kmsResolveConflict('local').catch(e=>toast(e.message||'Falha ao salvar sua versão.',true)); break;
    case 'nav-chars': go('chars'); break;
    case 'nav-camps': go('camps'); break;
    case 'nav-homebrew': go('homebrew'); break;
    case 'nav-threats': go('threats'); break;
    case 'nav-tools': go('tools'); break;
    case 'nav-data': go('data'); break;
    case 'char-create': createChar(); break;
    case 'camp-create': createCamp(); break;
    case 'names-open': gerarNomesModal(); break;
    case 'board-fog': boardToggleFog(); break;
    case 'board-upload-map': boardUploadMap(); break;
    case 'board-remove-map': boardRemoveMap(); break;
    case 'board-edit-map': boardEditMap(); break;
    case 'board-resize-map': boardResizeMap(); break;
    case 'board-add-token': boardAddToken(); break;
    case 'board-add-image-token': boardAddImageToken(); break;
    case 'board-add-rect-token': boardAddRectToken(); break;
    case 'board-add-image-object': boardAddImageObject(); break;
    case 'board-ruler': boardToggleRuler(); break;
    case 'board-clear-objects': boardClearObjects(); break;
    case 'board-grid': boardToggleGrid(); break;
    case 'board-grid-size': boardSetGridSize(); break;
    case 'board-grid-type': boardToggleGridType(); break;
    case 'board-public-note': boardAddPublicNote(); break;
    case 'board-grid-meters': boardSetGridMeters(); break;
    case 'board-draw': boardToggleDraw(); break;
    case 'board-clear-draw': boardClearDraw(); break;
    case 'board-export-pdf': boardExportPDF(); break;
    case 'board-dice-menu': boardToggleDiceMenu(); break;
    case 'board-pan': boardTogglePan(); break;
    case 'board-fit': boardToolbarFit(); break;
    case 'board-players': boardTogglePlayers(); break;
    case 'board-d4': boardRollDie(4); break;
    case 'board-d6': boardRollDie(6); break;
    case 'board-d8': boardRollDie(8); break;
    case 'board-d10': boardRollDie(10); break;
    case 'board-d12': boardRollDie(12); break;
    case 'board-d20': boardRollDie(20); break;
    case 'board-d100': boardRollDie(100); break;
    case 'board-zoom-out': boardToolbarZoom(-0.1); break;
    case 'board-zoom-in': boardToolbarZoom(0.1); break;
    case 'camp-tabs-left': campTabsArrow(-1); break;
    case 'camp-tabs-right': campTabsArrow(1); break;
    case 'board-panel-chat': boardTogglePanel('chat'); break;
    case 'board-panel-library': boardTogglePanel('library'); break;
    case 'board-panel-options': boardTogglePanel('options'); break;
    case 'board-panel-resources': boardTogglePanel('resources'); break;
    case 'board-panel-extensions': boardTogglePanel('extensions'); break;
    case 'board-save-map-resource': boardSaveResource('map'); break;
    case 'threat-open-sheet': openThreatSheet(Number(control.dataset.kanId)); break;
    case 'threat-preview': previewThreat(Number(control.dataset.kanId)); break;
    case 'board-set-layer': boardSetLayer(control.dataset.kanId); break;
    case 'board-use-resource': boardUseResource(control.dataset.kanId); break;
    case 'board-delete-resource': boardDeleteResource(control.dataset.kanId); break;
    case 'board-toggle-extension': boardToggleExtension(control.dataset.kanId); break;
    case 'homebrew-public-open': homebrewPublicOpen(control.dataset.kanId); break;
    case 'homebrew-public-add-modal': homebrewPublicAddModal(control.dataset.kanId); break;
    case 'homebrew-public-delete': homebrewPublicDelete(control.dataset.kanId); break;
    case 'homebrew-public-add-campaign': homebrewPublicAddToCampaign(control.dataset.kanId); break;
    case 'char-clear-filters': CHQ=''; CHCLASS=''; CHCAMP=''; renderChars(); break;
    case 'camp-tab': campTab(control.dataset.kanTab); break;
    case 'camp-photo-remove': removePhoto('camp',control.dataset.kanId); break;
    case 'camp-unlink-char': unlinkChar(control.dataset.kanId); break;
    case 'camp-link-char': linkChar(control.dataset.kanId); break;
    case 'camp-delete-session': delSessao(control.dataset.kanId); break;
    case 'camp-delete-npc': delNpc(control.dataset.kanId); break;
    case 'camp-delete-object': delObj(control.dataset.kanId); break;
    case 'camp-delete-creature': delCria(control.dataset.kanId); break;
    case 'camp-creature-photo-remove': removePhoto('creature',control.dataset.kanId,control.dataset.kanKey); break;
    case 'camp-edit-homebrew': editHomebrew(control.dataset.kanId); break;
    case 'camp-delete-homebrew': delHomebrew(control.dataset.kanId); break;
    case 'camp-save-homebrew': saveHomebrew(control.dataset.kanId); break;
    case 'scene-edit-stop': event.stopPropagation(); editScene(control.dataset.kanId); break;
    case 'scene-delete-stop': event.stopPropagation(); deleteScene(control.dataset.kanId); break;
    case 'handout-edit': editHandout(control.dataset.kanId); break;
    case 'handout-delete': deleteHandout(control.dataset.kanId); break;
    case 'scene-save': saveScene(control.dataset.kanId); break;
    case 'handout-save': saveHandout(control.dataset.kanId); break;
    case 'initiative-delete': delInit(control.dataset.kanId); break;
    case 'board-extension-counter-reset': boardResetExtensionCounter(control.dataset.kanId); break;
    case 'board-extension-item-add': boardAddExtensionItem(control.dataset.kanId); break;
    case 'board-extension-item-delete': boardDeleteExtensionItem(control.dataset.kanId,control.dataset.kanKey); break;
    case 'board-extension-note-save': boardSaveExtensionNote(control.dataset.kanId); break;
    case 'board-extension-delete': boardDeleteExtension(control.dataset.kanId); break;
    case 'board-save-token-resource': if (BOARD.selectedToken) boardSaveResource('token',BOARD.selectedToken); break;
    case 'board-extension-counter-minus': boardAdjustExtensionCounter(control.dataset.kanId,-1); break;
    case 'board-extension-counter-plus': boardAdjustExtensionCounter(control.dataset.kanId,1); break;
    case 'board-combat-edit': boardCombatEdit(Number(control.dataset.kanIndex)); break;
    case 'board-combat-remove': boardCombatRemove(Number(control.dataset.kanIndex)); break;
    case 'board-homebrew-add': addHomebrew(); setTimeout(boardRenderLibrary,100); break;
    case 'board-homebrew-edit': editHomebrew(control.dataset.kanId); break;
    case 'camp-delete-confirm': doDelCamp(control.dataset.kanId); break;
    case 'camp-open': openCamp(control.dataset.kanId); break;
    case 'camp-open-stop': event.stopPropagation(); openCamp(control.dataset.kanId); break;
    case 'camp-duplicate-stop': event.stopPropagation(); dupCamp(control.dataset.kanId); break;
    case 'camp-delete-stop': event.stopPropagation(); delCamp(control.dataset.kanId); break;
    case 'camp-export': exportCamp(control.dataset.kanId); break;
    case 'camp-print': printCamp(control.dataset.kanId); break;
    case 'camp-delete': delCamp(control.dataset.kanId); break;
    case 'board-open-scene': openBoard(control.dataset.kanId); break;
    case 'char-delete-confirm': doDelChar(control.dataset.kanId); break;
    case 'camp-dice-history-refresh': refreshCampDiceHistory(control.dataset.kanId); break;
    case 'board-open-scene-stop': event.stopPropagation(); openBoard(control.dataset.kanId); break;
    case 'copy-text': copyText(control.dataset.kanText || ''); break;
    case 'select-input-on-click': if (control.select) control.select(); break;
    case 'campaign-invite-copy-link': kmsCopyInviteText(document.getElementById('kmsInviteLink')?.value || ''); break;
    case 'campaign-invite-copy-code': kmsCopyInviteText(control.dataset.kanText || ''); break;
    case 'search-result-open': closeModal(); if (control.dataset.kanKind === 'char') openChar(control.dataset.kanId); else if (control.dataset.kanKind === 'camp') openCamp(control.dataset.kanId); break;
    case 'board-close': closeBoard(); break;
  }
});
