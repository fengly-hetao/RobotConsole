'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

// 事件订阅（必须定义在 exposeInMainWorld 之前：
// 下面 onUpdateStatus / onSysrepairLine 等方法会直接调用它，
// 若等对象里的 on 属性定义完再用就已经晚了 —— 之前就是因此报 "on is not defined"。)
const ALLOWED_EVENTS = [
  'proc:log', 'proc:status', 'python:log', 'sys:info', 'term:data',
  'crash', 'progress', 'update:progress', 'update:status',
  'qq:downloadProgress', 'sysrepair:line'
];

function on(channel, cb) {
  if (!ALLOWED_EVENTS.includes(channel)) return () => {};
  const listener = (e, payload) => {
    try { cb(payload); } catch (err) { console.error('[preload] listener error', channel, err); }
  };
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('api', {
  appInfo: () => invoke('app:info'),

  ensureRuntime: () => invoke('runtime:ensure'),
  healthCheck: () => invoke('runtime:health'),
  listRuntimeFiles: (dir) => invoke('runtime:listFiles', dir),
  openRuntimeFolder: () => invoke('runtime:openFolder'),

  readFile: (rel) => invoke('file:read', rel),
  writeFile: (rel, content) => invoke('file:write', rel, content),
  readEnv: (rel) => invoke('env:read', rel),
  writeEnv: (rel, entries) => invoke('env:write', rel, entries),

  procStatus: () => invoke('proc:status'),
  startNapcat: (opts) => invoke('proc:startNapcat', opts),
  stopNapcat: () => invoke('proc:stopNapcat'),
  startBot: (opts) => invoke('proc:startBot', opts),
  stopBot: () => invoke('proc:stopBot'),

  detectPython: () => invoke('python:detect'),
  setupPython: () => invoke('python:setup'),

  readNetwork: () => invoke('network:read'),
  applyNetwork: (cfg) => invoke('network:apply', cfg),

  sysInfo: () => invoke('sys:info'),

  termCreate: () => invoke('term:create'),
  termWrite: (id, data) => invoke('term:write', id, data),
  termResize: (id, c, r) => invoke('term:resize', id, c, r),
  termKill: (id) => invoke('term:kill', id),

  getSettings: () => invoke('settings:get'),
  setSettings: (obj) => invoke('settings:set', obj),
  setSetting: (key, value) => invoke('settings:set', { [key]: value }),
  resetSettings: () => invoke('settings:reset'),

  pickFile: () => invoke('dialog:pickFile'),
  writePickedFile: (p, content) => invoke('file:writePicked', p, content),

  openExternal: (url) => invoke('shell:open', url),
  launchTool: (toolName) => invoke('tool:launch', toolName),
  queryUsage: (kind) => invoke('usage:query', kind),
  aboutData: () => invoke('about:data'),
  lastCrash: () => invoke('crash:last'),
  toggleFullscreen: () => invoke('win:toggleFullscreen'),
  exportCode: () => invoke('code:export'),
  importCode: () => invoke('code:import'),
  restoreCode: () => invoke('code:restore'),
  saveCookie: (cookie) => invoke('cookie:save', cookie),
  getPersona: () => invoke('persona:get'),
  savePersona: (data) => invoke('persona:save', data),
  exportPersona: () => invoke('persona:export'),
  importPersona: () => invoke('persona:import'),
  generatePersona: (input) => invoke('ai:generatePersona', input),
  gamesList: () => invoke('games:list'),
  checkUpdate: () => invoke('update:check'),
  downloadUpdate: (url, localBase) => invoke('update:download', url, localBase),
  openUpdatePage: (url) => invoke('update:openPage', url),
  runUpdateInstaller: (setupPath) => invoke('update:runInstaller', setupPath),
  backupList: () => invoke('backup:list'),
  backupRead: (id, file) => invoke('backup:read', id, file),
  backupApply: (id, file) => invoke('backup:apply', id, file),
  repairCode: () => invoke('code:repair'),
  markFeedbackDone: (id) => invoke('feedback:markDone', id),
  secStatus: () => invoke('sec:status'),
  secWhitelist: () => invoke('sec:whitelist'),
  aiWriteCode: (input) => invoke('ai:writeCode', input),
  pickImage: () => invoke('dialog:pickImage'),
  clearWallpaper: () => invoke('wallpaper:clear'),
  feedbackSubmit: (item) => invoke('feedback:submit', item),
  feedbackList: () => invoke('feedback:list'),
  audioList: () => invoke('audio:list'),
  audioUpload: () => invoke('audio:upload'),
  audioDelete: (name) => invoke('audio:delete', name),
  pickAudio: () => invoke('dialog:pickAudio'),
  cloneVoice: (opts) => invoke('audio:clone', opts),
  listTtsAudio: () => invoke('media:listTts'),
  listMusicAudio: () => invoke('media:listMusic'),
  msgDirGet: () => invoke('msgdir:get'),
  msgDirPreview: (d) => invoke('msgdir:preview', d),
  msgDirSet: (d) => invoke('msgdir:set', d),
  msgDirReset: () => invoke('msgdir:reset'),
  msgDirPick: () => invoke('msgdir:pick'),
  msgList: () => invoke('msg:list'),
  msgRead: (name) => invoke('msg:read', name),

  // 插件管理
  pluginsList: () => invoke('plugins:list'),
  pluginsSetEnabled: (type, name, enabled) => invoke('plugins:setEnabled', { type, name, enabled }),
  pluginsInstall: (type) => invoke('plugins:install', { type }),
  pluginsRemove: (type, name) => invoke('plugins:remove', { type, name }),
  pluginsOpenFolder: (type) => invoke('plugins:openFolder', type),

  // 系统清理助手
  cleanupScan: () => invoke('cleanup:scan'),
  cleanupUninstall: (item) => invoke('cleanup:uninstall', item),
  cleanupOpenDir: (item) => invoke('cleanup:openDir', item),
  cleanupOpenHuorong: () => invoke('cleanup:openHuorong'),
  cleanupPrepare: (item) => invoke('cleanup:prepare', item),
  cleanupKillProcs: (item) => invoke('cleanup:killProcs', item),
  cleanupStopServices: (item) => invoke('cleanup:stopServices', item),
  cleanupScanResiduals: (item) => invoke('cleanup:scanResiduals', item),
  cleanupCleanResiduals: (items) => invoke('cleanup:cleanResiduals', items),
  cleanupForceRemoveDir: (dir) => invoke('cleanup:forceRemoveDir', dir),

  // 系统文件修复
  sysrepairInfo: () => invoke('sysrepair:info'),
  sysrepairRun: (which) => invoke('sysrepair:run', which),
  onSysrepairLine: (cb) => on('sysrepair:line', cb),

  // 主页 AI 发送
  sendStatus: () => invoke('send:status'),
  sendMessage: (args) => invoke('send:message', args),

  // 工具：MD5
  md5: (text) => invoke('util:md5', text),

  // 账号登录管理
  accountState: () => invoke('account:state'),
  accountLogout: (account) => invoke('account:logout', { account }),

  // 命令速查
  commandsList: () => invoke('commands:list'),
  commandsText: () => invoke('commands:text'),

  // QQ 版本检测与更新向导
  qqCheck: (opts) => invoke('qq:check', opts),
  qqWizardSteps: () => invoke('qq:wizardSteps'),
  qqDownloadInstaller: (url, destDir) => invoke('qq:downloadInstaller', { url, destDir }),
  qqRunInstaller: (filePath) => invoke('qq:runInstaller', filePath),
  qqOpenDownloadPage: () => invoke('qq:openDownloadPage'),
  onQQDownloadProgress: (cb) => on('qq:downloadProgress', cb),
  onUpdateStatus: (cb) => on('update:status', cb),
  applyPatch: (patch) => invoke('update:applyPatch', { patch }),
  relaunch: () => invoke('app:relaunch'),
  onUpdateProgress: (cb) => on('update:progress', cb),

  // 事件订阅
  on
});
