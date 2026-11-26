# ===============================================================
# IMPORTACIONES
# ===============================================================

import os
import secrets
import smtplib
from jose import jwt, JWTError
from datetime import datetime, timedelta,timezone, date
from email.message import EmailMessage


from fastapi import (
    FastAPI,
    HTTPException,
    Request,
    Depends,
    Response
)

from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware


import bcrypt

from dotenv import load_dotenv
load_dotenv()

from backend.database import obtener_conexion

from backend.modelos import (
    Login,
    Registro,
    Rutina,
    RutinaEjercicio,
    RutinaEntrenador,
    SeleccionarEntrenador,
    AsignarRutina,
    EditarPerfil,
    Publicacion,
    EditarPublicacion,
    Reaccion,
    Comentario,
    recuperarPassword,
    restablecerPassword,
    PerfilFisico,
    ValoracionFisica,
    CrearUsuarioAdmin,
    CrearComunicado,
    RutinaPersonal,
    EditarUsuarioAdmin,
    CambiarEstadoComunicado
)
# LLAVE SECRETA DE JWT
SECRET_KEY = os.getenv("GYMFULL_SECRET_KEY")
ALGORITHM = "HS256"
if not SECRET_KEY:
    raise RuntimeError("Falta configurar la variable GYMFULL_SECRET_KEY")
ACCESS_TOKEN_EXPIRE_MINUTES = 60

def crear_token_acceso(datos: dict):
    datos_token = datos.copy()

    expiracion = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    datos_token.update({"exp": expiracion})

    token = jwt.encode(
        datos_token,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


def obtener_usuario_actual(request: Request):

    # Obtener el token de la cookie
    token = request.cookies.get("gymfull_session")

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Debes iniciar sesión"
        )

    try:
        # Verificar el token
        datos = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        id_usuario = int(datos.get("sub"))

    except (JWTError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Sesión inválida o expirada"
        )

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        cursor.execute("""
            SELECT id_usuario, id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if usuario is None or not usuario[2]:
            raise HTTPException(
                status_code=401,
                detail="Usuario inexistente o desactivado"
            )

        usuario_actual = {
            "id_usuario": usuario[0],
            "id_rol": usuario[1]
        }
        request.state.usuario_actual = usuario_actual
        return usuario_actual

    finally:
        cursor.close()
        conexion.close()


def requiere_rol(rol_requerido: int):

    def verificar_rol(request: Request):

        usuario = obtener_usuario_actual(request)

        if usuario["id_rol"] != rol_requerido:
            raise HTTPException(
                status_code=403,
                detail="No tienes permisos para acceder a este recurso"
            )

        return usuario

    return verificar_rol

 
# RECUPERACION DE CORREOS

EMAIL = os.getenv("EMAIL")
EMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD")

def enviar_correo_recuperacion(correo, token):

    enlace = f"http://localhost:8000/restablecer.html?token={token}"

    mensaje = EmailMessage()

    mensaje["Subject"] = "GymFull - Recuperación de contraseña"
    mensaje["From"] = EMAIL
    mensaje["To"] = correo

    mensaje.set_content(f"""
    Hola,

    GymFull recibió una solicitud de recuperación de contraseña.

    Ingresa al siguiente enlace para realizar el cambio de contraseña:

    {enlace}

    Este enlace tiene una duración limitada.

    Si tú no solicitaste recuperar tu contraseña, puedes ignorar este mensaje.

    Saludos,
    Equipo GymFull
    """)

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as servidor:

        servidor.login(EMAIL, EMAIL_PASSWORD)

        servidor.send_message(mensaje)

    

app = FastAPI(
    title="GymFull API",
    description="API del sistema de gestión GymFull",
    version="1.0.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

#Datos usuarios
usuario = []
pago = []
rutinas = []
caracteristicas = []





# =========================================================
# API
# =========================================================



# ============================================================
# AUTORIZACIÓN DE ADMINISTRADOR
# ============================================================

def requiere_admin(request: Request):
    """Valida el rol administrador usando la cookie JWT, nunca un header."""
    usuario = obtener_usuario_actual(request)
    if usuario["id_rol"] != 3:
        raise HTTPException(
            status_code=403,
            detail="No tienes permisos de administrador."
        )
    return usuario["id_usuario"]


def _consultar_propietario(tabla: str, columna_id: str, valor_id: int, columna_propietario: str):
    """Consulta segura de propietario para recursos que tienen dueño."""
    consultas_permitidas = {
        ("reservas_clases", "id_reserva", "id_usuario"),
        ("publicaciones", "id_publicacion", "id_usuario"),
        ("rutinas", "id_rutina", "id_entrenador"),
        ("rutinas", "id_rutina", "id_usuario"),
    }
    if (tabla, columna_id, columna_propietario) not in consultas_permitidas:
        raise HTTPException(status_code=500, detail="Validación de propiedad no configurada")
    conexion = obtener_conexion()
    cursor = conexion.cursor()
    try:
        cursor.execute(
            f"SELECT {columna_propietario} FROM {tabla} WHERE {columna_id} = %s",
            (valor_id,)
        )
        fila = cursor.fetchone()
        return fila[0] if fila else None
    finally:
        cursor.close()
        conexion.close()


async def verificar_acceso(request: Request):
    """Guardián común de todas las rutas API privadas de GymFull."""
    ruta = request.url.path
    metodo = request.method.upper()

    rutas_publicas = {
        ("GET", "/api"),
        ("POST", "/login"),
        ("POST", "/registro"),
        ("POST", "/recuperar_contraseña"),
        ("POST", "/restablecer_contraseña"),
        ("GET", "/clases"),
        ("GET", "/categorias"),
        ("GET", "/ejercicios"),
        ("GET", "/usuario/ejercicios"),
        ("GET", "/entrenadores"),
        ("GET", "/publicaciones"),
    }
    if (metodo, ruta) in rutas_publicas:
        return None

    usuario = obtener_usuario_actual(request)
    id_actual = usuario["id_usuario"]
    rol = usuario["id_rol"]

    # Permisos por sección.
    if ruta == "/usuarios" or ruta.startswith("/admin/"):
        if rol != 3:
            raise HTTPException(status_code=403, detail="Solo el administrador puede acceder a esta sección")
    elif ruta.startswith("/entrenador/"):
        if rol != 2:
            raise HTTPException(status_code=403, detail="Solo los entrenadores pueden acceder a esta sección")
    elif ruta == "/comunicados/para-mi":
        if rol not in (1, 2):
            raise HTTPException(status_code=403, detail="Esta sección es para usuarios y entrenadores")
    elif ruta == "/valoraciones-fisicas":
        if metodo == "POST" and rol != 2:
            raise HTTPException(status_code=403, detail="Solo un entrenador puede registrar valoraciones físicas")
        if metodo != "POST" and rol not in (1, 2):
            raise HTTPException(status_code=403, detail="No tienes permisos para consultar valoraciones físicas")
    elif ruta.startswith("/valoraciones-fisicas/"):
        if rol not in (1, 2):
            raise HTTPException(status_code=403, detail="No tienes permisos para consultar valoraciones físicas")
        id_objetivo = int(request.path_params.get("id_usuario", 0))
        if rol == 1 and id_objetivo != id_actual:
            raise HTTPException(status_code=403, detail="No puedes consultar valoraciones de otro usuario")
        if rol == 2:
            conexion = obtener_conexion()
            cursor = conexion.cursor()
            try:
                cursor.execute("""SELECT id_relacion FROM relaciones_entrenador
                    WHERE id_usuario = %s AND id_entrenador = %s
                    AND LOWER(estado) IN ('activo','activa','aceptado','aceptada','confirmado','confirmada')
                    LIMIT 1""", (id_objetivo, id_actual))
                if not cursor.fetchone():
                    raise HTTPException(status_code=403, detail="Ese usuario no está vinculado contigo")
            finally:
                cursor.close()
                conexion.close()
    elif (ruta.startswith("/usuario/") or ruta.startswith("/perfil") or
          ruta.startswith("/mis-reservas") or ruta.startswith("/reservar-clase") or
          ruta.startswith("/cancelar-reserva")):
        if rol != 1:
            raise HTTPException(status_code=403, detail="Esta función está disponible para usuarios")

    # Los identificadores de usuario/entrenador de la URL nunca son confiables.
    params = request.path_params or {}
    if rol != 3:
        if "id_usuario" in params and int(params["id_usuario"]) != id_actual:
            raise HTTPException(status_code=403, detail="No puedes consultar o modificar datos de otro usuario")
        if "id_entrenador" in params and int(params["id_entrenador"]) != id_actual:
            raise HTTPException(status_code=403, detail="No puedes actuar en nombre de otro entrenador")
        query_entrenador = request.query_params.get("id_entrenador")
        if query_entrenador and int(query_entrenador) != id_actual:
            raise HTTPException(status_code=403, detail="No puedes actuar en nombre de otro entrenador")

    # Validar IDs enviados en el cuerpo JSON (por ejemplo, id_usuario en publicaciones).
    datos = {}
    if metodo in ("POST", "PUT", "PATCH", "DELETE"):
        try:
            datos = await request.json()
        except Exception:
            datos = {}
        if isinstance(datos, dict):
            if ((rol == 1 or ruta == "/publicaciones") and datos.get("id_usuario") is not None
                    and int(datos["id_usuario"]) != id_actual):
                raise HTTPException(status_code=403, detail="No puedes enviar el ID de otro usuario")
            if rol == 2 and datos.get("id_entrenador") is not None and int(datos["id_entrenador"]) != id_actual:
                raise HTTPException(status_code=403, detail="No puedes enviar el ID de otro entrenador")

    # Comprobar propiedad de recursos identificados por un ID distinto al usuario.
    if rol != 3:
        if ruta.startswith("/cancelar-reserva/"):
            id_reserva = int(params.get("id_reserva", 0))
            propietario = _consultar_propietario("reservas_clases", "id_reserva", id_reserva, "id_usuario")
            if propietario != id_actual:
                raise HTTPException(status_code=403, detail="Esta reserva no te pertenece")

        if ruta.startswith("/publicaciones/") and metodo in ("PUT", "DELETE"):
            id_publicacion = int(params.get("id_publicacion", 0))
            propietario = _consultar_propietario("publicaciones", "id_publicacion", id_publicacion, "id_usuario")
            if propietario != id_actual:
                raise HTTPException(status_code=403, detail="Esta publicación no te pertenece")

        if ruta == "/entrenador/rutinas/detalle/" + str(params.get("id_rutina", "")):
            propietario = _consultar_propietario("rutinas", "id_rutina", int(params["id_rutina"]), "id_entrenador")
            if propietario != id_actual:
                raise HTTPException(status_code=403, detail="Esta rutina no pertenece a tu cuenta")

        if ruta.startswith("/usuario/rutinas/personales/detalle/"):
            propietario = _consultar_propietario("rutinas", "id_rutina", int(params["id_rutina"]), "id_usuario")
            if propietario != id_actual:
                raise HTTPException(status_code=403, detail="Esta rutina personal no te pertenece")

        if ruta.startswith("/usuario/rutinas/personales/") and metodo == "PUT":
            propietario = _consultar_propietario("rutinas", "id_rutina", int(params["id_rutina"]), "id_usuario")
            if propietario != id_actual:
                raise HTTPException(status_code=403, detail="Esta rutina personal no te pertenece")

    request.state.usuario_actual = usuario
    return usuario


@app.get("/api", dependencies=[Depends(verificar_acceso)])
def inicio():
    return {
        "mensaje": "Bienvenido a la API de GymFull"
    }

@app.post("/restablecer_contraseña", dependencies=[Depends(verificar_acceso)])
def restablecer_contraseña(datos: restablecerPassword):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # =====================================================
        # BUSCAR EL TOKEN
        # =====================================================

        cursor.execute("""
            SELECT
                id_usuario,
                fecha_expiracion
            FROM recuperar_contraseña
            WHERE token = %s
        """, (datos.token,))

        recuperacion = cursor.fetchone()

        if recuperacion is None:

            return {
                "exito": False,
                "mensaje": "El token no es válido"
            }

        id_usuario = recuperacion[0]
        fecha_expiracion = recuperacion[1]


        # =====================================================
        # VERIFICAR SI EL TOKEN EXPIRÓ
        # =====================================================

        if datetime.now() > fecha_expiracion:

            return {
                "exito": False,
                "mensaje": "El enlace de recuperación ha expirado"
            }


        # =====================================================
        # ENCRIPTAR LA NUEVA CONTRASEÑA
        # =====================================================

        password_hash = bcrypt.hashpw(
            datos.contraseña.encode("utf-8"),
            bcrypt.gensalt()
        ).decode("utf-8")


        # =====================================================
        # ACTUALIZAR CONTRASEÑA
        # =====================================================

        cursor.execute("""
            UPDATE usuarios
            SET "password" = %s
            WHERE id_usuario = %s
        """, (
            password_hash,
            id_usuario
        ))


        # =====================================================
        # ELIMINAR TOKEN
        # =====================================================

        cursor.execute("""
            DELETE FROM recuperar_contraseña
            WHERE token = %s
        """, (datos.token,))


        conexion.commit()


        return {
            "exito": True,
            "mensaje": "Contraseña actualizada correctamente"
        }


    except Exception as error:

        conexion.rollback()

        print("ERROR AL RESTABLECER CONTRASEÑA:", error)

        return {
            "exito": False,
            "mensaje": "No se pudo cambiar la contraseña"
        }


    finally:

        cursor.close()
        conexion.close()

@app.post("/recuperar_contraseña", dependencies=[Depends(verificar_acceso)])
def recuperarPassword(datos: recuperarPassword):
    conexion = obtener_conexion()
    cursor = conexion.cursor()
    
    try:
        
        cursor.execute("""
            SELECT id_usuario
            FROM usuarios
            WHERE LOWER(TRIM(correo)) = LOWER(TRIM(%s))
            """, (datos.correo,))
        usuario = cursor.fetchone()
        
        if usuario is None: 
            return {
                "exito" : False,
                "mensaje" : "el correo no fue encontrado"
            } 

        id_usuario = usuario[0]
        token = secrets.token_urlsafe(32)
        fecha_expiracion= datetime.now() + timedelta(minutes=30)
        
        cursor.execute("""
            INSERT INTO recuperar_contraseña
            (
                id_usuario,
                token,
                fecha_expiracion
            )
            VALUES (%s, %s, %s)
        """, (
            id_usuario,
            token,
            fecha_expiracion
        ))

        conexion.commit()

        enviar_correo_recuperacion(
            datos.correo,
            token
        )

        return {
            "exito": True,
            "mensaje": "Se envió un enlace de recuperación a tu correo"
        }

    except Exception as error:

        conexion.rollback()

        print("ERROR RECUPERANDO CONTRASEÑA:",error)

        return {
            "exito": False,
            "mensaje": "No se pudo enviar el correo"
        }

    finally:

        cursor.close()
        conexion.close()

@app.get("/usuarios", dependencies=[Depends(verificar_acceso)])
def obtener_usuarios():
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        cursor.execute("SELECT id_usuario,nombre,apellido,correo,telefono,estado,id_rol FROM usuarios ORDER BY id_usuario")
        return {"usuarios":cursor.fetchall()}
    finally:
        cursor.close(); conexion.close()

@app.post("/admin/usuarios", dependencies=[Depends(verificar_acceso)])
def crear_usuario_admin(datos: CrearUsuarioAdmin):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        nombre = datos.nombre.strip()
        apellido = datos.apellido.strip()
        correo = datos.correo.strip().lower()

        telefono = (
            datos.telefono.strip()
            if datos.telefono
            else None
        )

        if datos.id_rol not in (1, 2, 3):
            return {
                "exito": False,
                "mensaje": "El rol seleccionado no es válido."
            }

        cursor.execute(
            """
            SELECT id_usuario
            FROM usuarios
            WHERE correo = %s
            """,
            (correo,)
        )

        if cursor.fetchone():
            return {
                "exito": False,
                "mensaje": "El correo ya está registrado."
            }

        password_hash = bcrypt.hashpw(
            datos.password.encode("utf-8"),
            bcrypt.gensalt()
        ).decode("utf-8")

        cursor.execute(
            """
            INSERT INTO usuarios
            (
                nombre,
                apellido,
                correo,
                "password",
                telefono,
                id_rol
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING id_usuario
            """,
            (
                nombre,
                apellido,
                correo,
                password_hash,
                telefono,
                datos.id_rol
            )
        )

        id_usuario = cursor.fetchone()[0]

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Usuario creado correctamente.",
            "usuario": {
                "id_usuario": id_usuario,
                "nombre": nombre,
                "apellido": apellido,
                "correo": correo,
                "telefono": telefono,
                "id_rol": datos.id_rol
            }
        }

    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL CREAR USUARIO DESDE ADMIN:",
            error
        )

        return {
            "exito": False,
            "mensaje": "No se pudo crear el usuario.",
            "error": str(error)
        }

    finally:
        cursor.close()
        conexion.close()


# =========================================================
# EDITAR USUARIO DESDE ADMINISTRADOR
# =========================================================

@app.put("/admin/usuarios/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def editar_usuario_admin(
    id_usuario: int,
    datos: EditarUsuarioAdmin
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        nombre = datos.nombre.strip()
        apellido = datos.apellido.strip()
        correo = datos.correo.strip().lower()

        telefono = (
            datos.telefono.strip()
            if datos.telefono
            else None
        )


        if datos.id_rol not in (1, 2, 3):

            return {
                "exito": False,
                "mensaje": "El rol seleccionado no es válido."
            }


        # Verificar que el correo no pertenezca
        # a otro usuario

        cursor.execute(
            """
            SELECT id_usuario
            FROM usuarios
            WHERE correo = %s
            AND id_usuario <> %s
            """,
            (
                correo,
                id_usuario
            )
        )


        if cursor.fetchone():

            return {
                "exito": False,
                "mensaje": "El correo ya está registrado por otro usuario."
            }


        cursor.execute(
            """
            UPDATE usuarios
            SET
                nombre = %s,
                apellido = %s,
                correo = %s,
                telefono = %s,
                id_rol = %s
            WHERE id_usuario = %s
            """,
            (
                nombre,
                apellido,
                correo,
                telefono,
                datos.id_rol,
                id_usuario
            )
        )


        if cursor.rowcount == 0:

            return {
                "exito": False,
                "mensaje": "El usuario no existe."
            }


        conexion.commit()


        return {
            "exito": True,
            "mensaje": "Usuario actualizado correctamente."
        }


    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL EDITAR USUARIO:",
            error
        )

        return {
            "exito": False,
            "mensaje": "No se pudo actualizar el usuario.",
            "error": str(error)
        }


    finally:

        cursor.close()
        conexion.close()

# =========================================================
# OBTENER USUARIOS — ADMINISTRADOR
# =========================================================

@app.get("/admin/usuarios", dependencies=[Depends(verificar_acceso)])
def obtener_usuarios_admin(
    usuario_actual: dict = Depends(requiere_rol(3))
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute(
            """
            SELECT
                id_usuario,
                nombre,
                apellido,
                correo,
                telefono,
                id_rol,
                estado
            FROM usuarios
            ORDER BY id_usuario ASC
            """
        )

        usuarios = cursor.fetchall()

        lista_usuarios = []

        for usuario in usuarios:

            id_usuario = usuario[0]
            nombre = usuario[1]
            apellido = usuario[2]
            correo = usuario[3]
            telefono = usuario[4]
            id_rol = usuario[5]
            estado = usuario[6]

            if id_rol == 1:
                nombre_rol = "Usuario"

            elif id_rol == 2:
                nombre_rol = "Entrenador"

            elif id_rol == 3:
                nombre_rol = "Administrador"

            else:
                nombre_rol = "Sin rol"

            lista_usuarios.append({
                "id_usuario": id_usuario,
                "nombre": nombre,
                "apellido": apellido,
                "correo": correo,
                "telefono": telefono,
                "id_rol": id_rol,
                "rol": nombre_rol,
                "estado": estado
            })

        return {
            "exito": True,
            "usuarios": lista_usuarios,
            "total": len(lista_usuarios)
        }

    except Exception as error:

        print(
            "ERROR AL OBTENER USUARIOS:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudieron obtener los usuarios."
        )

    finally:

        cursor.close()
        conexion.close()

# =========================================================
# BLOQUEAR / DESBLOQUEAR USUARIO — ADMINISTRADOR
# =========================================================

@app.put("/admin/usuarios/{id_usuario}/estado", dependencies=[Depends(verificar_acceso)])
def cambiar_estado_usuario(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # Buscar estado actual
        cursor.execute(
            """
            SELECT estado, id_rol
            FROM usuarios
            WHERE id_usuario = %s
            """,
            (id_usuario,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return {
                "exito": False,
                "mensaje": "El usuario no existe."
            }

        estado_actual = usuario[0]
        id_rol = usuario[1]

        # Evitar bloquear administradores
        if id_rol == 3:
            return {
                "exito": False,
                "mensaje": "No puedes bloquear a un administrador."
            }

        # Cambiar estado
        nuevo_estado = not estado_actual

        cursor.execute(
            """
            UPDATE usuarios
            SET estado = %s
            WHERE id_usuario = %s
            """,
            (
                nuevo_estado,
                id_usuario
            )
        )

        conexion.commit()

        if nuevo_estado:
            mensaje = "Usuario desbloqueado correctamente."
        else:
            mensaje = "Usuario bloqueado correctamente."

        return {
            "exito": True,
            "mensaje": mensaje,
            "estado": nuevo_estado
        }

    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL CAMBIAR ESTADO DEL USUARIO:",
            error
        )

        return {
            "exito": False,
            "mensaje": "No se pudo cambiar el estado del usuario.",
            "error": str(error)
        }

    finally:

        cursor.close()
        conexion.close()

# =========================================================
# ELIMINAR USUARIO — ADMINISTRADOR
# =========================================================

@app.delete("/admin/usuarios/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def eliminar_usuario(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # Verificar que el usuario exista
        cursor.execute(
            """
            SELECT id_usuario, nombre, apellido, id_rol
            FROM usuarios
            WHERE id_usuario = %s
            """,
            (id_usuario,)
        )

        usuario = cursor.fetchone()

        if not usuario:
            return {
                "exito": False,
                "mensaje": "El usuario no existe."
            }

        id_rol = usuario[3]

        # Evitar eliminar administradores
        if id_rol == 3:
            return {
                "exito": False,
                "mensaje": "No puedes eliminar a un administrador."
            }

        # Eliminar usuario
        cursor.execute(
            """
            DELETE FROM usuarios
            WHERE id_usuario = %s
            """,
            (id_usuario,)
        )

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Usuario eliminado correctamente."
        }

    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL ELIMINAR USUARIO:",
            error
        )

        return {
            "exito": False,
            "mensaje": "No se pudo eliminar el usuario.",
            "error": str(error)
        }

    finally:

        cursor.close()
        conexion.close()


@app.post("/login", dependencies=[Depends(verificar_acceso)])
def login(datos: Login, response: Response):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                id_usuario,
                nombre,
                apellido,
                correo,
                "password",
                telefono,
                estado,
                id_rol
            FROM usuarios
            WHERE correo = %s
        """, (datos.correo,))

        usuario = cursor.fetchone()

        if usuario is None:
            return {
                "exito": False,
                "mensaje": "Correo o contraseña incorrectos"
            }

        password_guardada = usuario[4]

        if not bcrypt.checkpw(
            datos.password.encode("utf-8"),
            password_guardada.encode("utf-8")
        ):
            return {
                "exito": False,
                "mensaje": "Correo o contraseña incorrectos"
            }

        # Verificar si la cuenta está activa
        if not usuario[6]:
            return {
                "exito": False,
                "mensaje": "Tu cuenta está desactivada"
            }

        # Generar token JWT
        token = crear_token_acceso({
            "sub": str(usuario[0]),
            "rol": usuario[7]
        })

        # Guardar token en una cookie segura
        response.set_cookie(
            key="gymfull_session",
            value=token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/"
        )

        return {
            "exito": True,
            "mensaje": "Inicio de sesión correcto",
            "usuario": {
                "id_usuario": usuario[0],
                "nombre": usuario[1],
                "apellido": usuario[2],
                "correo": usuario[3],
                "telefono": usuario[5],
                "estado": usuario[6],
                "id_rol": usuario[7]
            }
        }

    finally:
        cursor.close()
        conexion.close()


@app.post("/registro", dependencies=[Depends(verificar_acceso)])
def registro(datos: Registro):
    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        correo = datos.correo.strip().lower()
        tipo_documento = datos.tipo_documento.strip().upper()
        numero_documento = datos.numero_documento.strip()

        # Validar tipo de documento
        tipos_documento_permitidos = ("CC", "TI", "CE", "PPT", "PEP", "PA")

        if tipo_documento not in tipos_documento_permitidos:
            return {
                "exito": False,
                "mensaje": "El tipo de documento seleccionado no es válido."
    }

        # Validar fecha de nacimiento
        hoy = date.today()

        if datos.fecha_nacimiento > hoy:
            return {
                "exito": False,
                "mensaje": "La fecha de nacimiento no puede ser futura."
            }

        edad = hoy.year - datos.fecha_nacimiento.year

        if (hoy.month, hoy.day) < (
            datos.fecha_nacimiento.month,
            datos.fecha_nacimiento.day
        ):
            edad -= 1

        if edad < 14:
            return {
                "exito": False,
                "mensaje": "No puedes registrarte. GymFull permite el ingreso únicamente a personas de 14 años o más."
            }

        
        # Validar peso y estatura
        if datos.peso_declarado <= 0:
            return {
                "exito": False,
                "mensaje": "El peso debe ser mayor que cero."
            }

        if datos.estatura_declarada <= 0 or datos.estatura_declarada > 2.5:
            return {
                "exito": False,
                "mensaje": "La estatura debe ingresarse en metros. Ejemplo: 1.60."
            }


        # Verificar correo duplicado
        cursor.execute(
            "SELECT id_usuario FROM usuarios WHERE correo = %s",
            (correo,)
        )

        if cursor.fetchone():
            return {
                "exito": False,
                "mensaje": "El correo ya está registrado."
            }

        # Verificar documento duplicado
        cursor.execute(
            "SELECT id_usuario FROM usuarios WHERE numero_documento = %s",
            (numero_documento,)
        )

        if cursor.fetchone():
            return {
                "exito": False,
                "mensaje": "El número de documento ya está registrado."
            }

        # El registro público siempre crea usuarios normales
        id_rol = 1

        password_hash = bcrypt.hashpw(
            datos.password.encode("utf-8"),
            bcrypt.gensalt()
        ).decode("utf-8")

        # Crear usuario
        cursor.execute("""
            INSERT INTO usuarios (
                nombre,
                apellido,
                correo,
                "password",
                telefono,
                id_rol,
                tipo_documento,
                numero_documento,
                fecha_nacimiento
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id_usuario
        """, (
            datos.nombre.strip(),
            datos.apellido.strip(),
            correo,
            password_hash,
            datos.telefono,
            id_rol,
            tipo_documento,
            numero_documento,
            datos.fecha_nacimiento
        ))

        id_usuario = cursor.fetchone()[0]

        # Crear perfil físico relacionado con el usuario
        cursor.execute("""
            INSERT INTO perfil_fisico (
                id_usuario,
                edad,
                peso_declarado,
                estatura_declarada,
                objetivo,
                condiciones_declaradas
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            id_usuario,
            edad,
            datos.peso_declarado,
            datos.estatura_declarada,
            datos.objetivo.strip(),
            datos.condiciones_declaradas
        ))

        # Guardar ambas operaciones
        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Cuenta creada correctamente.",
            "usuario": {
                "id_usuario": id_usuario,
                "nombre": datos.nombre,
                "apellido": datos.apellido,
                "correo": correo,
                "telefono": datos.telefono,
                "id_rol": id_rol
            }
        }

    except Exception as error:
        conexion.rollback()
        print("ERROR AL REGISTRAR USUARIO:", error)

        return {
            "exito": False,
            "mensaje": "No se pudo crear la cuenta."
        }

    finally:
        cursor.close()
        conexion.close()


@app.get("/clases", dependencies=[Depends(verificar_acceso)])
def obtener_clases():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                id_clase,
                nombre,
                descripcion,
                entrenador,
                fecha,
                hora,
                duracion,
                cupos_totales,
                cupos_disponibles,
                lugar,
                estado
            FROM clases
            ORDER BY fecha, hora
        """)

        clases = cursor.fetchall()

        return {
            "exito": True,
            "clases": [
                {
                    "id_clase": c[0],
                    "nombre": c[1],
                    "descripcion": c[2],
                    "entrenador": c[3],
                    "fecha": c[4],
                    "hora": c[5],
                    "duracion": c[6],
                    "cupos_totales": c[7],
                    "cupos_disponibles": c[8],
                    "lugar": c[9],
                    "estado": c[10]
                }
                for c in clases
            ]
        }

    finally:

        cursor.close()
        conexion.close()

@app.post("/reservar-clase/{id_clase}/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def reservar_clase(id_clase: int, id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # Verificar que la clase exista
        cursor.execute("""
            SELECT cupos_disponibles
            FROM clases
            WHERE id_clase = %s
        """, (id_clase,))

        clase = cursor.fetchone()

        if not clase:
            return {
                "exito": False,
                "mensaje": "La clase no existe"
            }

        # Verificar que todavía haya cupos
        if clase[0] <= 0:
            return {
                "exito": False,
                "mensaje": "No hay cupos disponibles"
            }

        # Verificar si el usuario ya reservó
        cursor.execute("""
            SELECT id_reserva
            FROM reservas_clases
            WHERE id_usuario = %s
            AND id_clase = %s
        """, (id_usuario, id_clase))

        reserva = cursor.fetchone()

        if reserva:
            return {
                "exito": False,
                "mensaje": "Ya tienes una reserva para esta clase"
            }

        # Crear la reserva
        cursor.execute("""
            INSERT INTO reservas_clases
            (id_usuario, id_clase)
            VALUES (%s, %s)
        """, (id_usuario, id_clase))

        # Descontar un cupo
        cursor.execute("""
            UPDATE clases
            SET cupos_disponibles = cupos_disponibles - 1
            WHERE id_clase = %s
        """, (id_clase,))

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Clase reservada correctamente"
        }

    except Exception as error:

        conexion.rollback()

        print("Error al reservar clase:", error)

        return {
            "exito": False,
            "mensaje": "Error al realizar la reserva"
        }

    finally:

        cursor.close()
        conexion.close()

@app.get("/mis-reservas/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_mis_reservas(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                r.id_reserva,
                c.id_clase,
                c.nombre,
                c.descripcion,
                c.entrenador,
                c.fecha,
                c.hora,
                c.duracion,
                c.lugar
            FROM reservas_clases r
            INNER JOIN clases c
                ON r.id_clase = c.id_clase
            WHERE r.id_usuario = %s
            ORDER BY c.fecha, c.hora
        """, (id_usuario,))

        reservas = cursor.fetchall()

        return {
            "exito": True,
            "reservas": [
                {
                    "id_reserva": r[0],
                    "id_clase": r[1],
                    "nombre": r[2],
                    "descripcion": r[3],
                    "entrenador": r[4],
                    "fecha": r[5],
                    "hora": r[6],
                    "duracion": r[7],
                    "lugar": r[8]
                }
                for r in reservas
            ]
        }

    finally:

        cursor.close()
        conexion.close()

@app.delete("/cancelar-reserva/{id_reserva}", dependencies=[Depends(verificar_acceso)])
def cancelar_reserva(id_reserva: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_clase
            FROM reservas_clases
            WHERE id_reserva = %s
        """, (id_reserva,))

        reserva = cursor.fetchone()

        if not reserva:
            return {
                "exito": False,
                "mensaje": "La reserva no existe"
            }

        id_clase = reserva[0]

        cursor.execute("""
            DELETE FROM reservas_clases
            WHERE id_reserva = %s
        """, (id_reserva,))

        cursor.execute("""
            UPDATE clases
            SET cupos_disponibles = cupos_disponibles + 1
            WHERE id_clase = %s
        """, (id_clase,))

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Reserva cancelada correctamente"
        }

    except Exception as error:

        conexion.rollback()

        print("Error al cancelar reserva:", error)

        return {
            "exito": False,
            "mensaje": "Error al cancelar la reserva"
        }

    finally:

        cursor.close()
        conexion.close()

@app.get("/categorias", dependencies=[Depends(verificar_acceso)])
def obtener_categorias():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        cursor.execute("""
            SELECT
                id_categoria,
                nombre,
                descripcion
            FROM categorias
            ORDER BY id_categoria
        """)

        categorias = cursor.fetchall()

        return {
            "categorias": [
                {
                    "id_categoria": c[0],
                    "nombre": c[1],
                    "descripcion": c[2]
                }
                for c in categorias
            ]
        }

    finally:
        cursor.close()
        conexion.close()

@app.get("/ejercicios", dependencies=[Depends(verificar_acceso)])
def obtener_ejercicios():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        cursor.execute("""
            SELECT
                id_ejercicio,
                id_categoria,
                nombre,
                descripcion,
                dificultad,
                estado
            FROM ejercicios
            WHERE estado = TRUE
            ORDER BY id_ejercicio
        """)

        ejercicios = cursor.fetchall()

        return {
            "ejercicios": [
                {
                    "id_ejercicio": e[0],
                    "id_categoria": e[1],
                    "nombre": e[2],
                    "descripcion": e[3],
                    "dificultad": e[4],
                    "estado": e[5]
                }
                for e in ejercicios
            ]
        }

    finally:
        cursor.close()
        conexion.close()

@app.get("/usuario/ejercicios", dependencies=[Depends(verificar_acceso)])
def obtener_ejercicios_usuario():
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        cursor.execute("SELECT id_ejercicio,nombre,descripcion,dificultad FROM ejercicios WHERE estado=TRUE ORDER BY id_ejercicio")
        return {"exito":True,"ejercicios":[{"id_ejercicio":e[0],"nombre":e[1],"descripcion":e[2],"dificultad":e[3]} for e in cursor.fetchall()]}
    finally:
        cursor.close(); conexion.close()

@app.post("/entrenador/ejercicios", dependencies=[Depends(verificar_acceso)])
def crear_ejercicio_entrenador(
    id_entrenador: int,
    nombre: str,
    id_categoria: int,
    descripcion: str = "",
    dificultad: str = "Media"
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="Solo un entrenador puede crear ejercicios"
            )

        if entrenador[1] is False:
            raise HTTPException(
                status_code=403,
                detail="El entrenador está bloqueado"
            )

        cursor.execute("""
            SELECT id_categoria
            FROM categorias
            WHERE id_categoria = %s
        """, (id_categoria,))

        categoria = cursor.fetchone()

        if not categoria:
            raise HTTPException(
                status_code=404,
                detail="La categoría no existe"
            )

        cursor.execute("""
            SELECT id_ejercicio
            FROM ejercicios
            WHERE LOWER(nombre) = LOWER(%s)
            LIMIT 1
        """, (nombre.strip(),))

        existente = cursor.fetchone()

        if existente:
            return {
                "existe": True,
                "id_ejercicio": existente[0],
                "mensaje": "El ejercicio ya existe"
            }

        cursor.execute("""
            INSERT INTO ejercicios
            (
                id_categoria,
                nombre,
                descripcion,
                dificultad,
                estado
            )
            VALUES (%s, %s, %s, %s, TRUE)
            RETURNING id_ejercicio
        """, (
            id_categoria,
            nombre.strip(),
            descripcion,
            dificultad
        ))

        id_ejercicio = cursor.fetchone()[0]

        conexion.commit()

        return {
            "existe": False,
            "id_ejercicio": id_ejercicio,
            "mensaje": "Ejercicio creado correctamente"
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:
        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        cursor.close()
        conexion.close()

@app.post("/entrenador/rutinas", dependencies=[Depends(verificar_acceso)])
def crear_rutina_entrenador(datos: RutinaEntrenador):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="Solo un entrenador puede crear rutinas"
            )

        if entrenador[1] is False:
            raise HTTPException(
                status_code=403,
                detail="El entrenador está bloqueado"
            )

        if not datos.nombre.strip():
            raise HTTPException(
                status_code=400,
                detail="El nombre de la rutina es obligatorio"
            )

        cursor.execute("""
            INSERT INTO rutinas
            (
                id_usuario,
                nombre,
                descripcion,
                nivel,
                estado,
                tipo_rutina,
                id_entrenador,
                dia_semana
            )
            VALUES
            (
                NULL,
                %s,
                %s,
                NULL,
                TRUE,
                'ENTRENADOR',
                %s,
                %s
            )
            RETURNING id_rutina
        """, (
            datos.nombre.strip(),
            datos.descripcion,
            datos.id_entrenador,
            datos.dia_semana
        ))

        id_rutina = cursor.fetchone()[0]

        for posicion, ejercicio in enumerate(datos.ejercicios, start=1):

            cursor.execute("""
                SELECT id_ejercicio
                FROM ejercicios
                WHERE id_ejercicio = %s
                AND estado = TRUE
            """, (ejercicio.id_ejercicio,))

            existe_ejercicio = cursor.fetchone()

            if not existe_ejercicio:
                raise HTTPException(
                    status_code=404,
                    detail=f"El ejercicio {ejercicio.id_ejercicio} no existe"
                )

            cursor.execute("""
                INSERT INTO rutina_ejercicio
                (
                    id_rutina,
                    id_ejercicio,
                    series,
                    repeticiones,
                    peso,
                    descanso,
                    orden
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (
                id_rutina,
                ejercicio.id_ejercicio,
                ejercicio.series,
                ejercicio.repeticiones,
                ejercicio.peso,
                ejercicio.descanso,
                ejercicio.orden or posicion
            ))

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Rutina creada correctamente",
            "id_rutina": id_rutina
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:
        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        cursor.close()
        conexion.close()

@app.get("/entrenador/rutinas/{id_entrenador}", dependencies=[Depends(verificar_acceso)])
def obtener_rutinas_entrenador(id_entrenador: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="El usuario no es entrenador"
            )

        cursor.execute("""
            SELECT
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana,
                r.tipo_rutina,
                r.fecha_creacion,
                r.estado,

                COALESCE(
                    json_agg(
                        json_build_object(
                            'id_rutina_ejercicio',
                            re.id_rutina_ejercicio,

                            'id_ejercicio',
                            e.id_ejercicio,

                            'nombre',
                            e.nombre,

                            'series',
                            re.series,

                            'repeticiones',
                            re.repeticiones,

                            'peso',
                            re.peso,

                            'descanso',
                            re.descanso,

                            'orden',
                            re.orden
                        )
                        ORDER BY re.orden
                    )
                    FILTER (
                        WHERE re.id_rutina_ejercicio IS NOT NULL
                    ),
                    '[]'::json
                ) AS ejercicios

            FROM rutinas r

            LEFT JOIN rutina_ejercicio re
                ON r.id_rutina = re.id_rutina

            LEFT JOIN ejercicios e
                ON re.id_ejercicio = e.id_ejercicio

            WHERE r.id_entrenador = %s
            AND r.tipo_rutina = 'ENTRENADOR'

            GROUP BY
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana,
                r.tipo_rutina,
                r.fecha_creacion,
                r.estado

            ORDER BY r.fecha_creacion DESC
        """, (id_entrenador,))

        rutinas = cursor.fetchall()

        return {
            "rutinas": [
                {
                    "id_rutina": r[0],
                    "nombre": r[1],
                    "descripcion": r[2],
                    "dia_semana": r[3],
                    "tipo_rutina": r[4],
                    "fecha_creacion": r[5],
                    "estado": r[6],
                    "ejercicios": r[7]
                }
                for r in rutinas
            ]
        }

    finally:
        cursor.close()
        conexion.close()

@app.get("/entrenador/rutinas/detalle/{id_rutina}", dependencies=[Depends(verificar_acceso)])
def obtener_rutina_entrenador(id_rutina: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana,
                r.tipo_rutina,
                r.id_entrenador,
                r.estado
            FROM rutinas r
            WHERE r.id_rutina = %s
        """, (id_rutina,))

        rutina = cursor.fetchone()

        if not rutina:
            raise HTTPException(
                status_code=404,
                detail="Rutina no encontrada"
            )

        cursor.execute("""
            SELECT
                re.id_rutina_ejercicio,
                e.id_ejercicio,
                e.nombre,
                re.series,
                re.repeticiones,
                re.peso,
                re.descanso,
                re.orden
            FROM rutina_ejercicio re
            INNER JOIN ejercicios e
                ON e.id_ejercicio = re.id_ejercicio
            WHERE re.id_rutina = %s
            ORDER BY re.orden
        """, (id_rutina,))

        ejercicios = cursor.fetchall()

        return {
            "rutina": {
                "id_rutina": rutina[0],
                "nombre": rutina[1],
                "descripcion": rutina[2],
                "dia_semana": rutina[3],
                "tipo_rutina": rutina[4],
                "id_entrenador": rutina[5],
                "estado": rutina[6],
                "ejercicios": [
                    {
                        "id_rutina_ejercicio": e[0],
                        "id_ejercicio": e[1],
                        "nombre": e[2],
                        "series": e[3],
                        "repeticiones": e[4],
                        "peso": float(e[5]) if e[5] is not None else None,
                        "descanso": e[6],
                        "orden": e[7]
                    }
                    for e in ejercicios
                ]
            }
        }

    finally:
        cursor.close()
        conexion.close()

@app.put("/entrenador/rutinas/{id_rutina}", dependencies=[Depends(verificar_acceso)])
def actualizar_rutina_entrenador(
    id_rutina: int,
    datos: RutinaEntrenador
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="Solo un entrenador puede modificar rutinas"
            )

        cursor.execute("""
            SELECT id_entrenador, tipo_rutina
            FROM rutinas
            WHERE id_rutina = %s
        """, (id_rutina,))

        rutina = cursor.fetchone()

        if not rutina:
            raise HTTPException(
                status_code=404,
                detail="Rutina no encontrada"
            )

        if rutina[1] != "ENTRENADOR":
            raise HTTPException(
                status_code=403,
                detail="Las rutinas oficiales no pueden modificarse"
            )

        if rutina[0] != datos.id_entrenador:
            raise HTTPException(
                status_code=403,
                detail="La rutina no pertenece a este entrenador"
            )

        cursor.execute("""
            UPDATE rutinas
            SET
                nombre = %s,
                descripcion = %s,
                dia_semana = %s
            WHERE id_rutina = %s
        """, (
            datos.nombre.strip(),
            datos.descripcion,
            datos.dia_semana,
            id_rutina
        ))

        cursor.execute("""
            DELETE FROM rutina_ejercicio
            WHERE id_rutina = %s
        """, (id_rutina,))

        for posicion, ejercicio in enumerate(datos.ejercicios, start=1):

            cursor.execute("""
                INSERT INTO rutina_ejercicio
                (
                    id_rutina,
                    id_ejercicio,
                    series,
                    repeticiones,
                    peso,
                    descanso,
                    orden
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (
                id_rutina,
                ejercicio.id_ejercicio,
                ejercicio.series,
                ejercicio.repeticiones,
                ejercicio.peso,
                ejercicio.descanso,
                ejercicio.orden or posicion
            ))

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Rutina actualizada correctamente"
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:
        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        cursor.close()
        conexion.close()

@app.delete("/entrenador/rutinas/{id_rutina}", dependencies=[Depends(verificar_acceso)])
def eliminar_rutina_entrenador(
    id_rutina: int,
    id_entrenador: int
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="Solo un entrenador puede eliminar rutinas"
            )

        cursor.execute("""
            SELECT
                id_entrenador,
                tipo_rutina
            FROM rutinas
            WHERE id_rutina = %s
        """, (id_rutina,))

        rutina = cursor.fetchone()

        if not rutina:
            raise HTTPException(
                status_code=404,
                detail="Rutina no encontrada"
            )

        if rutina[1] == "OFICIAL":
            raise HTTPException(
                status_code=403,
                detail="Las rutinas oficiales no se pueden eliminar"
            )

        if rutina[0] != id_entrenador:
            raise HTTPException(
                status_code=403,
                detail="No puedes eliminar una rutina de otro entrenador"
            )

        cursor.execute("""
            DELETE FROM rutina_ejercicio
            WHERE id_rutina = %s
        """, (id_rutina,))

        cursor.execute("""
            DELETE FROM rutinas
            WHERE id_rutina = %s
        """, (id_rutina,))

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Rutina eliminada correctamente"
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:
        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        cursor.close()
        conexion.close()

@app.post("/entrenador/rutinas/asignar", dependencies=[Depends(verificar_acceso)])
def asignar_rutina(datos: AsignarRutina):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # VERIFICAR ENTRENADOR

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="El usuario no es entrenador"
            )

        if entrenador[1] is False:
            raise HTTPException(
                status_code=403,
                detail="El entrenador está bloqueado"
            )

        # VERIFICAR USUARIO

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_usuario,))

        usuario = cursor.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        if usuario[0] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo puedes asignar rutinas a usuarios"
            )

        if usuario[1] is False:
            raise HTTPException(
                status_code=403,
                detail="El usuario está bloqueado"
            )

        # VERIFICAR RELACIÓN

        cursor.execute("""
            SELECT id_relacion
            FROM relaciones_entrenador
            WHERE id_usuario = %s
            AND id_entrenador = %s
            AND LOWER(estado) IN (
                'activo',
                'activa',
                'aceptado',
                'aceptada',
                'confirmado',
                'confirmada'
            )
            LIMIT 1
        """, (
            datos.id_usuario,
            datos.id_entrenador
        ))

        relacion = cursor.fetchone()

        if not relacion:
            raise HTTPException(
                status_code=403,
                detail="El usuario no está vinculado con este entrenador"
            )

        # VERIFICAR RUTINA

        cursor.execute("""
            SELECT
                id_entrenador,
                tipo_rutina,
                estado
            FROM rutinas
            WHERE id_rutina = %s
        """, (datos.id_rutina,))

        rutina = cursor.fetchone()

        if not rutina:
            raise HTTPException(
                status_code=404,
                detail="La rutina no existe"
            )

        if rutina[1] != "ENTRENADOR":
            raise HTTPException(
                status_code=403,
                detail="Solo se pueden asignar rutinas creadas por entrenadores"
            )

        if rutina[0] != datos.id_entrenador:
            raise HTTPException(
                status_code=403,
                detail="Esta rutina pertenece a otro entrenador"
            )

        if rutina[2] is False:
            raise HTTPException(
                status_code=403,
                detail="La rutina está inactiva"
            )

        # ASIGNAR

        cursor.execute("""
            SELECT id_asignacion
            FROM rutinas_asignadas
            WHERE id_rutina = %s
            AND id_usuario = %s
            AND estado = TRUE
        """, (
            datos.id_rutina,
            datos.id_usuario
        ))

        existente = cursor.fetchone()

        if existente:
            raise HTTPException(
                status_code=400,
                detail="La rutina ya está asignada a este usuario"
            )

        cursor.execute("""
            INSERT INTO rutinas_asignadas
            (
                id_rutina,
                id_usuario,
                estado
            )
            VALUES (%s, %s, TRUE)
            RETURNING id_asignacion
        """, (
            datos.id_rutina,
            datos.id_usuario
        ))

        id_asignacion = cursor.fetchone()[0]

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Rutina asignada correctamente",
            "id_asignacion": id_asignacion
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:
        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        cursor.close()
        conexion.close()

@app.post("/usuario/entrenador", dependencies=[Depends(verificar_acceso)])
def seleccionar_entrenador(datos: SeleccionarEntrenador):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # -----------------------------------------------------
        # VERIFICAR USUARIO
        # -----------------------------------------------------

        cursor.execute("""
            SELECT
                id_usuario,
                id_rol,
                estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (
            datos.id_usuario,
        ))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        if usuario[1] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo los usuarios pueden seleccionar un entrenador"
            )

        if usuario[2] is False:
            raise HTTPException(
                status_code=403,
                detail="El usuario está bloqueado"
            )


        # -----------------------------------------------------
        # VERIFICAR ENTRENADOR
        # -----------------------------------------------------

        cursor.execute("""
            SELECT
                id_usuario,
                id_rol,
                estado,
                nombre,
                apellido
            FROM usuarios
            WHERE id_usuario = %s
        """, (
            datos.id_entrenador,
        ))

        entrenador = cursor.fetchone()

        if entrenador is None:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[1] != 2:
            raise HTTPException(
                status_code=403,
                detail="El usuario seleccionado no es un entrenador"
            )

        if entrenador[2] is False:
            raise HTTPException(
                status_code=403,
                detail="El entrenador está bloqueado"
            )


        # -----------------------------------------------------
        # VERIFICAR SI YA TIENE ESTE ENTRENADOR
        # -----------------------------------------------------

        cursor.execute("""
            SELECT
                id_relacion,
                estado
            FROM relaciones_entrenador
            WHERE id_usuario = %s
            AND id_entrenador = %s
            ORDER BY id_relacion DESC
            LIMIT 1
        """, (
            datos.id_usuario,
            datos.id_entrenador
        ))

        relacion_existente = cursor.fetchone()


        if relacion_existente:

            estado_actual = str(
                relacion_existente[1]
            ).strip().lower()


            # Ya está vinculado

            if estado_actual in (
                "activo",
                "activa",
                "aceptado",
                "aceptada",
                "confirmado",
                "confirmada"
            ):

                return {
                    "exito": True,
                    "ya_existia": True,
                    "mensaje": "Ya estás vinculado con este entrenador",
                    "id_relacion": relacion_existente[0],
                    "id_entrenador": datos.id_entrenador
                }


            # Si existe pero estaba inactivo,
            # lo volvemos a activar

            cursor.execute("""
                UPDATE relaciones_entrenador
                SET
                    estado = 'ACTIVO',
                    fecha_inicio = CURRENT_TIMESTAMP
                WHERE id_relacion = %s
                RETURNING id_relacion
            """, (
                relacion_existente[0],
            ))

            id_relacion = cursor.fetchone()[0]

            conexion.commit()

            return {
                "exito": True,
                "ya_existia": True,
                "mensaje": "El entrenador fue vinculado nuevamente",
                "id_relacion": id_relacion,
                "id_entrenador": datos.id_entrenador
            }


        # -----------------------------------------------------
        # VERIFICAR SI TIENE OTRO ENTRENADOR ACTIVO
        # -----------------------------------------------------

        cursor.execute("""
            SELECT
                re.id_relacion,
                re.id_entrenador
            FROM relaciones_entrenador re
            WHERE re.id_usuario = %s
            AND LOWER(re.estado) IN (
                'activo',
                'activa',
                'aceptado',
                'aceptada',
                'confirmado',
                'confirmada'
            )
            LIMIT 1
        """, (
            datos.id_usuario,
        ))

        otro_entrenador = cursor.fetchone()


        if otro_entrenador:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Ya tienes un entrenador activo. "
                    "Debes finalizar esa relación antes "
                    "de seleccionar otro entrenador."
                )
            )


        # -----------------------------------------------------
        # CREAR RELACIÓN
        # -----------------------------------------------------

        cursor.execute("""
            INSERT INTO relaciones_entrenador
            (
                id_usuario,
                id_entrenador,
                estado,
                fecha_inicio
            )
            VALUES
            (
                %s,
                %s,
                'ACTIVO',
                CURRENT_TIMESTAMP
            )
            RETURNING id_relacion
        """, (
            datos.id_usuario,
            datos.id_entrenador
        ))

        id_relacion = cursor.fetchone()[0]


        # -----------------------------------------------------
        # GUARDAR
        # -----------------------------------------------------

        conexion.commit()


        return {
            "exito": True,
            "ya_existia": False,
            "mensaje": "Entrenador seleccionado correctamente",
            "id_relacion": id_relacion,
            "id_usuario": datos.id_usuario,
            "id_entrenador": datos.id_entrenador,
            "entrenador": (
                entrenador[3] +
                " " +
                entrenador[4]
            )
        }


    except HTTPException:

        conexion.rollback()
        raise


    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL SELECCIONAR ENTRENADOR:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudo seleccionar el entrenador"
        )


    finally:

        cursor.close()
        conexion.close()

@app.get("/entrenador/usuarios/{id_entrenador}", dependencies=[Depends(verificar_acceso)])
def obtener_usuarios_entrenador(id_entrenador: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # =====================================================
        # VERIFICAR ENTRENADOR
        # =====================================================

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="El usuario no es entrenador"
            )


        # =====================================================
        # OBTENER USUARIOS DEL ENTRENADOR
        # =====================================================

        cursor.execute("""
            SELECT
                u.id_usuario,
                u.nombre,
                u.apellido,
                u.correo,
                u.telefono,
                u.estado,
                re.id_relacion,
                re.estado,
                re.fecha_inicio
            FROM relaciones_entrenador re

            INNER JOIN usuarios u
                ON u.id_usuario = re.id_usuario

            WHERE re.id_entrenador = %s
            AND u.id_rol = 1

            ORDER BY u.nombre, u.apellido
        """, (id_entrenador,))

        usuarios = cursor.fetchall()

        resultado = []


        # =====================================================
        # PROCESAR CADA USUARIO
        # =====================================================

        for u in usuarios:

            # -------------------------------------------------
            # PERFIL FÍSICO
            # -------------------------------------------------

            cursor.execute("""
                SELECT
                    edad,
                    peso_declarado,
                    estatura_declarada,
                    objetivo,
                    condiciones_declaradas
                FROM perfil_fisico
                WHERE id_usuario = %s
            """, (u[0],))

            perfil = cursor.fetchone()


            # -------------------------------------------------
            # VALORACIÓN DEL ENTRENADOR
            # -------------------------------------------------

            cursor.execute("""
                SELECT
                    id_valoracion,
                    peso_verificado,
                    estatura_verificada,
                    nivel,
                    condicion_fisica,
                    observaciones
                FROM valoraciones_fisicas
                WHERE id_usuario = %s
                AND id_entrenador = %s
                ORDER BY id_valoracion DESC
                LIMIT 1
            """, (
                u[0],
                id_entrenador
            ))

            valoracion = cursor.fetchone()


            # -------------------------------------------------
            # AGREGAR USUARIO
            # -------------------------------------------------

            resultado.append({

                "id_usuario": u[0],

                "nombre": u[1],

                "apellido": u[2],

                "correo": u[3],

                "telefono": u[4],

                "estado": u[5],

                "id_relacion": u[6],

                "estado_relacion": u[7],

                "fecha_inicio": u[8],


                # =================================================
                # PERFIL
                # =================================================

                "perfil": (

                    {
                        "edad": perfil[0],

                        "peso_declarado":
                            float(perfil[1])
                            if perfil[1] is not None
                            else None,

                        "estatura_declarada":
                            float(perfil[2])
                            if perfil[2] is not None
                            else None,

                        "objetivo": perfil[3],

                        "condiciones_declaradas":
                            perfil[4]
                    }

                    if perfil else None
                ),


                # =================================================
                # VALORACIÓN
                # =================================================

                "valoracion": (

                    {
                        "id_valoracion":
                            valoracion[0],

                        "peso_verificado":
                            float(valoracion[1])
                            if valoracion[1] is not None
                            else None,

                        "estatura_verificada":
                            float(valoracion[2])
                            if valoracion[2] is not None
                            else None,

                        "nivel":
                            valoracion[3],

                        "condicion_fisica":
                            valoracion[4],

                        "observaciones":
                            valoracion[5]
                    }

                    if valoracion else None
                )
            })


        return {
            "usuarios": resultado
        }


    finally:

        cursor.close()
        conexion.close()
@app.get("/entrenador/rutinas/asignadas/{id_entrenador}", dependencies=[Depends(verificar_acceso)])
def obtener_asignaciones_entrenador(id_entrenador: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_entrenador,))

        entrenador = cursor.fetchone()

        if not entrenador or entrenador[0] != 2:
            raise HTTPException(
                status_code=403,
                detail="Solo los entrenadores pueden consultar asignaciones"
            )

        cursor.execute("""
            SELECT
                ra.id_asignacion,
                ra.id_rutina,
                ra.id_usuario,
                ra.fecha_asignacion,
                ra.estado,

                r.nombre AS rutina,

                u.nombre AS usuario_nombre,
                u.apellido AS usuario_apellido

            FROM rutinas_asignadas ra

            INNER JOIN rutinas r
                ON r.id_rutina = ra.id_rutina

            INNER JOIN usuarios u
                ON u.id_usuario = ra.id_usuario

            WHERE r.id_entrenador = %s

            ORDER BY ra.fecha_asignacion DESC
        """, (id_entrenador,))

        asignaciones = cursor.fetchall()

        return {
            "asignaciones": [
                {
                    "id_asignacion": a[0],
                    "id_rutina": a[1],
                    "id_usuario": a[2],
                    "fecha_asignacion": a[3],
                    "estado": a[4],
                    "rutina": a[5],
                    "usuario_nombre": a[6],
                    "usuario_apellido": a[7]
                }
                for a in asignaciones
            ]
        }

    finally:
        cursor.close()
        conexion.close()

@app.get("/entrenadores", dependencies=[Depends(verificar_acceso)])
def obtener_entrenadores():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                id_usuario,
                nombre,
                apellido,
                correo,
                telefono,
                estado
            FROM usuarios
            WHERE id_rol = 2
              AND estado = TRUE
            ORDER BY nombre, apellido
        """)

        entrenadores = cursor.fetchall()

        return {
            "exito": True,
            "entrenadores": [
                {
                    "id_usuario": entrenador[0],
                    "nombre": entrenador[1],
                    "apellido": entrenador[2],
                    "correo": entrenador[3],
                    "telefono": entrenador[4],
                    "estado": entrenador[5]
                }
                for entrenador in entrenadores
            ]
        }

    except Exception as error:

        print(
            "ERROR AL OBTENER ENTRENADORES:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudieron obtener los entrenadores"
        )

    finally:

        cursor.close()
        conexion.close()

@app.get("/usuario/rutinas/oficiales", dependencies=[Depends(verificar_acceso)])
def obtener_rutinas_oficiales():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana,

                COALESCE(
                    json_agg(
                        json_build_object(
                            'id_ejercicio', e.id_ejercicio,
                            'nombre', e.nombre,
                            'series', re.series,
                            'repeticiones', re.repeticiones,
                            'peso', re.peso,
                            'descanso', re.descanso,
                            'orden', re.orden
                        )
                        ORDER BY re.orden
                    )
                    FILTER (
                        WHERE re.id_rutina_ejercicio IS NOT NULL
                    ),
                    '[]'::json
                ) AS ejercicios

            FROM rutinas r

            LEFT JOIN rutina_ejercicio re
                ON r.id_rutina = re.id_rutina

            LEFT JOIN ejercicios e
                ON e.id_ejercicio = re.id_ejercicio

            WHERE r.tipo_rutina = 'OFICIAL'
            AND r.estado = TRUE

            GROUP BY
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana

            ORDER BY
                CASE r.dia_semana
                    WHEN 'Lunes' THEN 1
                    WHEN 'Martes' THEN 2
                    WHEN 'Miércoles' THEN 3
                    WHEN 'Jueves' THEN 4
                    WHEN 'Viernes' THEN 5
                    WHEN 'Sábado' THEN 6
                    WHEN 'Domingo' THEN 7
                    ELSE 8
                END
        """)

        rutinas = cursor.fetchall()

        return {
            "rutinas": [
                {
                    "id_rutina": r[0],
                    "nombre": r[1],
                    "descripcion": r[2],
                    "dia_semana": r[3],
                    "ejercicios": r[4]
                }
                for r in rutinas
            ]
        }

    finally:
        cursor.close()
        conexion.close()

@app.get("/usuario/rutinas/asignadas/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_rutinas_asignadas_usuario(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        if usuario[0] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo los usuarios pueden consultar sus rutinas"
            )

        cursor.execute("""
            SELECT
                ra.id_asignacion,
                r.id_rutina,
                r.nombre,
                r.descripcion,
                r.dia_semana,
                r.id_entrenador,

                ue.id_rutina_ejercicio,
                e.id_ejercicio,
                e.nombre,
                ue.series,
                ue.repeticiones,
                ue.peso,
                ue.descanso,
                ue.orden

            FROM rutinas_asignadas ra

            INNER JOIN rutinas r
                ON r.id_rutina = ra.id_rutina

            LEFT JOIN rutina_ejercicio ue
                ON ue.id_rutina = r.id_rutina

            LEFT JOIN ejercicios e
                ON e.id_ejercicio = ue.id_ejercicio

            WHERE ra.id_usuario = %s
            AND ra.estado = TRUE
            AND r.estado = TRUE

            ORDER BY
                ra.fecha_asignacion DESC,
                ue.orden
        """, (id_usuario,))

        filas = cursor.fetchall()

        rutinas = {}

        for fila in filas:

            id_rutina = fila[1]

            if id_rutina not in rutinas:
                rutinas[id_rutina] = {
                    "id_asignacion": fila[0],
                    "id_rutina": fila[1],
                    "nombre": fila[2],
                    "descripcion": fila[3],
                    "dia_semana": fila[4],
                    "id_entrenador": fila[5],
                    "ejercicios": []
                }

            if fila[6] is not None:
                rutinas[id_rutina]["ejercicios"].append({
                    "id_rutina_ejercicio": fila[6],
                    "id_ejercicio": fila[7],
                    "nombre": fila[8],
                    "series": fila[9],
                    "repeticiones": fila[10],
                    "peso": float(fila[11]) if fila[11] is not None else None,
                    "descanso": fila[12],
                    "orden": fila[13]
                })

        return {
            "rutinas": list(rutinas.values())
        }

    finally:
        cursor.close()
        conexion.close()


# =========================================================
# OBTENER PERFIL FÍSICO DEL USUARIO
# =========================================================

@app.get("/perfil-fisico/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_perfil_fisico(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # -----------------------------------------------------
        # VERIFICAR QUE EL USUARIO EXISTA
        # -----------------------------------------------------

        cursor.execute("""
            SELECT id_usuario
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        # -----------------------------------------------------
        # BUSCAR PERFIL FÍSICO
        # -----------------------------------------------------

        cursor.execute("""
            SELECT
                id_perfil,
                id_usuario,
                edad,
                peso_declarado,
                estatura_declarada,
                objetivo,
                condiciones_declaradas
            FROM perfil_fisico
            WHERE id_usuario = %s
            LIMIT 1
        """, (id_usuario,))

        perfil = cursor.fetchone()

        # -----------------------------------------------------
        # EL USUARIO EXISTE, PERO TODAVÍA NO TIENE
        # PERFIL FÍSICO
        # -----------------------------------------------------

        if perfil is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario todavía no tiene perfil físico"
            )

        # -----------------------------------------------------
        # DEVOLVER PERFIL
        # -----------------------------------------------------

        return {
            "exito": True,
            "perfil": {
                "id_perfil": perfil[0],
                "id_usuario": perfil[1],
                "edad": perfil[2],
                "peso_declarado": float(perfil[3]),
                "estatura_declarada": float(perfil[4]),
                "objetivo": perfil[5],
                "condiciones_declaradas": perfil[6]
            }
        }

    except HTTPException:
        raise

    except Exception as error:

        print(
            "ERROR AL OBTENER PERFIL FÍSICO:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudo obtener el perfil físico"
        )

    finally:

        cursor.close()
        conexion.close()

@app.put("/perfil-fisico/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def actualizar_perfil_fisico(
    id_usuario: int,
    datos: PerfilFisico
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # -----------------------------------------------------
        # VERIFICAR QUE EL USUARIO EXISTA
        # -----------------------------------------------------

        cursor.execute("""
            SELECT id_usuario, id_rol
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        # -----------------------------------------------------
        # SOLO EL USUARIO PUEDE MODIFICAR SUS DATOS
        # -----------------------------------------------------

        if usuario[1] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo un usuario puede modificar estos datos"
            )

        # -----------------------------------------------------
        # VERIFICAR SI YA EXISTE EL PERFIL FÍSICO
        # -----------------------------------------------------

        cursor.execute("""
            SELECT id_perfil
            FROM perfil_fisico
            WHERE id_usuario = %s
        """, (id_usuario,))

        perfil_existente = cursor.fetchone()

        # -----------------------------------------------------
        # SI NO EXISTE → CREAR PERFIL
        # -----------------------------------------------------

        if perfil_existente is None:

            cursor.execute("""
                INSERT INTO perfil_fisico (
                    id_usuario,
                    edad,
                    peso_declarado,
                    estatura_declarada,
                    objetivo,
                    condiciones_declaradas
                )
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id_perfil
            """, (
                id_usuario,
                datos.edad,
                datos.peso_declarado,
                datos.estatura_declarada,
                datos.objetivo,
                datos.condiciones_declaradas
            ))

            perfil = cursor.fetchone()

            conexion.commit()

            return {
                "exito": True,
                "mensaje": "Perfil físico creado correctamente",
                "id_perfil": perfil[0]
            }

        # -----------------------------------------------------
        # SI YA EXISTE → ACTUALIZAR PERFIL
        # -----------------------------------------------------

        cursor.execute("""
            UPDATE perfil_fisico
            SET
                edad = %s,
                peso_declarado = %s,
                estatura_declarada = %s,
                objetivo = %s,
                condiciones_declaradas = %s
            WHERE id_usuario = %s
            RETURNING id_perfil
        """, (
            datos.edad,
            datos.peso_declarado,
            datos.estatura_declarada,
            datos.objetivo,
            datos.condiciones_declaradas,
            id_usuario
        ))

        perfil = cursor.fetchone()

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Perfil físico actualizado correctamente",
            "id_perfil": perfil[0]
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:

        conexion.rollback()

        print("ERROR AL ACTUALIZAR PERFIL FÍSICO:", error)

        raise HTTPException(
            status_code=500,
            detail="No se pudo actualizar el perfil físico"
        )

    finally:

        cursor.close()
        conexion.close()



@app.post("/valoraciones-fisicas", dependencies=[Depends(verificar_acceso)])
def crear_valoracion_fisica(datos: ValoracionFisica):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # -----------------------------------------------------
        # VERIFICAR ENTRENADOR
        # -----------------------------------------------------

        cursor.execute("""
            SELECT id_usuario, id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_entrenador,))

        entrenador = cursor.fetchone()

        if entrenador is None:
            raise HTTPException(
                status_code=404,
                detail="El entrenador no existe"
            )

        if entrenador[1] != 2:
            raise HTTPException(
                status_code=403,
                detail="El usuario indicado no es un entrenador"
            )

        if entrenador[2] is False:
            raise HTTPException(
                status_code=403,
                detail="El entrenador está bloqueado"
            )

        # -----------------------------------------------------
        # VERIFICAR USUARIO
        # -----------------------------------------------------

        cursor.execute("""
            SELECT id_usuario, id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (datos.id_usuario,))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        if usuario[1] != 1:
            raise HTTPException(
                status_code=400,
                detail="La valoración solo puede realizarse a usuarios"
            )

             
        if usuario[2] is False:
            raise HTTPException(
                status_code=403,
                detail="El usuario está bloqueado"
            )


# -----------------------------------------------------
# VERIFICAR RELACIÓN ENTRENADOR - USUARIO
# -----------------------------------------------------

        cursor.execute("""
            SELECT id_relacion
            FROM relaciones_entrenador
            WHERE id_usuario = %s
            AND id_entrenador = %s
            AND LOWER(estado) IN (
                'activo',
                'activa',
                'aceptado',
                'aceptada',
                'confirmado',
                'confirmada'
        )
                LIMIT 1
            """, (
            datos.id_usuario,
            datos.id_entrenador
))

        relacion = cursor.fetchone()


        if relacion is None:
            raise HTTPException(
            status_code=403,
            detail=(
                "El entrenador no está vinculado "
                "con este usuario"
        )
    )


        # -----------------------------------------------------
        # GUARDAR VALORACIÓN
        # -----------------------------------------------------

        cursor.execute("""
            INSERT INTO valoraciones_fisicas
            (
                id_usuario,
                id_entrenador,
                peso_verificado,
                estatura_verificada,
                nivel,
                condicion_fisica,
                observaciones
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id_valoracion
        """, (
            datos.id_usuario,
            datos.id_entrenador,
            datos.peso_verificado,
            datos.estatura_verificada,
            datos.nivel,
            datos.condicion_fisica,
            datos.observaciones
        ))

        id_valoracion = cursor.fetchone()[0]

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Valoración física registrada correctamente",
            "id_valoracion": id_valoracion
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:

        conexion.rollback()

        print("ERROR AL CREAR VALORACIÓN:", error)

        raise HTTPException(
            status_code=500,
            detail="No se pudo registrar la valoración"
        )

    finally:

        cursor.close()
        conexion.close()

@app.get("/valoraciones-fisicas/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_valoracion_fisica(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT
                vf.id_valoracion,
                vf.id_usuario,
                vf.id_entrenador,
                u.nombre,
                u.apellido,
                vf.peso_verificado,
                vf.estatura_verificada,
                vf.nivel,
                vf.condicion_fisica,
                vf.observaciones,
                vf.fecha_valoracion
            FROM valoraciones_fisicas vf
            INNER JOIN usuarios u
                ON u.id_usuario = vf.id_entrenador
            WHERE vf.id_usuario = %s
            ORDER BY vf.fecha_valoracion DESC
            LIMIT 1
        """, (id_usuario,))

        valoracion = cursor.fetchone()

        if not valoracion:

            return {
                "exito": True,
                "tiene_valoracion": False,
                "valoracion": None
            }

        return {
            "exito": True,
            "tiene_valoracion": True,
            "valoracion": {
                "id_valoracion": valoracion[0],
                "id_usuario": valoracion[1],
                "id_entrenador": valoracion[2],
                "entrenador": (
                    valoracion[3] +
                    " " +
                    valoracion[4]
                ),
                "peso_verificado": float(valoracion[5]),
                "estatura_verificada": float(valoracion[6]),
                "nivel": valoracion[7],
                "condicion_fisica": valoracion[8],
                "observaciones": valoracion[9],
                "fecha_valoracion": valoracion[10]
            }
        }

    finally:

        cursor.close()
        conexion.close()

@app.get("/publicaciones", dependencies=[Depends(verificar_acceso)])
def obtener_publicaciones():
    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:
        cursor.execute("""
            SELECT
                p.id_publicacion,
                p.id_usuario,
                u.nombre,
                u.apellido,
                p.texto,
                p.fecha_creacion,
                COUNT(DISTINCT r.id_reaccion) AS reacciones,
                COUNT(DISTINCT c.id_comentario) AS comentarios
            FROM publicaciones p
            INNER JOIN usuarios u
                ON p.id_usuario = u.id_usuario
            LEFT JOIN reacciones r
                ON p.id_publicacion = r.id_publicacion
            LEFT JOIN comentarios c
                ON p.id_publicacion = c.id_publicacion
            GROUP BY
                p.id_publicacion,
                p.id_usuario,
                u.nombre,
                u.apellido,
                p.texto,
                p.fecha_creacion
            ORDER BY p.fecha_creacion DESC
        """)

        publicaciones = cursor.fetchall()

        resultado = []

        for p in publicaciones:

            cursor.execute("""
                SELECT
                    c.id_comentario,
                    c.id_usuario,
                    u.nombre,
                    c.texto,
                    c.fecha
                FROM comentarios c
                INNER JOIN usuarios u
                    ON c.id_usuario = u.id_usuario
                WHERE c.id_publicacion = %s
                ORDER BY c.fecha ASC
            """, (p[0],))

            comentarios = cursor.fetchall()

            resultado.append({
                "id_publicacion": p[0],
                "id_usuario": p[1],
                "usuario": f"{p[2]} {p[3]}",
                "texto": p[4],
                "fecha": p[5],
                "reacciones": p[6],
                "comentarios": [
                    {
                        "id_comentario": c[0],
                        "id_usuario": c[1],
                        "usuario": c[2],
                        "texto": c[3],
                        "fecha": c[4]
                    }
                    for c in comentarios
                ]
            })

        return {
            "exito": True,
            "publicaciones": resultado
        }

    finally:
        cursor.close()
        conexion.close()

@app.post("/publicaciones", dependencies=[Depends(verificar_acceso)])
def crear_publicacion(datos: Publicacion):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            INSERT INTO publicaciones
            (id_usuario, texto)
            VALUES (%s, %s)
            RETURNING id_publicacion
        """, (
            datos.id_usuario,
            datos.texto
        ))

        id_publicacion = cursor.fetchone()[0]

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Publicación creada correctamente",
            "id_publicacion": id_publicacion
        }

    except Exception as error:

        conexion.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:

        cursor.close()
        conexion.close()

@app.put("/publicaciones/{id_publicacion}", dependencies=[Depends(verificar_acceso)])
def editar_publicacion(
    id_publicacion: int,
    datos: EditarPublicacion
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            UPDATE publicaciones
            SET texto = %s
            WHERE id_publicacion = %s
            AND id_usuario = %s
        """, (
            datos.texto,
            id_publicacion,
            datos.id_usuario
        ))

        if cursor.rowcount == 0:

            raise HTTPException(
                status_code=404,
                detail="Publicación no encontrada o no pertenece al usuario"
            )

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Publicación actualizada correctamente"
        }

    finally:

        cursor.close()
        conexion.close()

@app.delete("/publicaciones/{id_publicacion}", dependencies=[Depends(verificar_acceso)])
def eliminar_publicacion(
    id_publicacion: int,
    id_usuario: int
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            DELETE FROM publicaciones
            WHERE id_publicacion = %s
            AND id_usuario = %s
        """, (
            id_publicacion,
            id_usuario
        ))

        if cursor.rowcount == 0:

            raise HTTPException(
                status_code=404,
                detail="Publicación no encontrada o no pertenece al usuario"
            )

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Publicación eliminada correctamente"
        }

    finally:

        cursor.close()
        conexion.close()

@app.get("/usuario/permisos/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_permisos_usuario(id_usuario: int):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # Verificar que sea un usuario normal
        cursor.execute("""
            SELECT id_rol, estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        if usuario[0] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo los usuarios pueden consultar este permiso"
            )

        if usuario[1] is False:
            raise HTTPException(
                status_code=403,
                detail="El usuario está bloqueado"
            )

        # Buscar la última valoración realizada por un entrenador
        cursor.execute("""
    SELECT
        nivel,
        id_entrenador,
        id_valoracion
    FROM valoraciones_fisicas
    WHERE id_usuario = %s
    ORDER BY id_valoracion DESC
    LIMIT 1
""", (id_usuario,))

        valoracion = cursor.fetchone()

        # Todavía no tiene valoración
        if not valoracion:

            return {
                "exito": True,
                "nivel": None,
                "puede_crear_rutinas": False,
                "mensaje": "Todavía no tienes una valoración física."
            }

        nivel = valoracion[0]

        # SOLO AVANZADO PUEDE CREAR RUTINAS PERSONALES
        puede_crear = (
            nivel is not None
            and nivel.strip().lower() == "avanzado"
        )

        return {
            "exito": True,
            "nivel": nivel,
            "id_entrenador": valoracion[1],
            "id_valoracion": valoracion[2],            "puede_crear_rutinas": puede_crear,
            "mensaje": (
                "Puedes crear tus propias rutinas."
                if puede_crear
                else "Solo los usuarios evaluados como Avanzado pueden crear rutinas personales."
            )
        }

    finally:

        cursor.close()
        conexion.close()

@app.post("/usuario/rutinas/personales", dependencies=[Depends(verificar_acceso)])
def crear_rutina_personal(
    datos: RutinaPersonal
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # -------------------------------------------------
        # VERIFICAR USUARIO
        # -------------------------------------------------

        cursor.execute("""
            SELECT
                id_rol,
                estado
            FROM usuarios
            WHERE id_usuario = %s
        """, (
            datos.id_usuario,
        ))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="Usuario no encontrado"
            )

        if usuario[0] != 1:
            raise HTTPException(
                status_code=403,
                detail="Solo los usuarios pueden crear rutinas personales"
            )

        if not usuario[1]:
            raise HTTPException(
                status_code=403,
                detail="El usuario está inactivo"
            )


        # -------------------------------------------------
        # VERIFICAR VALORACIÓN AVANZADO
        # -------------------------------------------------

        cursor.execute("""
    SELECT nivel
    FROM valoraciones_fisicas
    WHERE id_usuario = %s
    ORDER BY id_valoracion DESC
    LIMIT 1
""", (
    datos.id_usuario,
))

        valoracion = cursor.fetchone()

        if valoracion is None:

            raise HTTPException(
                status_code=403,
                detail=(
                    "Necesitas una valoración física "
                    "antes de crear una rutina personal"
                )
            )


        nivel = (
            valoracion[0] or ""
        ).strip().lower()


        if nivel != "avanzado":

            raise HTTPException(
                status_code=403,
                detail=(
                    "Solo los usuarios evaluados como "
                    "Avanzado pueden crear rutinas personales"
                )
            )


        # -------------------------------------------------
        # VALIDAR NOMBRE
        # -------------------------------------------------

        nombre = (
            datos.nombre or ""
        ).strip()


        if not nombre:

            raise HTTPException(
                status_code=400,
                detail="El nombre de la rutina es obligatorio"
            )


        # -------------------------------------------------
        # CREAR RUTINA
        # -------------------------------------------------

        cursor.execute("""
            INSERT INTO rutinas
            (
                id_usuario,
                nombre,
                descripcion,
                nivel,
                tipo_rutina,
                id_entrenador,
                dia_semana,
                estado
            )
            VALUES
            (
                %s,
                %s,
                %s,
                NULL,
                'PERSONAL',
                NULL,
                NULL,
                TRUE
            )
            RETURNING id_rutina
        """, (
            datos.id_usuario,
            nombre,
            datos.descripcion.strip()
                if datos.descripcion
                else ""
        ))


        id_rutina = cursor.fetchone()[0]


        # -------------------------------------------------
        # INSERTAR EJERCICIOS
        # -------------------------------------------------

        for posicion, ejercicio in enumerate(
            datos.ejercicios,
            start=1
        ):

            cursor.execute("""
                SELECT id_ejercicio
                FROM ejercicios
                WHERE id_ejercicio = %s
                  AND estado = TRUE
            """, (
                ejercicio.id_ejercicio,
            ))

            existe = cursor.fetchone()

            if existe is None:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"El ejercicio "
                        f"{ejercicio.id_ejercicio} "
                        f"no existe o está inactivo"
                    )
                )


            cursor.execute("""
                INSERT INTO rutina_ejercicio
                (
                    id_rutina,
                    id_ejercicio,
                    series,
                    repeticiones,
                    peso,
                    descanso,
                    orden
                )
                VALUES
                (
                    %s,
                    %s,
                    %s,
                    %s,
                    %s,
                    %s,
                    %s
                )
            """, (
                id_rutina,
                ejercicio.id_ejercicio,
                ejercicio.series,
                ejercicio.repeticiones,
                ejercicio.peso,
                ejercicio.descanso,
                ejercicio.orden or posicion
            ))


        conexion.commit()


        return {
            "exito": True,
            "mensaje": "Rutina personal creada correctamente",
            "id_rutina": id_rutina
        }


    except HTTPException:

        conexion.rollback()
        raise


    except Exception as error:

        conexion.rollback()

        print(
            "Error creando rutina personal:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudo crear la rutina personal"
        )


    finally:

        cursor.close()
        conexion.close()

@app.get("/usuario/rutinas/personales/detalle/{id_rutina}/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def detalle_rutina_personal(id_rutina:int,id_usuario:int):
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        cursor.execute("SELECT id_rutina,nombre,descripcion,fecha_creacion,estado FROM rutinas WHERE id_rutina=%s AND id_usuario=%s AND tipo_rutina='PERSONAL'",(id_rutina,id_usuario))
        r=cursor.fetchone()
        if not r: raise HTTPException(404,"Rutina personal no encontrada")
        cursor.execute("""SELECT re.id_rutina_ejercicio,e.id_ejercicio,e.nombre,re.series,re.repeticiones,re.peso,re.descanso,re.orden FROM rutina_ejercicio re JOIN ejercicios e ON e.id_ejercicio=re.id_ejercicio WHERE re.id_rutina=%s ORDER BY re.orden""",(id_rutina,))
        ejercicios=[{"id_rutina_ejercicio":e[0],"id_ejercicio":e[1],"nombre":e[2],"series":e[3],"repeticiones":e[4],"peso":float(e[5]) if e[5] is not None else None,"descanso":e[6],"orden":e[7]} for e in cursor.fetchall()]
        return {"exito":True,"rutina":{"id_rutina":r[0],"nombre":r[1],"descripcion":r[2],"fecha_creacion":r[3],"estado":r[4],"ejercicios":ejercicios}}
    finally:
        cursor.close(); conexion.close()

def _verificar_avanzado(cursor,id_usuario):
    cursor.execute("SELECT id_rol,estado FROM usuarios WHERE id_usuario=%s",(id_usuario,)); u=cursor.fetchone()
    if not u: raise HTTPException(404,"Usuario no encontrado")
    if u[0]!=1: raise HTTPException(403,"Solo los usuarios pueden gestionar rutinas personales")
    if not u[1]: raise HTTPException(403,"El usuario está inactivo")
    cursor.execute("SELECT nivel FROM valoraciones_fisicas WHERE id_usuario=%s ORDER BY fecha_valoracion DESC LIMIT 1",(id_usuario,)); v=cursor.fetchone()
    if not v or (v[0] or '').strip().lower()!='avanzado': raise HTTPException(403,"Solo los usuarios evaluados como Avanzado pueden gestionar rutinas personales")

def _guardar_ejercicios(cursor,id_rutina,ejercicios):
    if not ejercicios: raise HTTPException(400,"La rutina debe tener al menos un ejercicio")
    usados=set()
    for pos,e in enumerate(ejercicios,1):
        if e.id_ejercicio in usados: raise HTTPException(400,"No puedes repetir un ejercicio en la misma rutina")
        usados.add(e.id_ejercicio)
        cursor.execute("SELECT id_ejercicio FROM ejercicios WHERE id_ejercicio=%s AND estado=TRUE",(e.id_ejercicio,))
        if not cursor.fetchone(): raise HTTPException(400,f"El ejercicio {e.id_ejercicio} no existe o está inactivo")
        cursor.execute("INSERT INTO rutina_ejercicio(id_rutina,id_ejercicio,series,repeticiones,peso,descanso,orden) VALUES(%s,%s,%s,%s,%s,%s,%s)",(id_rutina,e.id_ejercicio,e.series,e.repeticiones,e.peso,e.descanso,e.orden or pos))

@app.put("/usuario/rutinas/personales/{id_rutina}", dependencies=[Depends(verificar_acceso)])
def editar_rutina_personal(id_rutina:int,datos:RutinaPersonal):
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        _verificar_avanzado(cursor,datos.id_usuario)
        cursor.execute("SELECT id_usuario,tipo_rutina FROM rutinas WHERE id_rutina=%s",(id_rutina,)); r=cursor.fetchone()
        if not r: raise HTTPException(404,"Rutina no encontrada")
        if r[0]!=datos.id_usuario or r[1]!='PERSONAL': raise HTTPException(403,"No puedes modificar esta rutina")
        if not datos.nombre.strip(): raise HTTPException(400,"El nombre de la rutina es obligatorio")
        cursor.execute("UPDATE rutinas SET nombre=%s,descripcion=%s WHERE id_rutina=%s",(datos.nombre.strip(),datos.descripcion.strip(),id_rutina))
        cursor.execute("DELETE FROM rutina_ejercicio WHERE id_rutina=%s",(id_rutina,)); _guardar_ejercicios(cursor,id_rutina,datos.ejercicios)
        conexion.commit(); return {"exito":True,"mensaje":"Rutina personal actualizada correctamente"}
    except HTTPException: conexion.rollback(); raise
    except Exception as error: conexion.rollback(); print("ERROR EDITANDO RUTINA PERSONAL:",error); raise HTTPException(500,"No se pudo actualizar la rutina personal")
    finally: cursor.close(); conexion.close()

@app.delete("/usuario/rutinas/personales/{id_rutina}/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def eliminar_rutina_personal(id_rutina:int,id_usuario:int):
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        cursor.execute("SELECT id_rol,estado FROM usuarios WHERE id_usuario=%s",(id_usuario,)); u=cursor.fetchone()
        if not u: raise HTTPException(404,"Usuario no encontrado")
        if u[0]!=1: raise HTTPException(403,"Solo los usuarios pueden eliminar rutinas personales")
        if not u[1]: raise HTTPException(403,"El usuario está inactivo")
        cursor.execute("SELECT id_usuario,tipo_rutina FROM rutinas WHERE id_rutina=%s",(id_rutina,)); r=cursor.fetchone()
        if not r: raise HTTPException(404,"Rutina no encontrada")
        if r[0]!=id_usuario or r[1]!='PERSONAL': raise HTTPException(403,"No puedes eliminar esta rutina")
        cursor.execute("DELETE FROM rutina_ejercicio WHERE id_rutina=%s",(id_rutina,)); cursor.execute("DELETE FROM rutinas WHERE id_rutina=%s",(id_rutina,)); conexion.commit()
        return {"exito":True,"mensaje":"Rutina personal eliminada correctamente"}
    except HTTPException: conexion.rollback(); raise
    except Exception as error: conexion.rollback(); print("ERROR ELIMINANDO RUTINA PERSONAL:",error); raise HTTPException(500,"No se pudo eliminar la rutina personal")
    finally: cursor.close(); conexion.close()

@app.get("/usuario/rutinas/personales/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def obtener_rutinas_personales(id_usuario:int):
    conexion=obtener_conexion(); cursor=conexion.cursor()
    try:
        cursor.execute("SELECT id_rol,estado FROM usuarios WHERE id_usuario=%s",(id_usuario,)); u=cursor.fetchone()
        if not u: raise HTTPException(404,"El usuario no existe")
        if u[0]!=1: raise HTTPException(403,"Solo los usuarios pueden consultar sus rutinas personales")
        if not u[1]: raise HTTPException(403,"El usuario está bloqueado")
        cursor.execute("""SELECT r.id_rutina,r.nombre,r.descripcion,r.fecha_creacion,r.estado,re.id_rutina_ejercicio,e.id_ejercicio,e.nombre,re.series,re.repeticiones,re.peso,re.descanso,re.orden FROM rutinas r LEFT JOIN rutina_ejercicio re ON re.id_rutina=r.id_rutina LEFT JOIN ejercicios e ON e.id_ejercicio=re.id_ejercicio WHERE r.id_usuario=%s AND r.tipo_rutina='PERSONAL' ORDER BY r.fecha_creacion DESC,re.orden""",(id_usuario,))
        rutinas={}
        for row in cursor.fetchall():
            rid=row[0]; rutinas.setdefault(rid,{"id_rutina":rid,"nombre":row[1],"descripcion":row[2],"fecha_creacion":row[3],"estado":row[4],"tipo_rutina":"PERSONAL","ejercicios":[]})
            if row[5] is not None: rutinas[rid]["ejercicios"].append({"id_rutina_ejercicio":row[5],"id_ejercicio":row[6],"nombre":row[7],"series":row[8],"repeticiones":row[9],"peso":float(row[10]) if row[10] is not None else None,"descanso":row[11],"orden":row[12]})
        return {"exito":True,"rutinas":list(rutinas.values())}
    finally: cursor.close(); conexion.close()
# =========================================================
# ACTUALIZAR DATOS DEL PERFIL DEL USUARIO
# =========================================================

@app.put("/perfil/{id_usuario}", dependencies=[Depends(verificar_acceso)])
def actualizar_perfil(
    id_usuario: int,
    datos: EditarPerfil
):

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        cursor.execute("""
            SELECT id_usuario
            FROM usuarios
            WHERE id_usuario = %s
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if usuario is None:
            raise HTTPException(
                status_code=404,
                detail="El usuario no existe"
            )

        cursor.execute("""
            UPDATE usuarios
            SET
                nombre = %s,
                apellido = %s,
                correo = %s,
                telefono = %s
            WHERE id_usuario = %s
            RETURNING
                id_usuario,
                nombre,
                apellido,
                correo,
                telefono
        """, (
            datos.nombre,
            datos.apellido,
            datos.correo,
            datos.telefono,
            id_usuario
        ))

        usuario_actualizado = cursor.fetchone()

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Perfil actualizado correctamente",
            "usuario": {
                "id_usuario": usuario_actualizado[0],
                "nombre": usuario_actualizado[1],
                "apellido": usuario_actualizado[2],
                "correo": usuario_actualizado[3],
                "telefono": usuario_actualizado[4]
            }
        }

    except HTTPException:
        conexion.rollback()
        raise

    except Exception as error:

        conexion.rollback()

        print(
            "ERROR AL ACTUALIZAR PERFIL:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudo actualizar el perfil"
        )

    finally:

        cursor.close()
        conexion.close()


# =========================================================
# DASHBOARD ADMINISTRATIVO - RESUMEN GENERAL
# =========================================================

@app.get("/admin/dashboard/stats", dependencies=[Depends(verificar_acceso)])
def obtener_estadisticas_dashboard():

    conexion = obtener_conexion()
    cursor = conexion.cursor()

    try:

        # =====================================================
        # USUARIOS
        # =====================================================

        cursor.execute("""
            SELECT
                COUNT(*) AS total,
                COUNT(*) FILTER (WHERE estado = TRUE) AS activos,
                COUNT(*) FILTER (WHERE estado = FALSE) AS bloqueados
            FROM usuarios
        """)

        usuarios = cursor.fetchone()

        total_usuarios = usuarios[0] or 0
        usuarios_activos = usuarios[1] or 0
        usuarios_bloqueados = usuarios[2] or 0


        # =====================================================
        # RUTINAS
        # =====================================================

        cursor.execute("""
            SELECT COUNT(*)
            FROM rutinas
        """)

        total_rutinas = cursor.fetchone()[0] or 0


        # =====================================================
        # CLASES
        # =====================================================

        cursor.execute("""
            SELECT COUNT(*)
            FROM clases
        """)

        total_clases = cursor.fetchone()[0] or 0


        # =====================================================
        # PUBLICACIONES
        # =====================================================

        cursor.execute("""
            SELECT COUNT(*)
            FROM publicaciones
        """)

        total_publicaciones = cursor.fetchone()[0] or 0


        # =====================================================
        # PORCENTAJE DE USUARIOS ACTIVOS
        # =====================================================

        if total_usuarios > 0:

            porcentaje_usuarios_activos = round(
                (usuarios_activos / total_usuarios) * 100
            )

        else:

            porcentaje_usuarios_activos = 0


        # =====================================================
        # PORCENTAJE DE PUBLICACIONES
        # =====================================================

        porcentaje_publicaciones = (
            100 if total_publicaciones > 0 else 0
        )


        # =====================================================
        # PORCENTAJE DE CLASES
        # =====================================================

        porcentaje_clases = (
            100 if total_clases > 0 else 0
        )


        # =====================================================
        # RESPUESTA
        # =====================================================

        return {

            "exito": True,

            "usuarios": {
                "total": total_usuarios,
                "activos": usuarios_activos,
                "bloqueados": usuarios_bloqueados,
                "porcentaje_activos": porcentaje_usuarios_activos
            },

            "rutinas": {
                "total": total_rutinas
            },

            "clases": {
                "total": total_clases,
                "porcentaje": porcentaje_clases
            },

            "publicaciones": {
                "total": total_publicaciones,
                "porcentaje": porcentaje_publicaciones
            }

        }


    except Exception as error:

        print(
            "ERROR AL OBTENER ESTADÍSTICAS DEL DASHBOARD:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="No se pudieron obtener las estadísticas del dashboard"
        )


    finally:

        cursor.close()
        conexion.close()



# =========================================================
# COMUNICADOS DEL ADMINISTRADOR
# =========================================================

@app.get("/admin/comunicados", dependencies=[Depends(verificar_acceso)])
def listar_comunicados(request: Request):
    requiere_admin(request)

    conexion = obtener_conexion()
    try:
        cursor = conexion.cursor()
        cursor.execute("""
            SELECT
                id_comunicado,
                titulo,
                mensaje,
                destinatarios,
                prioridad,
                estado,
                id_admin,
                fecha_creacion,
                fecha_actualizacion
            FROM comunicados
            ORDER BY fecha_creacion DESC
        """)

        filas = cursor.fetchall()

        comunicados = []
        for fila in filas:
            comunicados.append({
                "id_comunicado": fila[0],
                "titulo": fila[1],
                "mensaje": fila[2],
                "destinatarios": fila[3],
                "prioridad": fila[4],
                "estado": fila[5],
                "id_admin": fila[6],
                "fecha_creacion": fila[7].isoformat() if fila[7] else None,
                "fecha_actualizacion": fila[8].isoformat() if fila[8] else None
            })

        return {
            "exito": True,
            "total": len(comunicados),
            "comunicados": comunicados
        }
    finally:
        conexion.close()


@app.post("/admin/comunicados", dependencies=[Depends(verificar_acceso)])
def crear_comunicado(datos: CrearComunicado, request: Request):
    id_admin = requiere_admin(request)

    titulo = datos.titulo.strip()
    mensaje = datos.mensaje.strip()

    if not titulo:
        raise HTTPException(status_code=400, detail="El título es obligatorio.")

    if len(titulo) > 100:
        raise HTTPException(status_code=400, detail="El título no puede superar los 100 caracteres.")

    if not mensaje:
        raise HTTPException(status_code=400, detail="El mensaje es obligatorio.")

    if len(mensaje) > 2000:
        raise HTTPException(status_code=400, detail="El mensaje no puede superar los 2000 caracteres.")

    if datos.destinatarios not in ["Todos", "Usuarios", "Entrenadores"]:
        raise HTTPException(status_code=400, detail="Destinatarios no válidos.")

    if datos.prioridad not in ["Normal", "Importante", "Urgente"]:
        raise HTTPException(status_code=400, detail="Prioridad no válida.")

    if datos.estado not in ["Publicado", "Borrador"]:
        raise HTTPException(status_code=400, detail="Estado no válido.")

    conexion = obtener_conexion()
    try:
        cursor = conexion.cursor()
        cursor.execute("""
            INSERT INTO comunicados (
                titulo,
                mensaje,
                destinatarios,
                prioridad,
                estado,
                id_admin,
                fecha_actualizacion
            )
            VALUES (%s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
            RETURNING
                id_comunicado,
                titulo,
                mensaje,
                destinatarios,
                prioridad,
                estado,
                id_admin,
                fecha_creacion,
                fecha_actualizacion
        """, (
            titulo,
            mensaje,
            datos.destinatarios,
            datos.prioridad,
            datos.estado,
            id_admin
        ))

        fila = cursor.fetchone()
        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Comunicado guardado correctamente.",
            "comunicado": {
                "id_comunicado": fila[0],
                "titulo": fila[1],
                "mensaje": fila[2],
                "destinatarios": fila[3],
                "prioridad": fila[4],
                "estado": fila[5],
                "id_admin": fila[6],
                "fecha_creacion": fila[7].isoformat() if fila[7] else None,
                "fecha_actualizacion": fila[8].isoformat() if fila[8] else None
            }
        }
    except Exception:
        conexion.rollback()
        raise
    finally:
        conexion.close()


@app.patch("/admin/comunicados/{id_comunicado}/estado", dependencies=[Depends(verificar_acceso)])
def cambiar_estado_comunicado(
    id_comunicado: int,
    datos: CambiarEstadoComunicado,
    request: Request
):
    requiere_admin(request)

    if datos.estado not in ["Publicado", "Borrador"]:
        raise HTTPException(status_code=400, detail="Estado no válido.")

    conexion = obtener_conexion()
    try:
        cursor = conexion.cursor()
        cursor.execute("""
            UPDATE comunicados
            SET estado = %s,
                fecha_actualizacion = CURRENT_TIMESTAMP
            WHERE id_comunicado = %s
            RETURNING id_comunicado
        """, (datos.estado, id_comunicado))

        fila = cursor.fetchone()

        if not fila:
            raise HTTPException(status_code=404, detail="Comunicado no encontrado.")

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Estado actualizado correctamente."
        }
    except Exception:
        conexion.rollback()
        raise
    finally:
        conexion.close()


@app.delete("/admin/comunicados/{id_comunicado}", dependencies=[Depends(verificar_acceso)])
def eliminar_comunicado(id_comunicado: int, request: Request):
    requiere_admin(request)

    conexion = obtener_conexion()
    try:
        cursor = conexion.cursor()
        cursor.execute("""
            DELETE FROM comunicados
            WHERE id_comunicado = %s
            RETURNING id_comunicado
        """, (id_comunicado,))

        fila = cursor.fetchone()

        if not fila:
            raise HTTPException(status_code=404, detail="Comunicado no encontrado.")

        conexion.commit()

        return {
            "exito": True,
            "mensaje": "Comunicado eliminado correctamente."
        }
    except Exception:
        conexion.rollback()
        raise
    finally:
        conexion.close()


# =========================================================
# COMUNICADOS VISIBLES PARA USUARIOS Y ENTRENADORES
# =========================================================

@app.get("/comunicados/para-mi", dependencies=[Depends(verificar_acceso)])
def obtener_comunicados_para_mi(request: Request):
    usuario_actual = obtener_usuario_actual(request)
    id_usuario = usuario_actual["id_usuario"]
    conexion = obtener_conexion()

    try:
        cursor = conexion.cursor()

        # Verificar el rol del usuario conectado
        cursor.execute("""
            SELECT id_rol
            FROM usuarios
            WHERE id_usuario = %s
            AND estado = TRUE
        """, (id_usuario,))

        usuario = cursor.fetchone()

        if not usuario:
            raise HTTPException(
                status_code=401,
                detail="Usuario no encontrado o inactivo."
            )

        id_rol = usuario[0]

        if id_rol not in (1, 2):
            raise HTTPException(
                status_code=403,
                detail="Esta sección es para usuarios y entrenadores."
            )

        # Mostrar solamente comunicados publicados
        # y dirigidos al rol correspondiente
        cursor.execute("""
            SELECT
                id_comunicado,
                titulo,
                mensaje,
                destinatarios,
                prioridad,
                fecha_creacion
            FROM comunicados
            WHERE estado = 'Publicado'
            AND (
                    destinatarios = 'Todos'
                    OR (destinatarios = 'Usuarios' AND %s = 1)
                    OR (destinatarios = 'Entrenadores' AND %s = 2)
            )
            ORDER BY fecha_creacion DESC
        """, (id_rol, id_rol))

        filas = cursor.fetchall()

        return {
            "exito": True,
            "comunicados": [
                {
                    "id_comunicado": fila[0],
                    "titulo": fila[1],
                    "mensaje": fila[2],
                    "destinatarios": fila[3],
                    "prioridad": fila[4],
                    "fecha_creacion": (
                        fila[5].isoformat()
                        if fila[5] else None
                    )
                }
                for fila in filas
            ]
        }

    finally:
        conexion.close()



app.mount(
    "/",
    StaticFiles(
        directory="frontend",
        html=True
    ),
    name="frontend"
)
