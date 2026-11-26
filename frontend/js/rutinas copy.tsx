// // =========================================================
// // URL del backend
// // =========================================================

// const API_URL = "http://127.0.0.1:8000";

// // =========================================================
// // Variables principales
// // =========================================================

// let rutinas = [];
// let ejercicios = [];
// let rutinaSeleccionada = null;


// // =========================================================
// // ABRIR FORMULARIO
// // =========================================================


// function abrirFormulario() {

//     document.getElementById("formulario").classList.remove("oculto");

//     document.getElementById("tituloFormulario").textContent =
//         "Crear nueva rutina";

//     limpiarFormulario();
// }

// // =========================================================
// // CERRAR FORMULARIO
// // =========================================================


// function cerrarFormulario() {

//     document.getElementById("formulario").classList.add("oculto");

//     limpiarFormulario();
// }

// // =========================================================
// // LIMPIAR
// // =========================================================


// function limpiarFormulario() {

//     document.getElementById("rutinaId").value = "";
//     document.getElementById("nombre").value = "";
//     document.getElementById("zona").value = "";
//     document.getElementById("descripcion").value = "";
//     document.getElementById("ejercicio").value = "";
//     document.getElementById("series").value = "";
//     document.getElementById("repeticiones").value = "";

//     ejercicios = [];

//     mostrarEjercicios();
// }

// // =========================================================
// // AGREGAR EJERCICIO
// // =========================================================

// async function agregarEjercicio() {

//     const nombre =
//         document.getElementById("ejercicio").value.trim();


//     const series =
//         document.getElementById("series").value;


//     const repeticiones =
//         document.getElementById("repeticiones").value;


//     if (!nombre || !series || !repeticiones) {

//         alert(
//             "Completa los datos del ejercicio."
//         );

//         return;
//     }


//     try {

//         // Obtener ejercicios actuales
//         const respuesta =
//             await fetch(`${API_URL}/ejercicios`);


//         const datos =
//             await respuesta.json();


//         if (!respuesta.ok) {

//             throw new Error(
//                 "No se pudieron obtener los ejercicios."
//             );
//         }


//         // Buscar ejercicio
//         const ejercicioBD =
//             datos.ejercicios.find(e =>
//                 e.nombre.trim().toLowerCase() ===
//                 nombre.toLowerCase()
//             );


//         // -----------------------------------------------------
//         // SI EXISTE
//         // -----------------------------------------------------

//         if (ejercicioBD) {

//             ejercicios.push({

//                 id_ejercicio:
//                     ejercicioBD.id_ejercicio,

//                 nombre:
//                     ejercicioBD.nombre,

//                 series:
//                     Number(series),

//                 repeticiones:
//                     Number(repeticiones)

//             });


//             alert(
//                 `"${ejercicioBD.nombre}" agregado a la rutina.`
//             );

//         }


//         // -----------------------------------------------------
//         // SI NO EXISTE
//         // -----------------------------------------------------

//         else {

//             const crear =
//                 confirm(
//                     `El ejercicio "${nombre}" no existe en la base de datos.\n\n¿Quieres crearlo?`
//                 );


//             if (!crear) {
//                 return;
//             }


//             const zona = document.getElementById("zona").value;

//             const categorias = {
//                 "Piernas": 1,
//                 "Pecho": 2,
//                 "Espalda": 3,
//                 "Brazos": 4,
//                 "Hombros": 5,
//                 "Abdomen": 6,
//                 "Cardio": 7
//             };

//             const idCategoria = categorias[zona];

//             if (!idCategoria) {
//                 alert("Selecciona una zona muscular válida.");
//                 return;
//             }

//             const parametros =
//                 new URLSearchParams({

//                     nombre: nombre,

//                     id_categoria: idCategoria,

//                     descripcion:
//                         "Ejercicio agregado desde GymFull",

//                     dificultad:
//                         "Media"

//                 });


//             const respuestaCrear =
//                 await fetch(
//                     `${API_URL}/ejercicios?${parametros}`,
//                     {
//                         method: "POST"
//                     }
//                 );


//             const datosCrear =
//                 await respuestaCrear.json();


//             if (!respuestaCrear.ok) {

//                 throw new Error(
//                     datosCrear.detail ||
//                     "No se pudo crear el ejercicio."
//                 );
//             }


//             ejercicios.push({

//                 id_ejercicio:
//                     datosCrear.id_ejercicio,

//                 nombre:
//                     nombre,

//                 series:
//                     Number(series),

//                 repeticiones:
//                     Number(repeticiones)

//             });


//             alert(
//                 `"${nombre}" fue creado y agregado a la rutina.`
//             );


//             // Actualizar opciones
//             await cargarEjerciciosBD();

//         }


//         // Limpiar campos

//         document
//             .getElementById("ejercicio")
//             .value = "";


//         document
//             .getElementById("series")
//             .value = "";


//         document
//             .getElementById("repeticiones")
//             .value = "";


//         mostrarEjercicios();


//     } catch (error) {

//         console.error(
//             "Error al agregar ejercicio:",
//             error
//         );


//         alert(
//             error.message
//         );

//     }

// }

// // =========================================================
// // MOSTRAR EJERCICIOS
// // =========================================================


// function mostrarEjercicios() {

//     const lista = document.getElementById("listaEjercicios");

//     lista.innerHTML = "";

//     ejercicios.forEach((ejercicio, index) => {

//         lista.innerHTML += `
//             <div class="ejercicio-item">

//                 <span>
//                     🏋️ ${ejercicio.nombre}
//                     - ${ejercicio.series} series
//                     x ${ejercicio.repeticiones} rep.
//                 </span>

//                 <span
//                     class="eliminar-ejercicio"
//                     onclick="eliminarEjercicio(${index})">
//                     Eliminar
//                 </span>

//             </div>
//         `;
//     });
// }

// // =========================================================
// // ELIMINAR EJERCICIO
// // =========================================================


// function eliminarEjercicio(index) {

//     ejercicios.splice(index, 1);

//     mostrarEjercicios();
// }


// // =========================================================
// // MOSTRAR RUTINAS
// // =========================================================

// function mostrarRutinas() {

//     const contenedor =
//         document.getElementById("rutinas");

//     const buscar =
//         document.getElementById("buscar").value.toLowerCase();

//     contenedor.innerHTML = "";


//     const filtradas =
//         rutinas.filter(r =>
//             r.nombre.toLowerCase().includes(buscar)
//         );


//     filtradas.forEach(rutina => {

//         contenedor.innerHTML += `

//             <div class="rutina">

//                 <span class="badge">
//                     ${rutina.nivel || ""}
//                 </span>


//                 <h3>
//                     ${rutina.nombre}
//                 </h3>


//                 <p>
//                     ${rutina.descripcion || ""}
//                 </p>


//                 <p>
//                     🏋️ ${rutina.ejercicios
//                 ? rutina.ejercicios.length
//                 : 0}
//                     ejercicios
//                 </p>


//                 <p>
//                     👤 ${rutina.asignado || "Sin asignar"}
//                 </p>


//                 <div class="botones-rutina">


//                     <button
//                         onclick="editarRutina(${rutina.id_rutina})">

//                         Editar

//                     </button>


//                     <button
//                         onclick="abrirAsignar(${rutina.id_rutina})">

//                         Asignar

//                     </button>


//                     <button
//                         onclick="abrirCompartir(${rutina.id_rutina})">

//                         Compartir

//                     </button>


//                     <button
//                         onclick="eliminarRutina(${rutina.id_rutina})">

//                         🗑

//                     </button>


//                 </div>

//             </div>

//         `;

//     });


//     actualizarEstadisticas();

// }

// // =========================================================
// // CARGAR RUTINAS DESDE LA API
// // =========================================================

// async function cargarRutinas() {

//     try {

//         const respuesta = await fetch(`${API_URL}/rutinas`);

//         if (!respuesta.ok) {
//             throw new Error("No se pudieron obtener las rutinas.");
//         }

//         const datos = await respuesta.json();

//         rutinas = datos.rutinas || [];

//         mostrarRutinas();

//     } catch (error) {

//         console.error("Error al cargar las rutinas:", error);

//         alert("No se pudieron cargar las rutinas desde la API.");
//     }
// }

// // =========================================================
// // CARGAR EJERCICIOS DE LA BASE DE DATOS
// // =========================================================

// async function cargarEjerciciosBD() {

//     try {

//         const respuesta =
//             await fetch(`${API_URL}/ejercicios`);


//         if (!respuesta.ok) {

//             throw new Error(
//                 "No se pudieron cargar los ejercicios."
//             );
//         }


//         const datos =
//             await respuesta.json();


//         const lista =
//             document.getElementById(
//                 "listaEjerciciosBD"
//             );


//         lista.innerHTML = "";


//         datos.ejercicios.forEach(ejercicio => {

//             const opcion =
//                 document.createElement("option");


//             opcion.value =
//                 ejercicio.nombre;


//             lista.appendChild(opcion);

//         });


//     } catch (error) {

//         console.error(
//             "Error cargando ejercicios:",
//             error
//         );

//     }

// }

// // =========================================================
// // GUARDAR RUTINA
// // =========================================================

// async function guardarRutina() {

//     const nombre =
//         document.getElementById("nombre").value;

//     const zona =
//         document.getElementById("zona").value;

//     const descripcion =
//         document.getElementById("descripcion").value;

//     const id =
//         document.getElementById("rutinaId").value;


//     // ---------------------------------------------------------
//     // VALIDACIONES
//     // ---------------------------------------------------------

//     if (!nombre || !zona) {

//         alert("Completa el nombre y la zona muscular.");

//         return;
//     }


//     if (ejercicios.length === 0) {

//         alert("Agrega al menos un ejercicio.");

//         return;
//     }


//     try {

//         // ---------------------------------------------------------
//         // OBTENER USUARIO
//         // ---------------------------------------------------------

//         const usuario =
//             JSON.parse(localStorage.getItem("usuario"));


//         if (!usuario) {

//             alert("No se encontró el usuario que inició sesión.");

//             return;
//         }


//         // =========================================================
//         // CREAR RUTINA
//         // =========================================================

//         if (!id) {

//             const respuesta =
//                 await fetch(`${API_URL}/rutinas`, {

//                     method: "POST",

//                     headers: {
//                         "Content-Type": "application/json"
//                     },

//                     body: JSON.stringify({

//                         id_usuario: usuario.id_usuario,

//                         nombre: nombre,

//                         descripcion: descripcion,

//                         nivel: zona,

//                         estado: true

//                     })

//                 });


//             const datos =
//                 await respuesta.json();


//             if (!respuesta.ok) {

//                 console.error(
//                     "Error al crear rutina:",
//                     datos
//                 );

//                 throw new Error(
//                     datos.detail ||
//                     "No se pudo crear la rutina."
//                 );
//             }


//             // -----------------------------------------------------
//             // ID REAL DE LA RUTINA CREADA EN POSTGRESQL
//             // -----------------------------------------------------

//             const idRutina =
//                 datos.id_rutina;


//             console.log(
//                 "Rutina creada con ID:",
//                 idRutina
//             );


//             // =====================================================
//             // OBTENER EJERCICIOS DE LA BASE DE DATOS
//             // =====================================================

//             const respuestaEjercicios =
//                 await fetch(`${API_URL}/ejercicios`);


//             const datosEjercicios =
//                 await respuestaEjercicios.json();


//             if (!respuestaEjercicios.ok) {

//                 throw new Error(
//                     "No se pudieron obtener los ejercicios."
//                 );
//             }


//             // =====================================================
//             // GUARDAR CADA EJERCICIO EN LA RUTINA
//             // =====================================================

//             for (const ejercicio of ejercicios) {

//                 const ejercicioBD =
//                     datosEjercicios.ejercicios.find(e =>
//                         e.nombre.trim().toLowerCase() ===
//                         ejercicio.nombre.trim().toLowerCase()
//                     );


//                 if (!ejercicioBD) {

//                     throw new Error(
//                         `El ejercicio "${ejercicio.nombre}" no existe en la base de datos.`
//                     );
//                 }


//                 const parametros =
//                     new URLSearchParams({

//                         id_ejercicio:
//                             ejercicioBD.id_ejercicio,

//                         series:
//                             ejercicio.series,

//                         repeticiones:
//                             ejercicio.repeticiones

//                     });


//                 const respuestaGuardar =
//                     await fetch(
//                         `${API_URL}/rutinas/${idRutina}/ejercicios?${parametros}`,
//                         {
//                             method: "POST"
//                         }
//                     );


//                 const datosGuardar =
//                     await respuestaGuardar.json();


//                 if (!respuestaGuardar.ok) {

//                     console.error(
//                         "Error al guardar ejercicio:",
//                         datosGuardar
//                     );

//                     throw new Error(
//                         datosGuardar.detail ||
//                         `No se pudo guardar el ejercicio "${ejercicio.nombre}".`
//                     );
//                 }

//             }


//             alert(
//                 "Rutina y ejercicios guardados correctamente."
//             );


//             cerrarFormulario();


//             // Volver a cargar desde PostgreSQL
//             await cargarRutinas();


//             return;
//         }


//         // =========================================================
//         // EDITAR RUTINA
//         // =========================================================

//         const respuesta =
//             await fetch(`${API_URL}/rutinas/${id}`, {

//                 method: "PUT",

//                 headers: {
//                     "Content-Type": "application/json"
//                 },

//                 body: JSON.stringify({

//                     id_usuario: usuario.id_usuario,

//                     nombre: nombre,

//                     descripcion: descripcion,

//                     nivel: zona,

//                     estado: true

//                 })

//             });


//         const datos =
//             await respuesta.json();


//         if (!respuesta.ok) {

//             console.error(
//                 "Error al actualizar rutina:",
//                 datos
//             );

//             throw new Error(
//                 datos.detail ||
//                 "No se pudo actualizar la rutina."
//             );
//         }


//         alert(
//             "Rutina actualizada correctamente."
//         );


//         cerrarFormulario();


//         await cargarRutinas();


//     } catch (error) {

//         console.error(
//             "Error al guardar la rutina:",
//             error
//         );

//         alert(error.message);

//     }

// }

// // =========================================================
// // EDITAR RUTINA
// // =========================================================

// function editarRutina(id_rutina) {

//     const rutina =
//         rutinas.find(
//             r => r.id_rutina === id_rutina
//         );


//     if (!rutina) {

//         alert("No se encontró la rutina.");

//         return;
//     }


//     document
//         .getElementById("formulario")
//         .classList.remove("oculto");


//     document
//         .getElementById("tituloFormulario")
//         .textContent = "Editar rutina";


//     document
//         .getElementById("rutinaId")
//         .value = rutina.id_rutina;


//     document
//         .getElementById("nombre")
//         .value = rutina.nombre;


//     document
//         .getElementById("zona")
//         .value = rutina.nivel;


//     document
//         .getElementById("descripcion")
//         .value =
//         rutina.descripcion || "";


//     ejercicios =
//         rutina.ejercicios || [];


//     mostrarEjercicios();

// }


// // =========================================================
// // ELIMINAR RUTINA
// // =========================================================

// async function eliminarRutina(id_rutina) {

//     if (!confirm("¿Quieres eliminar esta rutina?")) {
//         return;
//     }


//     try {

//         const respuesta =
//             await fetch(
//                 `${API_URL}/rutinas/${id_rutina}`,
//                 {
//                     method: "DELETE"
//                 }
//             );


//         const datos =
//             await respuesta.json();


//         if (!respuesta.ok) {

//             console.error(
//                 "Error al eliminar:",
//                 datos
//             );

//             throw new Error(
//                 datos.detail ||
//                 "No se pudo eliminar la rutina."
//             );
//         }


//         alert(
//             "Rutina eliminada correctamente."
//         );


//         // Volver a cargar desde PostgreSQL
//         await cargarRutinas();


//     } catch (error) {

//         console.error(
//             "Error al eliminar rutina:",
//             error
//         );


//         alert(
//             error.message
//         );

//     }

// }

// // ABRIR ASIGNAR

// function abrirAsignar(id) {

//     rutinaSeleccionada = id;

//     document
//         .getElementById("modalAsignar")
//         .classList.remove("oculto");
// }


// // ASIGNAR RUTINA

// function asignarRutina() {

//     const cliente =
//         document.getElementById("cliente").value;

//     const rutina =
//         rutinas.find(r => r.id === rutinaSeleccionada);

//     rutina.asignado = cliente;

//     localStorage.setItem(
//         "rutinas",
//         JSON.stringify(rutinas)
//     );

//     alert("Rutina asignada correctamente.");

//     cerrarModal("modalAsignar");

//     mostrarRutinas();
// }


// // ABRIR COMPARTIR

// function abrirCompartir(id) {

//     rutinaSeleccionada = id;

//     document
//         .getElementById("modalCompartir")
//         .classList.remove("oculto");
// }


// // COMPARTIR

// function compartirRutina() {

//     const correo =
//         document.getElementById("correoCompartir").value;

//     if (!correo) {
//         alert("Escribe un correo.");
//         return;
//     }

//     const rutina =
//         rutinas.find(r => r.id === rutinaSeleccionada);

//     rutina.compartida = true;

//     localStorage.setItem(
//         "rutinas",
//         JSON.stringify(rutinas)
//     );

//     alert(
//         `La rutina "${rutina.nombre}" fue compartida con ${correo}.`
//     );

//     document.getElementById("correoCompartir").value = "";

//     cerrarModal("modalCompartir");

//     mostrarRutinas();
// }


// // CERRAR MODAL

// function cerrarModal(id) {

//     document
//         .getElementById(id)
//         .classList.add("oculto");
// }


// // ESTADISTICAS

// function actualizarEstadisticas() {

//     document.getElementById("totalRutinas").textContent =
//         rutinas.length;

//     document.getElementById("rutinasAsignadas").textContent =
//         rutinas.filter(r => r.asignado).length;

//     document.getElementById("rutinasCompartidas").textContent =
//         rutinas.filter(r => r.compartida).length;
// }


// // =========================================================
// // INICIAR
// // =========================================================

// cargarRutinas();

// cargarEjerciciosBD();