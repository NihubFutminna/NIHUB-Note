from flask import Flask, render_template, request, jsonify, send_file, send_from_directory
import os
import base64
import io
import tempfile
import markdown2
from PIL import Image
import uuid
from datetime import datetime

app = Flask(__name__, template_folder='app/templates', static_folder='app/static')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Production configuration
if os.environ.get('FLASK_ENV') == 'production':
    app.config['DEBUG'] = False
    app.config['TESTING'] = False
else:
    app.config['DEBUG'] = True

# In-memory storage for notes (not persistent)
notes_storage = {}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/favicon.ico')
def favicon():
    return send_from_directory(app.static_folder, 'images/logo.png', mimetype='image/png')

@app.route('/api/save-note', methods=['POST'])
def save_note():
    try:
        data = request.json
        note_id = data.get('note_id') or str(uuid.uuid4())
        content = data.get('content', '')
        title = data.get('title', 'Untitled Note')
        
        notes_storage[note_id] = {
            'title': title,
            'content': content,
            'created_at': datetime.now().isoformat(),
            'updated_at': datetime.now().isoformat()
        }
        
        return jsonify({'success': True, 'note_id': note_id})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/load-note/<note_id>')
def load_note(note_id):
    try:
        if note_id in notes_storage:
            return jsonify({'success': True, 'note': notes_storage[note_id]})
        else:
            return jsonify({'success': False, 'error': 'Note not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/upload-image', methods=['POST'])
def upload_image():
    try:
        file = request.files['image']
        if file:
            # Convert to base64 for embedding
            image_data = file.read()
            base64_image = base64.b64encode(image_data).decode('utf-8')
            mime_type = file.content_type
            
            return jsonify({
                'success': True,
                'image_url': f'data:{mime_type};base64,{base64_image}'
            })
        return jsonify({'success': False, 'error': 'No image provided'}), 400
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/upload-clipboard-image', methods=['POST'])
def upload_clipboard_image():
    try:
        data = request.json
        if data and 'image_data' in data:
            # Extract base64 data from data URL
            image_data = data['image_data']
            if image_data.startswith('data:'):
                return jsonify({
                    'success': True,
                    'image_url': image_data
                })
            else:
                return jsonify({'success': False, 'error': 'Invalid image data format'}), 400
        return jsonify({'success': False, 'error': 'No image data provided'}), 400
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/export-pdf', methods=['POST'])
def export_pdf():
    try:
        data = request.json
        content = data.get('content', '')
        title = data.get('title', 'Note')
        
        # Create HTML content for browser-based PDF generation
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>{title}</title>
            <style>
                body {{
                    font-family: 'Segoe UI', Arial, sans-serif;
                    line-height: 1.6;
                    margin: 40px;
                    color: #333;
                    background: white;
                }}
                h1, h2, h3, h4, h5, h6 {{
                    color: #2c3e50;
                    margin-top: 24px;
                    margin-bottom: 16px;
                }}
                p {{
                    margin-bottom: 16px;
                }}
                img {{
                    max-width: 100%;
                    height: auto;
                }}
                .note-title {{
                    font-size: 28px;
                    font-weight: bold;
                    margin-bottom: 30px;
                    color: #2c3e50;
                    border-bottom: 2px solid #3498db;
                    padding-bottom: 10px;
                }}
                @media print {{
                    body {{ margin: 20px; }}
                    .note-title {{ break-after: avoid; }}
                }}
            </style>
        </head>
        <body>
            <div class="note-title">{title}</div>
            <div class="note-content">{content}</div>
        </body>
        </html>
        """
        
        # Return HTML content for client-side PDF generation
        return jsonify({
            'success': True,
            'html_content': html_content,
            'title': title
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/export-markdown', methods=['POST'])
def export_markdown():
    try:
        data = request.json
        content = data.get('content', '')
        title = data.get('title', 'Note')
        
        # Convert HTML to Markdown (simplified conversion)
        # This is a basic implementation - you might want to use html2text for better conversion
        markdown_content = f"# {title}\n\n{content}"
        
        # Create temporary file
        with tempfile.NamedTemporaryFile(mode='w', suffix='.md', delete=False, encoding='utf-8') as tmp_file:
            tmp_file.write(markdown_content)
            
            return send_file(
                tmp_file.name,
                as_attachment=True,
                download_name=f'{title}.md',
                mimetype='text/markdown'
            )
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5003)
