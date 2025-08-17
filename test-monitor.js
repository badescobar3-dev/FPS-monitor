#!/usr/bin/env node

const PerformanceMonitor = require('./scripts/performance-monitor');
const DataLogger = require('./scripts/data-logger');

class TestMonitor {
    constructor() {
        this.monitor = new PerformanceMonitor();
        this.logger = new DataLogger();
        this.isRunning = false;
    }

    async start() {
        if (this.isRunning) return;
        
        console.log('🚀 Starting FPS Monitor Test...');
        this.isRunning = true;
        
        // Start the performance monitor
        this.monitor.start();
        
        // Set up interval to collect and display data
        this.interval = setInterval(async () => {
            try {
                const metrics = await this.monitor.getMetrics();
                console.log(`📊 Performance Metrics:`, {
                    FPS: `${metrics.fps}`,
                    CPU: `${metrics.cpu}%`,
                    RAM: `${metrics.ram}%`,
                    GPU: `${metrics.gpu}%`,
                    Time: new Date().toLocaleTimeString()
                });
                
                // Log the data
                await this.logger.log(metrics);
                
            } catch (error) {
                console.error('❌ Error collecting metrics:', error.message);
            }
        }, 2000); // Update every 2 seconds
        
        console.log('✅ Monitor started successfully!');
        console.log('📈 Collecting performance data every 2 seconds...');
        console.log('Press Ctrl+C to stop');
    }

    stop() {
        if (!this.isRunning) return;
        
        console.log('\n🛑 Stopping monitor...');
        this.isRunning = false;
        
        if (this.interval) {
            clearInterval(this.interval);
        }
        
        this.monitor.stop();
        console.log('✅ Monitor stopped');
    }
}

// Handle graceful shutdown
const testMonitor = new TestMonitor();

process.on('SIGINT', () => {
    testMonitor.stop();
    process.exit(0);
});

process.on('SIGTERM', () => {
    testMonitor.stop();
    process.exit(0);
});

// Start the test
testMonitor.start().catch(error => {
    console.error('❌ Failed to start monitor:', error);
    process.exit(1);
});