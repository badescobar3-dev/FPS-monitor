const { app, BrowserWindow, ipcMain, screen, Menu, Tray, globalShortcut } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');
const PerformanceMonitor = require('./scripts/performance-monitor');
const DataLogger = require('./scripts/data-logger');

class FPSMonitorApp {
    constructor() {
        this.mainWindow = null;
        this.overlayWindow = null;
        this.performanceMonitor = new PerformanceMonitor();
        this.dataLogger = new DataLogger();
        this.isOverlayVisible = false;
        this.settings = this.loadSettings();
        
        // Performance data
        this.performanceData = {
            fps: 0,
            cpu: 0,
            gpu: 0,
            ram: 0,
            history: []
        };
    }

    loadSettings() {
        const settingsPath = path.join(app.getPath('userData'), 'settings.json');
        try {
            if (fs.existsSync(settingsPath)) {
                return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
        
        // Default settings
        return {
            overlay: {
                position: { x: 10, y: 10 },
                size: { width: 200, height: 120 },
                opacity: 0.8,
                alwaysOnTop: true,
                showFPS: true,
                showCPU: true,
                showGPU: true,
                showRAM: true
            },
            monitoring: {
                updateInterval: 1000,
                historyLength: 100,
                enableLogging: true
            }
        };
    }

    saveSettings() {
        const settingsPath = path.join(app.getPath('userData'), 'settings.json');
        try {
            fs.writeFileSync(settingsPath, JSON.stringify(this.settings, null, 2));
        } catch (error) {
            console.error('Error saving settings:', error);
        }
    }

    createMainWindow() {
        this.mainWindow = new BrowserWindow({
            width: 800,
            height: 600,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, 'preload.js')
            },
            icon: path.join(__dirname, 'assets/icon.svg'),
            title: 'FPS Monitor'
        });

        this.mainWindow.loadFile('index.html');

        // Hide to system tray instead of closing
        this.mainWindow.on('close', (event) => {
            if (!app.isQuiting) {
                event.preventDefault();
                this.mainWindow.hide();
            }
        });
    }

    createOverlayWindow() {
        const { position, size, opacity } = this.settings.overlay;
        
        this.overlayWindow = new BrowserWindow({
            width: size.width,
            height: size.height,
            x: position.x,
            y: position.y,
            frame: false,
            alwaysOnTop: true,
            transparent: true,
            resizable: false,
            skipTaskbar: true,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                preload: path.join(__dirname, 'preload.js')
            }
        });

        this.overlayWindow.setOpacity(opacity);
        this.overlayWindow.loadFile('overlay.html');
        
        // Make the overlay clickthrough when not being configured
        this.overlayWindow.setIgnoreMouseEvents(true);
        
        this.overlayWindow.on('closed', () => {
            this.overlayWindow = null;
            this.isOverlayVisible = false;
        });
    }

    createSystemTray() {
        this.tray = new Tray(path.join(__dirname, 'assets/icon.svg'));
        
        const contextMenu = Menu.buildFromTemplate([
            {
                label: 'Show Main Window',
                click: () => {
                    if (this.mainWindow) {
                        this.mainWindow.show();
                    } else {
                        this.createMainWindow();
                    }
                }
            },
            {
                label: 'Toggle Overlay',
                click: () => this.toggleOverlay()
            },
            { type: 'separator' },
            {
                label: 'Exit',
                click: () => {
                    app.isQuiting = true;
                    app.quit();
                }
            }
        ]);
        
        this.tray.setContextMenu(contextMenu);
        this.tray.setToolTip('FPS Monitor');
    }

    toggleOverlay() {
        if (this.isOverlayVisible && this.overlayWindow) {
            this.overlayWindow.close();
            this.isOverlayVisible = false;
        } else {
            this.createOverlayWindow();
            this.isOverlayVisible = true;
        }
    }

    startPerformanceMonitoring() {
        // Start monitoring performance
        this.performanceMonitor.start();
        
        // Update performance data at specified interval
        setInterval(() => {
            this.updatePerformanceData();
        }, this.settings.monitoring.updateInterval);
    }

    async updatePerformanceData() {
        try {
            // Get performance metrics
            const metrics = await this.performanceMonitor.getMetrics();
            
            this.performanceData = {
                fps: metrics.fps || 0,
                cpu: metrics.cpu || 0,
                gpu: metrics.gpu || 0,
                ram: metrics.ram || 0,
                timestamp: Date.now()
            };

            // Add to history
            this.performanceData.history.push({
                ...this.performanceData,
                timestamp: Date.now()
            });

            // Limit history length
            if (this.performanceData.history.length > this.settings.monitoring.historyLength) {
                this.performanceData.history.shift();
            }

            // Send data to windows
            if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                this.mainWindow.webContents.send('performance-update', this.performanceData);
            }
            
            if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
                this.overlayWindow.webContents.send('performance-update', this.performanceData);
            }

            // Log data if enabled
            if (this.settings.monitoring.enableLogging) {
                this.dataLogger.log(this.performanceData);
            }

        } catch (error) {
            console.error('Error updating performance data:', error);
        }
    }

    setupIPC() {
        // Settings management
        ipcMain.handle('get-settings', () => this.settings);
        
        ipcMain.handle('update-settings', (event, newSettings) => {
            this.settings = { ...this.settings, ...newSettings };
            this.saveSettings();
            
            // Apply overlay settings if changed
            if (this.overlayWindow && newSettings.overlay) {
                const { position, size, opacity } = newSettings.overlay;
                if (position) this.overlayWindow.setPosition(position.x, position.y);
                if (size) this.overlayWindow.setSize(size.width, size.height);
                if (opacity) this.overlayWindow.setOpacity(opacity);
            }
            
            return this.settings;
        });

        // Overlay control
        ipcMain.handle('toggle-overlay', () => {
            this.toggleOverlay();
            return this.isOverlayVisible;
        });

        // Performance data
        ipcMain.handle('get-performance-data', () => this.performanceData);
        
        // Export logs
        ipcMain.handle('export-logs', async () => {
            return await this.dataLogger.export();
        });

        // Clear logs
        ipcMain.handle('clear-logs', async () => {
            return await this.dataLogger.clear();
        });
    }

    setupGlobalShortcuts() {
        // Global shortcut to toggle overlay
        globalShortcut.register('Ctrl+Shift+F', () => {
            this.toggleOverlay();
        });
    }

    init() {
        app.whenReady().then(() => {
            this.createMainWindow();
            this.createSystemTray();
            this.setupIPC();
            this.setupGlobalShortcuts();
            this.startPerformanceMonitoring();

            app.on('activate', () => {
                if (BrowserWindow.getAllWindows().length === 0) {
                    this.createMainWindow();
                }
            });
        });

        app.on('window-all-closed', () => {
            if (process.platform !== 'darwin') {
                app.quit();
            }
        });

        app.on('will-quit', () => {
            globalShortcut.unregisterAll();
        });
    }
}

// Initialize the application
const fpsMonitorApp = new FPSMonitorApp();
fpsMonitorApp.init();

module.exports = FPSMonitorApp;
