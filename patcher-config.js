/* Cấu hình trang vá. Khi có bản dịch mới chỉ cần đổi file ở đây. */
window.PATCHER_CONFIG = {
  gameVersion: '1.0.9',
  patchVersion: 'v1.0.9-vi1',
  updated: '09/12/2026',
  patches: [
    { sourceName: 'Boundless Black 2 v1.0.9 (tiếng Anh)', sourceCrc: '362B6CC1',
      targetCrc: 'FA0A69E2', outputName: 'Boundless Black 2 v1.0.9 -VH-COMPLETE.nds',
      file: 'patches/vi-from-en-1.0.9.xdelta', sizeMB: '3,7' },
    { sourceName: 'Pokémon Black 2 (USA, Europe) gốc', sourceCrc: 'D4427FD1',
      targetCrc: 'FA0A69E2', outputName: 'Boundless Black 2 v1.0.9 -VH-COMPLETE.nds',
      file: 'patches/vi-from-clean-1.0.9.xdelta', sizeMB: '80' }
  ]
};
