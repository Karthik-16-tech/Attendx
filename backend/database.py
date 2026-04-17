import os
from pathlib import Path
from dotenv import load_dotenv
from urllib.parse import urlparse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Load environment from backend/.env regardless of current working directory.
_CURRENT_DIR = Path(__file__).resolve().parent
_ROOT_DIR = _CURRENT_DIR.parent
load_dotenv(dotenv_path=_CURRENT_DIR / ".env")
load_dotenv(dotenv_path=_ROOT_DIR / ".env")

# environment pieces (may be used to construct full URL)
DB_HOST = os.getenv("DB_HOST")
DB_PORT = os.getenv("DB_PORT")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME")
DB_ENGINE = os.getenv("DB_ENGINE", "").strip().lower()

DATABASE_URL = os.getenv("DATABASE_URL")

def _normalize_database_url(raw_url: str | None) -> str | None:
    """Normalize various DATABASE_URL forms into a SQLAlchemy-ready URL.

    Accepts forms like:
      - host:port/dbname
      - postgresql://host:port/dbname
      - postgresql://user:pass@host:port/dbname

    If credentials are missing but available via env vars, they are inserted.
    Returns None if no information is available.
    """
    if not raw_url:
        return None

    url = raw_url.strip()

    # ensure a scheme exists
    if "://" not in url:
        if DB_ENGINE in {"mysql", "mysql+pymysql", "mariadb"}:
            url = "mysql+pymysql://" + url
        else:
            url = "postgresql://" + url

    # if credentials are missing and env vars provide them, insert them
    try:
        parsed = urlparse(url)
    except Exception:
        return url

    if not parsed.username and DB_USER:
        scheme = parsed.scheme or ("mysql+pymysql" if DB_ENGINE in {"mysql", "mysql+pymysql", "mariadb"} else "postgresql")
        netloc = f"{DB_USER}"
        if DB_PASSWORD:
            netloc += f":{DB_PASSWORD}"
        netloc += f"@{parsed.hostname or ''}"
        if parsed.port:
            netloc += f":{parsed.port}"
        # rebuild minimal URL
        path = parsed.path or ""
        url = f"{scheme}://{netloc}{path}"

    return url

normalized = _normalize_database_url(DATABASE_URL)
if normalized:
    print(f"DEBUG: Loaded DATABASE_URL: {normalized}")
else:
    print("DEBUG: No DATABASE_URL provided; attempting to build from DB_* env vars")
    # fallback: build from individual env vars if present
    if DB_HOST:
        is_mysql = DB_ENGINE in {"mysql", "mysql+pymysql", "mariadb"}
        default_port = "3306" if is_mysql else "5432"
        scheme = "mysql+pymysql" if is_mysql else "postgresql"

        # Handle port carefully - could be "5432" or "5432:5432" or part of host
        port = default_port
        host = DB_HOST.split(':')[0]  # Extract clean host (remove any port from host)
        
        if DB_PORT:
            # Extract the actual port number from various formats
            port_str = str(DB_PORT).split(':')[-1].strip()
            if port_str.isdigit():
                port = port_str
        
        user_part = f"{DB_USER}:{DB_PASSWORD}@" if DB_USER else ""
        dbname = DB_NAME or ("railway" if is_mysql else "postgres")
        normalized = f"{scheme}://{user_part}{host}:{port}/{dbname}"
        print(f"DEBUG: Built DATABASE_URL: {normalized}")

# If still no configuration, fall back to a local SQLite file for easy local development
if not normalized:
    normalized = "sqlite:///./attendx.db"
    print("DEBUG: No DB config found — falling back to local SQLite at ./attendx.db")

# Adjust connect args depending on the DB scheme
connect_args = {}
if normalized.startswith("postgresql://") or normalized.startswith("postgres://"):
    # Parse the URL to detect if using connection pooler
    try:
        from urllib.parse import urlparse
        parsed_url = urlparse(normalized)
        
        # Check if using Supabase connection pooler (port 6543)
        is_pooler = parsed_url.port == 6543
        
        # Production-grade connection settings for Supabase + Render
        connect_timeout = int(os.getenv("SQLALCHEMY_CONNECT_TIMEOUT", "30"))
        
        if is_pooler:
            # Connection pooler settings (for Render deployments)
            connect_args = {
                "connect_timeout": connect_timeout,
                "sslmode": "require",
                "keepalives": 0,  # Pooler handles keepalives
            }
            print("[Database] Using Supabase Connection Pooler (port 6543)")
        else:
            # Direct connection settings
            connect_args = {
                "connect_timeout": connect_timeout,
                "sslmode": "require",
                "keepalives": 1,
                "keepalives_idle": 30,
                "keepalives_interval": 10,
                "keepalives_count": 5,
            }
            print("[Database] Using direct PostgreSQL connection (port 5432)")
    except Exception as e:
        print(f"[Database] Warning: Could not parse URL: {e}")
        connect_args = {
            "connect_timeout": 30,
            "sslmode": "require",
        }
elif normalized.startswith("mysql://") or normalized.startswith("mysql+pymysql://"):
    connect_timeout = int(os.getenv("SQLALCHEMY_CONNECT_TIMEOUT", "15"))
    connect_args = {
        "connect_timeout": connect_timeout,
        "read_timeout": 30,
        "write_timeout": 30,
        "charset": "utf8mb4",
        "autocommit": False,
    }
    print("[Database] Using MySQL connection")

# Read pool configuration from environment
pool_size = int(os.getenv("SQLALCHEMY_POOL_SIZE", "5"))
max_overflow = int(os.getenv("SQLALCHEMY_MAX_OVERFLOW", "10"))
pool_recycle = int(os.getenv("SQLALCHEMY_POOL_RECYCLE", "1800"))  # 30 min instead of 1 hour
pool_pre_ping = os.getenv("SQLALCHEMY_POOL_PRE_PING", "true").lower() == "true"
pool_timeout = int(os.getenv("SQLALCHEMY_POOL_TIMEOUT", "20"))

engine_kwargs = {
    "echo": False,
    "pool_pre_ping": pool_pre_ping,  # Verify connection before use
    "pool_recycle": pool_recycle,  # Recycle connections after 1 hour
    "connect_args": connect_args,
}

# Only apply pool sizing options for non-SQLite backends
if not normalized.startswith("sqlite:"):
    engine_kwargs.update({
        "pool_size": pool_size,
        "max_overflow": max_overflow,
        "pool_timeout": pool_timeout,
    })

engine = create_engine(
    normalized,
    **engine_kwargs,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()
