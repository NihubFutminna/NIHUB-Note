# Production WSGI Server Configuration
import os
from app import app

if __name__ == "__main__":
    # Production configuration
    app.config['DEBUG'] = False
    app.config['ENV'] = 'production'
    
    # Security headers
    @app.after_request
    def after_request(response):
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['X-Frame-Options'] = 'DENY'
        response.headers['X-XSS-Protection'] = '1; mode=block'
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
        return response
    
    # Get port from environment variable or default to 8080
    port = int(os.environ.get('PORT', 8080))
    host = os.environ.get('HOST', '0.0.0.0')
    
    app.run(host=host, port=port, debug=False)
