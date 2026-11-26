console.log("GymFull - JavaScript conectado correctamente");


// =========================================================
// LOGIN
// =========================================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const correo =
            document.getElementById("correo").value.trim();

        const password =
            document.getElementById("password").value;

        const boton =
            document.getElementById("loginButton");

        const mensaje =
            document.getElementById("mensaje");


        boton.disabled = true;
        boton.textContent = "Iniciando sesión...";

        mensaje.className = "";
        mensaje.style.display = "none";


        try {

            const respuesta = await fetch("/login", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    correo: correo,
                    password: password
                })

            });


            const datos = await respuesta.json();


            console.log(
                "Respuesta del login:",
                datos
            );


            // =================================================
            // LOGIN CORRECTO
            // =================================================

            if (datos.exito) {

                mensaje.textContent =
                    "Inicio de sesión correcto";

                mensaje.className = "exito";
                mensaje.style.display = "block";


                console.log(
                    "Usuario iniciado:",
                    datos.usuario
                );


                // =================================================
                // GUARDAR USUARIO
                // =================================================

                localStorage.setItem(
                    "usuario",
                    JSON.stringify(datos.usuario)
                );


                // =================================================
                // OBTENER ROL
                // =================================================

                const rol =
                    Number(datos.usuario.id_rol);


                console.log(
                    "ID DEL ROL:",
                    rol
                );


                // =================================================
                // REDIRECCIÓN SEGÚN EL ROL
                // =================================================

                // =================================================
                // REDIRECCIÓN SEGÚN EL ROL
                // =================================================

                setTimeout(function () {

                    // =================================================
                    // ROL 1 = USUARIO
                    // =================================================

                    if (rol === 1) {

                        console.log(
                            "Redirigiendo al panel del usuario..."
                        );

                        window.location.href =
                            "/index2.html";

                    }


                    // =================================================
                    // ROL 2 = ENTRENADOR
                    // =================================================

                    else if (rol === 2) {

                        console.log(
                            "Redirigiendo al panel del entrenador..."
                        );

                        window.location.href =
                            "/entrenador.html";

                    }


                    // =================================================
                    // ROL 3 = ADMINISTRADOR
                    // =================================================

                    else if (rol === 3) {

                        console.log(
                            "Redirigiendo al panel del administrador..."
                        );

                        window.location.href =
                            "/admin.html";

                    }


                    // =================================================
                    // ROL DESCONOCIDO
                    // =================================================

                    else {

                        console.error(
                            "Rol no válido:",
                            rol
                        );

                        localStorage.removeItem(
                            "usuario"
                        );

                        alert(
                            "El usuario no tiene un rol válido."
                        );

                        window.location.href =
                            "/login.html";
                    }

                }, 500);

            } else {

                mensaje.textContent =
                    datos.mensaje ||
                    "Correo o contraseña incorrectos.";

                mensaje.className = "error";
                mensaje.style.display = "block";


                boton.disabled = false;
                boton.textContent = "Iniciar sesión";

            }


        } catch (error) {

            console.error(
                "Error en el login:",
                error
            );


            mensaje.textContent =
                "No se pudo conectar con el servidor.";

            mensaje.className = "error";
            mensaje.style.display = "block";


            boton.disabled = false;
            boton.textContent =
                "Iniciar sesión";

        }

    });

}



// =========================================================
// REGISTRO
// =========================================================

const registerForm =
    document.getElementById("registerForm");


if (registerForm) {

    registerForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const nombre =
                document.getElementById("nombre")
                    .value.trim();


            const apellido =
                document.getElementById("apellido")
                    .value.trim();


            const correo =
                document.getElementById("correo")
                    .value.trim();


            const password =
                document.getElementById("password")
                    .value;


            const telefonoInput =
                document.getElementById("telefono");


            const telefono =
                telefonoInput
                    ? telefonoInput.value.trim()
                    : "";


            const boton =
                document.getElementById("registerButton");


            const mensaje =
                document.getElementById("mensaje");


            boton.disabled = true;
            boton.textContent =
                "Creando cuenta...";


            mensaje.className = "";
            mensaje.style.display = "none";


            try {

                // =================================================
                // CREAR CUENTA
                // =================================================

                const respuesta =
                    await fetch("/registro", {

                        method: "POST",

                        headers: {
                            "Content-Type":
                                "application/json"
                        },

                        body: JSON.stringify({

                            nombre: nombre,

                            apellido: apellido,

                            correo: correo,

                            password: password,

                            telefono:
                                telefono || null

                        })

                    });


                const datos =
                    await respuesta.json();


                console.log(
                    "Respuesta del registro:",
                    datos
                );


                // =================================================
                // REGISTRO CORRECTO
                // =================================================

                if (datos.exito) {

                    mensaje.textContent =
                        "Cuenta creada. Iniciando sesión...";

                    mensaje.className =
                        "exito";

                    mensaje.style.display =
                        "block";


                    // =================================================
                    // LOGIN AUTOMÁTICO
                    // =================================================

                    const loginRespuesta =
                        await fetch("/login", {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                correo: correo,

                                password: password

                            })

                        });


                    const loginDatos =
                        await loginRespuesta.json();


                    console.log(
                        "Login automático:",
                        loginDatos
                    );


                    if (loginDatos.exito) {


                        // =================================================
                        // GUARDAR USUARIO
                        // =================================================

                        localStorage.setItem(
                            "usuario",
                            JSON.stringify(
                                loginDatos.usuario
                            )
                        );


                        // =================================================
                        // OBTENER ROL
                        // =================================================

                        const rol =
                            Number(
                                loginDatos.usuario.id_rol
                            );


                        console.log(
                            "ROL DEL USUARIO REGISTRADO:",
                            rol
                        );


                        // =================================================
                        // REDIRECCIÓN SEGÚN ROL
                        // =================================================

                        setTimeout(function () {

                            // 1 = USUARIO
                            if (rol === 1) {

                                console.log("Redirigiendo al panel del usuario...");

                                window.location.href = "/index2.html";

                            }

                            // 2 = ENTRENADOR
                            else if (rol === 2) {

                                console.log("Redirigiendo al panel del entrenador...");

                                window.location.href = "/entrenador.html";

                            }

                            // 3 = ADMINISTRADOR
                            else if (rol === 3) {

                                console.log("Redirigiendo al panel del administrador...");

                                window.location.href = "/admin.html";

                            }

                            // ROL NO VÁLIDO
                            else {

                                alert("El usuario no tiene un rol válido.");

                                localStorage.removeItem("usuario");

                                window.location.href = "/index.html";
                            }

                        }, 500);


                    } else {

                        mensaje.textContent =
                            "La cuenta fue creada, pero no se pudo iniciar sesión automáticamente.";

                        mensaje.className =
                            "error";

                        mensaje.style.display =
                            "block";


                        boton.disabled = false;

                        boton.textContent =
                            "Crear cuenta";

                    }


                } else {

                    // =================================================
                    // ERROR REGISTRO
                    // =================================================

                    mensaje.textContent =
                        datos.mensaje ||
                        "No se pudo crear la cuenta.";

                    mensaje.className =
                        "error";

                    mensaje.style.display =
                        "block";


                    boton.disabled = false;

                    boton.textContent =
                        "Crear cuenta";

                }


            } catch (error) {

                console.error(
                    "Error en el registro:",
                    error
                );


                mensaje.textContent =
                    "No se pudo conectar con el servidor.";

                mensaje.className =
                    "error";

                mensaje.style.display =
                    "block";


                boton.disabled = false;

                boton.textContent =
                    "Crear cuenta";

            }

        }
    );

}



// =========================================================
// DASHBOARD USUARIO NORMAL
// =========================================================

const nombreUsuario =
    document.getElementById("nombreUsuario");

const nombreGrande =
    document.getElementById("nombreGrande");


if (nombreUsuario || nombreGrande) {

    const usuarioGuardado =
        localStorage.getItem("usuario");


    if (!usuarioGuardado) {

        console.log("No hay usuario guardado.");

        window.location.href =
            "/login.html";

    } else {

        try {

            const usuario =
                JSON.parse(usuarioGuardado);


            console.log(
                "================================="
            );

            console.log(
                "USUARIO GUARDADO:",
                usuario
            );

            console.log(
                "NOMBRE:",
                usuario.nombre
            );

            console.log(
                "APELLIDO:",
                usuario.apellido
            );

            console.log(
                "================================="
            );


            // =================================================
            // MOSTRAR NOMBRE DEL USUARIO
            // =================================================

            const nombre =
                usuario.nombre ||
                usuario.nombres ||
                usuario.nombre_usuario ||
                "Usuario";


            const apellido =
                usuario.apellido ||
                usuario.apellidos ||
                "";


            // =================================================
            // NOMBRE COMPLETO
            // =================================================

            const nombreCompleto =
                (nombre + " " + apellido).trim();


            // =================================================
            // NOMBRE EN EL TOPBAR
            // =================================================

            if (nombreUsuario) {

                nombreUsuario.textContent =
                    nombreCompleto;

            }


            // =================================================
            // NOMBRE GRANDE DEL BIENVENIDO
            // =================================================

            if (nombreGrande) {

                nombreGrande.textContent =
                    nombreCompleto;

            }


            // =================================================
            // VERIFICAR ROL
            // =================================================

            const rol =
                Number(usuario.id_rol);


            console.log(
                "ROL DEL USUARIO:",
                rol
            );


            // =================================================
            // ENTRENADOR
            // =================================================

            if (rol === 2) {

                console.log(
                    "Usuario entrenador."
                );

            }


            // =================================================
            // ADMINISTRADOR
            // =================================================

            if (rol === 3) {

                console.log(
                    "Usuario administrador."
                );

            }

        } catch (error) {

            console.error(
                "Error leyendo usuario:",
                error
            );


            localStorage.removeItem(
                "usuario"
            );


            window.location.href =
                "/login.html";

        }

    }

}



// =========================================================
// CERRAR SESIÓN
// =========================================================

const logoutButton =
    document.getElementById(
        "logoutButton"
    );


if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "usuario"
            );


            localStorage.removeItem(
                "gymfullProfile"
            );


            window.location.href =
                "/login.html";

        }
    );

}



// =========================================================
// CONFETI DEL DASHBOARD
// =========================================================

if (
    window.location.pathname.includes(
        "index2.html"
    )
) {

    if (typeof confetti === "function") {

        confetti({

            particleCount: 150,

            spread: 100,

            origin: {
                y: 0.6
            }

        });

    }

}


// =========================================================
// TRANSICIONES ENTRE PÁGINAS
// =========================================================

// Cuando la página ya cargó
document.addEventListener("DOMContentLoaded", function () {

    document.body.classList.add("page-loaded");


    // Buscar enlaces internos de la página
    const enlaces =
        document.querySelectorAll("a[href]");


    enlaces.forEach(function (enlace) {

        enlace.addEventListener(
            "click",
            function (event) {

                const destino =
                    enlace.getAttribute("href");


                // Ignorar enlaces vacíos
                if (
                    !destino ||
                    destino === "#" ||
                    destino.startsWith("#")
                ) {
                    return;
                }


                // Ignorar enlaces externos
                if (
                    destino.startsWith("http://") ||
                    destino.startsWith("https://") ||
                    destino.startsWith("mailto:")
                ) {
                    return;
                }


                // Ignorar enlaces que abren otra pestaña
                if (
                    enlace.target === "_blank"
                ) {
                    return;
                }


                // Evitar la navegación inmediata
                event.preventDefault();


                // Activar animación de salida
                document.body.classList.add(
                    "page-leaving"
                );


                // Cambiar de página después de la animación
                setTimeout(function () {

                    window.location.href =
                        destino;

                }, 300);

            }
        );

    });

});

