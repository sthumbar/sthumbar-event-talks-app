# BigQuery Release Notes Tracker

A beautiful, modern web application built with Python Flask and vanilla HTML, JavaScript, and CSS that fetches the official Google Cloud BigQuery Release Notes feed, parses it, and displays it in a responsive glassmorphic dashboard. It also features a custom Tweet Composer to easily select and share any release note update on X/Twitter.

## Features

- 🔄 **Real-Time Sync**: Fetches the live XML feed directly from Google Cloud docs and handles connection issues gracefully.
- ⏱️ **Caching Layer**: Implements a simple in-memory caching mechanism (expires after 10 minutes) to keep loads instant and avoid rate limits, with a manual force refresh capability.
- 🔍 **Interactive Search**: Client-side full-text search with instant filter-as-you-type. Focus the search bar quickly by pressing the `/` key.
- 🏷️ **Type Filters**: Filter notes by update categories (Features, Changes, Issues, Breaking, Announcements) with live badge count indicators.
- 🐦 **Custom Tweet Composer Modal**: 
  - Automatically draft a formatted tweet with the title, date, update details, source link, and hashtags.
  - Interactive tweet compose area featuring a circular character count progress ring (up to 280 characters).
  - Quick-click hashtag chips (`#BigQuery`, `#GoogleCloud`, `#DataEngineering`, etc.) to append tags easily.
  - Launches Twitter's Web Intent to publish without needing API keys.
- 📋 **Share Actions**: Quick "Copy Link" to copy specific release updates directly to your clipboard with clean notification toasts.
- 📱 **Fully Responsive Layout**: Stunning UI optimized for mobile, tablet, and desktop monitors.

## Project Structure

- `app.py`: Backend Flask app that fetches and parses the XML feed, handles caching, and exposes the JSON API endpoint.
- `templates/index.html`: Main HTML template with responsive grid layout, SVG icons, filters, and Tweet Composer Modal.
- `static/css/style.css`: Clean vanilla stylesheet specifying color tokens, glassmorphism filters, scroll snap, and keyframe animations.
- `static/js/app.js`: Script for frontend logic, state management, search, filtering, and composer interactions.
- `requirements.txt`: Package dependencies list.

## Installation & Setup

1. **Clone or navigate** to the project directory:
   ```bash
   cd bq-releases-notes
   ```

2. **Set up a virtual environment** and install dependencies:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

3. **Run the application**:
   ```bash
   python app.py
   ```

4. Open your browser and navigate to:
   ```
   http://127.0.0.1:5000
   ```
