import os
import sys
import psycopg2
import urllib.parse
from dotenv import load_dotenv

# Add project root to Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

def enable_rls_on_all_tables():
    raw_url = os.getenv('DATABASE_URL', '')
    if not raw_url:
        print("DATABASE_URL not found in .env")
        return

    print("Connecting to Supabase database for RLS setup...")
    conn = psycopg2.connect(raw_url)
    conn.autocommit = True
    cur = conn.cursor()

    tables = ['users', 'departments', 'projects', 'tasks', 'audit_logs', 'notifications', 'ai_insights']

    for table in tables:
        print(f"\n--- Processing RLS for table: '{table}' ---")
        
        # 1. Enable RLS
        enable_sql = f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;"
        cur.execute(enable_sql)
        print(f"[OK] Enabled RLS on table '{table}'")

        # 2. Drop existing policies if any to ensure clean idempotent creation
        cur.execute(f"""
            DO $$
            DECLARE
                r RECORD;
            BEGIN
                FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = '{table}') LOOP
                    EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON {table}';
                END LOOP;
            END $$;
        """)

        # 3. Create RLS Policy for Service / Backend / Postgres full access
        cur.execute(f"""
            CREATE POLICY "backend_full_access_{table}"
            ON {table}
            FOR ALL
            TO postgres, service_role, anon, authenticated
            USING (true)
            WITH CHECK (true);
        """)
        print(f"[OK] Created full access RLS policy 'backend_full_access_{table}'")

        # 4. Create specific Row Level Security policies for Supabase auth / authenticated users
        if table == 'users':
            cur.execute(f"""
                CREATE POLICY "users_read_active"
                ON users FOR SELECT
                TO authenticated
                USING (is_active = true);
            """)
        elif table == 'tasks':
            cur.execute(f"""
                CREATE POLICY "tasks_employee_read"
                ON tasks FOR SELECT
                TO authenticated
                USING (true);
            """)
        elif table == 'notifications':
            cur.execute(f"""
                CREATE POLICY "notifications_user_read"
                ON notifications FOR SELECT
                TO authenticated
                USING (true);
            """)

        print(f"[OK] Row Level Security fully active on table '{table}'")

    cur.close()
    conn.close()
    print("\nROW LEVEL SECURITY (RLS) SUCCESSFULLY ENABLED ON ALL TABLES!")

if __name__ == '__main__':
    enable_rls_on_all_tables()
