import os
import time
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'}

# Simple in-memory cache
cache = {
    "data": None,
    "last_fetched": 0,
    "expiry_seconds": 600  # 10 minutes cache
}

def fetch_and_parse_feed(force=False):
    now = time.time()
    if not force and cache["data"] and (now - cache["last_fetched"] < cache["expiry_seconds"]):
        return cache["data"], False

    try:
        req = urllib.request.Request(FEED_URL, headers=HEADERS)
        # Use a 10 second timeout
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
        
        namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(xml_data)
        
        entries = []
        item_id_counter = 0
        
        for entry in root.findall('atom:entry', namespaces):
            title = entry.find('atom:title', namespaces)
            date_str = title.text.strip() if title is not None else "Unknown Date"
            
            updated = entry.find('atom:updated', namespaces)
            updated_str = updated.text.strip() if updated is not None else ""
            
            link_elem = entry.find("atom:link[@rel='alternate']", namespaces)
            entry_link = link_elem.attrib['href'] if link_elem is not None else ""
            
            content_elem = entry.find('atom:content', namespaces)
            content_html = content_elem.text if content_elem is not None else ""
            
            soup = BeautifulSoup(content_html, 'html.parser')
            
            # Parse the content into individual release items
            items = []
            current_type = None
            current_description = []
            
            for child in soup.contents:
                # Check if this child is an h3 header (representing type of update)
                if getattr(child, 'name', None) == 'h3':
                    if current_type is not None:
                        desc_html = "".join([str(c) for c in current_description]).strip()
                        if desc_html:
                            # Extract plain text for tweets
                            item_soup = BeautifulSoup(desc_html, 'html.parser')
                            text_desc = item_soup.get_text().strip()
                            items.append({
                                'type': current_type,
                                'html': desc_html,
                                'text': text_desc
                            })
                    current_type = child.get_text().strip()
                    current_description = []
                else:
                    current_description.append(child)
                    
            # Add the final parsed item
            if current_type is not None:
                desc_html = "".join([str(c) for c in current_description]).strip()
                if desc_html:
                    item_soup = BeautifulSoup(desc_html, 'html.parser')
                    text_desc = item_soup.get_text().strip()
                    items.append({
                        'type': current_type,
                        'html': desc_html,
                        'text': text_desc
                    })
            elif current_description:
                desc_html = "".join([str(c) for c in current_description]).strip()
                if desc_html:
                    item_soup = BeautifulSoup(desc_html, 'html.parser')
                    text_desc = item_soup.get_text().strip()
                    items.append({
                        'type': 'Update',
                        'html': desc_html,
                        'text': text_desc
                    })
            
            # Form individual item structure for UI rendering
            for item in items:
                item_id_counter += 1
                entries.append({
                    'id': f"item-{item_id_counter}",
                    'date': date_str,
                    'updated': updated_str,
                    'link': entry_link,
                    'type': item['type'],
                    'html': item['html'],
                    'text': item['text']
                })
                
        cache["data"] = entries
        cache["last_fetched"] = now
        return entries, True
    except Exception as e:
        # If fetch fails and we have cached data, fallback to cache
        if cache["data"]:
            return cache["data"], False
        raise e

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases', methods=['GET'])
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    try:
        entries, was_refreshed = fetch_and_parse_feed(force=force_refresh)
        return jsonify({
            'success': True,
            'entries': entries,
            'refreshed': was_refreshed,
            'last_fetched': cache["last_fetched"]
        })
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5005, debug=True)
