from pydantic import BaseModel, Field, field_validator
from datetime import date


# =========================================================
# RUTINAS
# =========================================================

class RutinaPersonal(BaseModel):
    id_usuario: int
    nombre: str
    descripcion: str = ""
    ejercicios: list[RutinaEjercicio] = Field(default_factory=list)


class CrearUsuarioAdmin(BaseModel):
    nombre: str
    apellido: str
    correo: str
    telefono: str | None = None
    password: str
    id_rol: int


class EditarUsuarioAdmin(BaseModel):
    nombre: str
    apellido: str
    correo: str
    telefono: str | None = None
    id_rol: int


# =========================================================
# MODELOS PARA COMUNICADOS DEL ADMINISTRADOR
# =========================================================

class CrearComunicado(BaseModel):
    titulo: str
    mensaje: str
    destinatarios: str = "Todos"
    prioridad: str = "Normal"
    estado: str = "Publicado"


class CambiarEstadoComunicado(BaseModel):
    estado: str


class Rutina(BaseModel):
    id_usuario: int | None = None
    nombre: str
    descripcion: str | None = None
    nivel: str | None = None
    estado: bool = True
    dia_semana: str | None = None
    tipo_rutina: str | None = None
    id_entrenadores: int | None = None


class RutinaEjercicio(BaseModel):
    id_ejercicio: int | None = None
    nombre_personalizado: str | None = None
    series: int
    repeticiones: int
    peso: float | None = None
    descanso: int | None = None
    orden: int | None = None
    

class RutinaPersonal(BaseModel):
    id_usuario: int
    nombre: str
    descripcion: str = ""
    ejercicios: list[RutinaEjercicio] = []


class RutinaEntrenador(BaseModel):
    id_entrenador: int
    nombre: str
    descripcion: str | None = None
    dia_semana: str | None = None
    ejercicios: list[RutinaEjercicio] = []


class AsignarRutina(BaseModel):
    id_rutina: int
    id_usuario: int
    id_entrenador: int


class SeleccionarEntrenador(BaseModel):
    id_usuario: int
    id_entrenador: int


# =========================================================
# LOGIN
# =========================================================

class Login(BaseModel):
    correo: str
    password: str






# =========================================================
# REGISTRO
# =========================================================

class Registro(BaseModel):
    nombre: str
    apellido: str
    correo: str
    password: str = Field(min_length=8)
    telefono: str | None = None

    tipo_documento: str
    numero_documento: str
    fecha_nacimiento: date

    peso_declarado: float
    estatura_declarada: float
    objetivo: str
    condiciones_declaradas: str | None = None

    @field_validator("password")
    @classmethod
    def validar_password(cls, valor):
        if len(valor) < 8:
            raise ValueError("La contraseña debe tener mínimo 8 caracteres.")

        if not any(letra.isalpha() for letra in valor):
            raise ValueError("La contraseña debe contener letras.")

        if not any(numero.isdigit() for numero in valor):
            raise ValueError("La contraseña debe contener números.")

        if not any(not caracter.isalnum() and not caracter.isspace() for caracter in valor):
            raise ValueError("La contraseña debe contener al menos un símbolo.")

        if any(caracter.isspace() for caracter in valor):
            raise ValueError("La contraseña no debe contener espacios.")

        return valor


# =========================================================
# PERFIL
# =========================================================

class EditarPerfil(BaseModel):
    nombre: str
    apellido: str
    correo: str
    telefono: str | None = None


# =========================================================
# COMUNIDAD
# =========================================================

class Publicacion(BaseModel):
    id_usuario: int
    texto: str


class EditarPublicacion(BaseModel):
    id_usuario: int
    texto: str


class Comentario(BaseModel):
    id_usuario: int
    texto: str


class Reaccion(BaseModel):
    id_usuario: int


class Notificacion(BaseModel):
    id_usuario: int
    texto: str


# =========================================================
# RECUPERAR CONTRASEÑA
# =========================================================

class recuperarPassword(BaseModel):
    correo: str


class restablecerPassword(BaseModel):
    contraseña: str
    token: str


# =========================================================
# PERFIL FÍSICO
# =========================================================

class PerfilFisico(BaseModel):
    id_usuario: int
    edad: int

    # Datos declarados por el usuario
    peso: float | None = None
    estatura: float | None = None
    peso_declarado: float | None = None
    estatura_declarada: float | None = None

    objetivo: str

    # Se conserva para compatibilidad con código anterior.
    # El usuario NO debe modificarlo desde su interfaz.
    nivel: str | None = None

    condiciones_declaradas: str | None = None


# =========================================================
# VALORACIÓN DEL ENTRENADOR
# =========================================================

class ValoracionFisica(BaseModel):
    id_usuario: int
    id_entrenador: int
    peso_verificado: float
    estatura_verificada: float
    nivel: str
    condicion_fisica: str | None = None
    observaciones: str | None = None