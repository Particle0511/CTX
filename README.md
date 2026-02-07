# CTX — Championship Trading Exchange

CTX (Championship Trading Exchange) is a full-stack trading exchange simulator where professional NBA players are represented as tradable assets, similar to stocks in a financial market. Users can buy and sell player shares, place market and limit orders, track live price movements, manage a portfolio, and view rankings through a modern, exchange-style interface.

The project is built as a realistic market simulation rather than a fantasy scoring system, focusing on trading workflows, order execution logic, portfolio persistence, and market behavior.

![LeBron James](apps/web/public/placeholders/player-placeholder.png)

---

## Problem Statement

Most sports platforms focus on statistics, highlights, or fantasy scoring systems with fixed rules.  
On the other hand, financial trading platforms focus only on traditional assets like stocks and crypto.

There is a gap for a system that:
- Treats athlete performance as a dynamic, tradable asset
- Simulates real market behavior instead of static scoring
- Allows users to think and act like traders rather than fantasy players
- Provides a professional trading terminal experience for learning and experimentation

Existing solutions do not combine sports analytics with realistic market mechanics such as live price movement, order execution, and portfolio tracking.

---

## Why CTX Was Built

CTX was built to explore how trading systems, market logic, and exchange-style workflows can be applied to sports data.  
The goal was to create a platform that feels closer to a real trading exchange rather than a game, while remaining simulation-based and safe for experimentation.

This project also serves as a deep technical exercise in:
- Designing trading flows (market vs limit orders)
- Handling real-time-like updates
- Maintaining consistent portfolio and order state
- Building scalable full-stack architecture as a solo developer

---

## Core Features

### Trading System
- Market Buy and Sell orders
- Limit Buy and Sell orders with pending execution
- Automatic order filling based on live simulated price
- Trade history and order tracking

### Market Simulation
- Continuous price updates via simulation loop
- Price volatility and directional movement
- Asset-based price tracking for NBA players

### Player Asset Page
- Live candlestick chart with volume
- Market and limit order placement
- Player statistics display (PPG, APG, RPG, FG%, 3P%)

### Portfolio & Rankings
- User balance and holdings tracking
- Net worth calculation
- Top assets leaderboard
- Top traders leaderboard (authentication protected)

### Admin Controls
- Market crash trigger
- Market pump trigger
- Market reset to base prices
- Role-based admin access

---

## Tech Stack

### Frontend
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion
- Lightweight Charts

### Backend
- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT-based Authentication
- Role-based access control (Admin)

---

## Architecture Overview

- Frontend and backend are maintained as separate applications
- REST APIs handle authentication, trading, portfolio, and market data
- Market prices are updated through a controlled simulation loop
- Limit orders remain pending until execution conditions are met
- All user data, trades, and orders are persisted in the database

---

## Project Scope (Current Version)

This version focuses on:
- Core trading mechanics
- Market and limit order execution
- Portfolio persistence
- Professional UI/UX

Advanced features such as order books, stop orders, alerts, and WebSocket-based live feeds are intentionally planned for future versions.

---

## Disclaimer

CTX is a simulation platform built for educational and experimental purposes only.  
It does not involve real money trading or official NBA data feeds.

---

## Author

Built solo as a full-stack project, covering system design, backend logic, database modeling, and frontend implementation.
