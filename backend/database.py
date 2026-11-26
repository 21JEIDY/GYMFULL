import os
import psycopg
from dotenv import load_dotenv

load_dotenv()

def obtener_conexion():
    database_url = os.getenv("DATABASE_URL")

    if database_url:
        return psycopg.connect(database_url, sslmode="require")

    password = os.getenv("DB_PASSWORD")

    if not password:
        raise RuntimeError("Falta configurar DB_PASSWORD o DATABASE_URL")

    return psycopg.connect(
        host="localhost",
        port=5432,
        dbname="GymFull",
        user="postgres",
        password=password
    )
