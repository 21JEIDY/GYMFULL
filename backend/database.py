import os
import psycopg
from dotenv import load_dotenv

load_dotenv()

def obtener_conexion():
    password = os.getenv("DB_PASSWORD")

    if not password:
        raise RuntimeError("Falta configurar DB_PASSWORD en el archivo .env")

    conexion = psycopg.connect(
        host="localhost",
        port=5432,
        dbname="GymFull",
        user="postgres",
        password=password
    )

    return conexion
