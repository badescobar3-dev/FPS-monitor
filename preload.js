const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Settings
    getSettings: () => ipcRenderer.invoke('get-settings'),
    updateSettings: (settings) => ipcRenderer.invoke('update-settings', settings),
    
    // Overlay control
    toggleOverlay: () => ipcRenderer.invoke('toggle-overlay'),
    
    // Performance data
    getPerformanceData: () => ipcRenderer.invoke('get-performance-data'),
    onPerformanceUpdate: (callback) => ipcRenderer.on('performance-update', callback),
    
    // Data management
    exportLogs: () => ipcRenderer.invoke('export-logs'),
    clearLogs: () => ipcRenderer.invoke('clear-logs'),
    
    // Remove listeners
    removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel)
});
