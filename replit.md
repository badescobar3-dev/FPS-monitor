# Overview

FPS Monitor is a real-time performance monitoring application that tracks key system metrics including FPS (frames per second), CPU usage, GPU utilization, and RAM consumption. Originally designed as an Electron-based desktop application, it has been adapted to run as a web-based dashboard due to graphics library compatibility issues in the headless environment. The application now features a modern web interface with real-time data visualization and WebSocket connectivity for live performance updates.

## Recent Changes (August 17, 2025)
- **Architecture Migration**: Converted from Electron desktop app to web-based solution due to libgbm.so.1 library dependency issues in Replit environment
- **Web Dashboard**: Created responsive web interface with real-time charts and metrics display
- **WebSocket Integration**: Implemented Socket.IO for live performance data streaming
- **Environment Compatibility**: Enhanced DataLogger to work in both Electron and Node.js environments
- **Server Implementation**: Added Express.js server with API endpoints for log management

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Web Application Framework
The application is now built as a web-based solution using Node.js with Express.js server and Socket.IO for real-time communication. This architecture provides cross-platform compatibility and eliminates graphics library dependencies.

## Process Architecture
- **Web Server** (`server.js`): Express.js application serving the dashboard and API endpoints
- **Performance Monitor**: Core monitoring service collecting system metrics in real-time
- **WebSocket Server**: Socket.IO implementation providing live data streaming to connected clients
- **Web Dashboard** (`web-dashboard.html`): Responsive web interface with real-time charts and metrics display

## Legacy Desktop Components (Original Electron Implementation)
- **Main Process** (`main.js`): Original Electron main process (currently non-functional due to libgbm dependency issues)
- **Renderer Processes**: Original Electron UI components (`index.html`, `overlay.html`)
- **Preload Script** (`preload.js`): Original secure communication bridge for Electron

## Performance Monitoring System
The core monitoring functionality is implemented through specialized modules:
- **PerformanceMonitor** (`scripts/performance-monitor.js`): Collects real-time system metrics using Node.js OS APIs and platform-specific commands
- **DataLogger** (`scripts/data-logger.js`): Handles persistent storage of performance data in JSON format with buffered writing for efficiency

## User Interface Components
- **Main Dashboard**: Full-featured interface with real-time metrics, charts, and settings controls
- **Overlay Window**: Lightweight, always-on-top window displaying essential metrics with customizable visibility and positioning
- **Settings System**: JSON-based configuration storage in user data directory with real-time updates

## Data Flow Architecture
Performance data flows from the monitoring service through IPC channels to update both the main interface and overlay simultaneously. The system uses event-driven architecture with the main process broadcasting updates to all renderer processes.

## Window Management
The application manages multiple windows with different behaviors:
- Main window with standard desktop application features
- Overlay window with click-through capability, always-on-top positioning, and customizable transparency
- Global shortcuts and system tray integration for quick access

# External Dependencies

## Core Framework
- **Electron**: Desktop application framework providing cross-platform runtime and native OS integration

## UI Libraries
- **Font Awesome**: Icon library loaded via CDN for consistent iconography across the interface

## System Integration
- **Node.js OS Module**: Built-in module for accessing system information like CPU and memory usage
- **Child Process Module**: For executing platform-specific commands to gather GPU and advanced system metrics

## File System
- **Node.js FS Module**: For reading/writing configuration files and performance logs to user data directory

## Platform-Specific Commands
The application executes system commands based on the operating system to gather comprehensive performance metrics, particularly for GPU usage monitoring.