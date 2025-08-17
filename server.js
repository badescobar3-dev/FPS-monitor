#!/usr/bin/env node

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const PerformanceMonitor = require('./scripts/performance-monitor');
const DataLogger = require('./scripts/data-logger');

class FPSMonitorServer {
    constructor() {
        this.app = express();
        this.server = http.createServer(this.app);
        this.io = socketIo(this.server, {
            cors: {
                origin: "*",
                methods: ["GET", "POST"]
            }
        });
        
        this.monitor = new PerformanceMonitor();
        this.logger = new DataLogger();
        this.connectedClients = new Set();
        
        this.setupExpress();
        this.setupSocketIo();
        this.startMonitoring();
    }

    setupExpress() {
        // Serve static files
        this.app.use(express.static(path.join(__dirname, 'public')));
        this.app.use(express.json());

        // Serve the main dashboard
        this.app.get('/', (req, res) => {
            res.sendFile(path.join(__dirname, 'web-dashboard.html'));
        });

        // API endpoints
        this.app.get('/api/performance', async (req, res) => {
            try {
                const metrics = await this.monitor.getMetrics();
                res.json(metrics);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.get('/api/logs/export', async (req, res) => {
            try {
                const result = await this.logger.exportLogs();
                res.json(result);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });

        this.app.delete('/api/logs', async (req, res) => {
            try {
                const result = await this.logger.clearLogs();
                res.json(result);
            } catch (error) {
                res.status(500).json({ error: error.message });
            }
        });
    }

    setupSocketIo() {
        this.io.on('connection', (socket) => {
            console.log(`🔌 Client connected: ${socket.id}`);
            this.connectedClients.add(socket);

            socket.on('disconnect', () => {
                console.log(`🔌 Client disconnected: ${socket.id}`);
                this.connectedClients.delete(socket);
            });

            // Send current performance data immediately
            this.sendCurrentMetrics(socket);
        });
    }

    async sendCurrentMetrics(socket = null) {
        try {
            const metrics = await this.monitor.getMetrics();
            
            if (socket) {
                socket.emit('performance-update', metrics);
            } else {
                this.io.emit('performance-update', metrics);
            }
            
            // Log the data
            await this.logger.log(metrics);
            
        } catch (error) {
            console.error('❌ Error getting metrics:', error);
        }
    }

    startMonitoring() {
        console.log('🚀 Starting performance monitoring...');
        this.monitor.start();

        // Send updates every second to connected clients
        this.monitoringInterval = setInterval(() => {
            if (this.connectedClients.size > 0) {
                this.sendCurrentMetrics();
            }
        }, 1000);
    }

    start(port = 5000) {
        this.server.listen(port, '0.0.0.0', () => {
            console.log(`🌐 FPS Monitor Server running on http://0.0.0.0:${port}`);
            console.log(`📊 Dashboard available at http://0.0.0.0:${port}`);
            console.log('✅ Ready to monitor performance!');
        });

        // Graceful shutdown
        process.on('SIGINT', () => {
            console.log('\n🛑 Shutting down server...');
            this.cleanup();
            process.exit(0);
        });

        process.on('SIGTERM', () => {
            console.log('\n🛑 Shutting down server...');
            this.cleanup();
            process.exit(0);
        });
    }

    cleanup() {
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
        }
        this.monitor.stop();
        this.server.close();
        console.log('✅ Server stopped gracefully');
    }
}

// Start the server
const server = new FPSMonitorServer();
server.start();