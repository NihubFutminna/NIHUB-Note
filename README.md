# NIHUBNote - Modern Web Notepad

A beautiful, modern web-based notepad application built with Python Flask, featuring rich text editing, dual themes, image support, and export capabilities.

## ✨ Features

- 🎨 **Dual Theme System**: Dark glassmorphism and light neomorphism themes
- ✍️ **Rich Text Editing**: Complete formatting toolbar with tables, lists, headings, and more
- 🖼️ **Advanced Image Support**: Drag & drop, paste from clipboard, or upload images
- 📱 **Responsive Design**: Seamless experience across desktop, tablet, and mobile
- 💾 **Smart Auto-save**: Intelligent saving with reduced notification frequency
- 📄 **Multiple Export Formats**: Export to PDF or Markdown
- ⚡ **Real-time Features**: Live word/character count and instant preview
- 🎯 **Keyboard Shortcuts**: Full support for standard formatting shortcuts
- 🌈 **Color Customization**: Text and highlight colors with visual labels
- ↩️ **Undo/Redo**: Complete editing history support
- 📊 **Table Support**: Insert and format tables with modern DOM manipulation
- 🚀 **Production Ready**: Docker containerization and Gunicorn WSGI server

## 🏗️ Project Structure

```
notepad-app/
├── app.py                      # Main Flask application with production config
├── wsgi.py                     # Production WSGI entry point
├── gunicorn.conf.py           # Gunicorn server configuration
├── Dockerfile                 # Docker containerization
├── .dockerignore             # Docker build optimization
├── requirements.txt          # Python dependencies
├── README.md                # Project documentation
├── pyvenv.cfg               # Virtual environment config
├── bin/                     # Virtual environment executables
├── lib/                     # Virtual environment libraries
└── app/
    ├── templates/
    │   └── index.html        # Single-page application template
    └── static/
        ├── css/
        │   └── style.css     # Dual-theme CSS with animations
        ├── js/
        │   └── script.js     # ModernNotepad class & functionality
        └── images/           # Logo and static images
            └── logo.png      # Application logo (user-provided)
```

## 🚀 Quick Start

### Development Mode

1. **Navigate to project directory**:
   ```bash
   cd /Users/johnolorunsogo/Projects/notepad-app
   ```

2. **Run the development server**:
   ```bash
   ./bin/python app.py
   ```

3. **Access the app**:
   Open `http://localhost:5000` in your browser

### Production Mode

1. **Using Gunicorn**:
   ```bash
   ./bin/gunicorn -c gunicorn.conf.py wsgi:app
   ```

2. **Using Docker**:
   ```bash
   # Build the container
   docker build -t nihub-notepad .
   
   # Run the container
   docker run -p 8080:8080 nihub-notepad
   ```

3. **Access production app**:
   Open `http://localhost:8080` in your browser
## 📋 Usage Guide

### Theme Switching
- Click the theme toggle button (🌙/☀️) in the top-right corner
- **Dark Theme**: Modern glassmorphism design with gradient backgrounds
- **Light Theme**: Clean neomorphism design with soft shadows
- Theme preference is automatically saved in browser storage

### Rich Text Editing
- **Text Formatting**: Bold, Italic, Underline, Strikethrough
- **Headings**: H1, H2, H3 for document structure  
- **Lists**: Bullet points and numbered lists
- **Alignment**: Left, Center, Right, Justify
- **Colors**: Text color and highlight color with descriptive labels
- **Links**: Insert and edit hyperlinks
- **Tables**: Insert formatted tables with modern DOM manipulation
- **Undo/Redo**: Complete editing history (Ctrl+Z/Ctrl+Y)

### Image Handling
- **Upload Button**: Click the image icon in toolbar
- **Drag & Drop**: Drag images directly into the editor
- **Clipboard Paste**: Copy images from other apps and paste (Ctrl+V)
- **Supported Formats**: JPEG, PNG, GIF, WebP (up to 16MB)

### Saving & Exporting
- **Smart Auto-save**: Automatic saving with reduced notification frequency
- **Manual Save**: Click save button or use Ctrl+S
- **PDF Export**: Generate PDF with styling preserved
- **Markdown Export**: Clean markdown with image references

### Keyboard Shortcuts
- `Ctrl/Cmd + S`: Save note
- `Ctrl/Cmd + B`: Bold text
- `Ctrl/Cmd + I`: Italic text  
- `Ctrl/Cmd + U`: Underline text
- `Ctrl/Cmd + Z`: Undo
- `Ctrl/Cmd + Y`: Redo
- `Ctrl/Cmd + V`: Paste (including images)

## 🔧 Technical Architecture

### Backend Stack
- **Framework**: Flask 3.0.0 with production configuration
- **WSGI Server**: Gunicorn with gevent workers
- **Image Processing**: Pillow (PIL) for image manipulation
- **PDF Generation**: WeasyPrint for styled PDF export
- **Markdown**: markdown2 for clean markdown export
- **File Detection**: python-magic for MIME type validation

### Frontend Technologies
- **Styling**: Modern CSS with CSS Grid, Flexbox, and CSS Variables
- **Themes**: Dual theme system (glassmorphism/neomorphism)
- **Editor**: ContentEditable with modern DOM manipulation
- **JavaScript**: ES6+ class-based architecture (ModernNotepad)
- **Icons**: Font Awesome 6
- **Fonts**: Inter (Google Fonts)

### Production Features
- **Container**: Docker with Python 3.13-slim base
- **Security**: Non-root user, security headers, input validation
- **Monitoring**: Health checks and structured logging
- **Performance**: Optimized builds and gevent async workers

## 🌐 Browser Compatibility

- **Chrome/Chromium**: 88+ (recommended)
- **Firefox**: 87+
- **Safari**: 14+
- **Edge**: 88+

*Note: Clipboard image pasting requires modern browsers with Clipboard API support*

## ⚠️ Important Notes

### Data Persistence
- **Memory Storage**: Notes stored in server memory only
- **Session Based**: Data lost when server restarts
- **Export Recommended**: Use PDF/Markdown export for permanent storage
- **Single User**: Designed for individual use

### Limitations
- **File Size**: 16MB maximum per image
- **Concurrent Users**: Not designed for multi-user scenarios
- **Database**: No persistent database storage
- **Offline**: Requires active server connection

## 🎨 Customization

### Theme Customization
Edit `app/static/css/style.css`:
```css
:root {
  --primary-color: #your-color;
  --background-color: #your-background;
  /* Modify CSS variables for custom themes */
}
```

### Adding Features
Edit `app/static/js/script.js`:
- Extend the `ModernNotepad` class
- Add new toolbar functions
- Implement custom keyboard shortcuts
- Enhance export functionality

## 🚀 Production Deployment

### Environment Configuration
```bash
# Set production environment
export FLASK_ENV=production

# Optional: Custom port
export PORT=8080
```

### Docker Deployment
```bash
# Build production image
docker build -t nihub-notepad:latest .

# Run with environment variables
docker run -p 8080:8080 \
  -e FLASK_ENV=production \
  -e PORT=8080 \
  nihub-notepad:latest
```

### Production Considerations
1. **Reverse Proxy**: Use Nginx for static file serving
2. **SSL/TLS**: Implement HTTPS for secure connections
3. **Database**: Add PostgreSQL/MySQL for persistence
4. **Authentication**: Implement user management system
5. **File Storage**: Use cloud storage for images
6. **Monitoring**: Add application performance monitoring

## 🐳 Docker Configuration

The included Dockerfile provides:
- **Multi-stage build** for optimized image size
- **Security hardening** with non-root user
- **Health checks** for container monitoring
- **Production-ready** Gunicorn configuration
- **Environment flexibility** for different deployments

## 🛠️ Development

### Adding New Features
1. Backend API: Add endpoints in `app.py`
2. Frontend: Extend ModernNotepad class in `script.js`
3. Styling: Update theme variables in `style.css`
4. Testing: Test across both themes and browsers

### Debugging
```bash
# Enable debug mode
export FLASK_ENV=development
./bin/python app.py

# Check logs
docker logs [container-name]
```

## 📄 License

This project is open source and available under the MIT License.

---

**NIHUBNote** - Where modern design meets powerful functionality. Perfect for note-taking, document drafting, and creative writing with a beautiful, distraction-free interface.
