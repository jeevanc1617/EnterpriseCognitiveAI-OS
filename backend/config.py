import os
from datetime import timedelta
from dotenv import load_dotenv

# Load environment variables from root .env or local
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

class Config:
    SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'default-fallback-secret-key-2026')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'default-fallback-secret-key-2026')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)
    
    SUPABASE_URL = os.getenv('SUPABASE_URL', '')
    SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY', '')
    
    RAW_DB_URL = os.getenv('DATABASE_URL', '')
    if RAW_DB_URL and ('postgresql' in RAW_DB_URL or 'postgres' in RAW_DB_URL):
        db_url = RAW_DB_URL
        if db_url.startswith('postgres://'):
            db_url = db_url.replace('postgres://', 'postgresql+psycopg2://', 1)
        elif db_url.startswith('postgresql://') and '+psycopg' not in db_url:
            db_url = db_url.replace('postgresql://', 'postgresql+psycopg2://', 1)
        SQLALCHEMY_DATABASE_URI = db_url
    else:
        SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(os.path.dirname(__file__), 'app.db')
        
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Engine options for high-concurrency database connection pooling
    SQLALCHEMY_ENGINE_OPTIONS = {
        'pool_pre_ping': True,
        'pool_recycle': 300,
        'pool_timeout': 5,
        'pool_size': 10,
        'max_overflow': 10,
        'connect_args': {
            'connect_timeout': 5
        } if 'sqlite' not in SQLALCHEMY_DATABASE_URI else {}
    }
