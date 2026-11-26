// * {
//     box-sizing: border-box;
//     margin: 0;
//     padding: 0;
// }

// body {
//     font-family: Arial, sans-serif;
//     background: #070711;
//     color: white;
//     min-height: 100vh;
// }

// /* HEADER */

// header {
//     height: 68px;
//     border-bottom: 1px solid #272044;
//     display: flex;
//     align-items: center;
//     justify-content: space-between;
//     padding: 0 35px;
//     background: #080812;
// }

// .logo {
//     font-size: 22px;
//     font-weight: bold;
// }

// .logo span {
//     color: white;
// }

// .logo b {
//     color: #168fff;
// }

// nav {
//     display: flex;
//     gap: 35px;
// }

// nav a {
//     color: #b8b4d0;
//     text-decoration: none;
// }

// nav a:hover,
// nav .activo {
//     color: white;
// }

// .perfil {
//     background: transparent;
//     color: white;
//     border: 1px solid #6034b8;
//     padding: 10px 20px;
//     border-radius: 10px;
// }


// /* CONTENIDO */

// main {
//     width: 90%;
//     max-width: 1200px;
//     margin: 45px auto;
// }

// .titulo {
//     display: flex;
//     justify-content: space-between;
//     align-items: center;
//     margin-bottom: 35px;
// }

// .titulo h1 {
//     font-size: 42px;
//     margin: 10px 0;
// }

// .titulo h1 span {
//     color: #7c3cff;
// }

// .titulo p {
//     color: #aaa7c4;
// }

// .etiqueta {
//     color: #168fff !important;
//     font-size: 14px;
// }


// /* BOTONES */

// .btn-principal {
//     border: none;
//     padding: 14px 22px;
//     border-radius: 12px;
//     color: white;
//     font-weight: bold;
//     cursor: pointer;
//     background: linear-gradient(90deg, #713cff, #079ce9);
// }

// .btn-principal:hover {
//     opacity: .85;
// }

// .btn-cancelar {
//     background: transparent;
//     color: white;
//     border: 1px solid #42356d;
//     padding: 12px 22px;
//     border-radius: 10px;
//     cursor: pointer;
// }

// .btn-agregar {
//     background: #18152a;
//     border: 1px solid #6636c5;
//     color: white;
//     padding: 12px;
//     border-radius: 8px;
//     cursor: pointer;
// }


// /* ESTADISTICAS */

// .estadisticas {
//     display: grid;
//     grid-template-columns: repeat(3, 1fr);
//     gap: 18px;
//     margin-bottom: 40px;
// }

// .card-estadistica {
//     background: #0e0d1c;
//     border: 1px solid #292044;
//     border-radius: 14px;
//     padding: 20px;
// }

// .card-estadistica strong {
//     font-size: 28px;
//     color: #168fff;
// }

// .card-estadistica p {
//     color: #9995b2;
//     margin-top: 5px;
// }


// /* FORMULARIO */

// .formulario {
//     background: #0d0c19;
//     border: 1px solid #34265b;
//     border-radius: 15px;
//     padding: 25px;
//     margin-bottom: 40px;
// }

// .formulario h2 {
//     margin-bottom: 20px;
// }

// .formulario h3 {
//     margin: 20px 0 10px;
// }

// .fila {
//     display: flex;
//     gap: 15px;
//     margin-bottom: 15px;
// }

// .fila > div {
//     flex: 1;
// }

// label {
//     display: block;
//     margin-bottom: 7px;
//     color: #c9c6dc;
// }

// input,
// select,
// textarea {
//     width: 100%;
//     padding: 12px;
//     background: #080812;
//     border: 1px solid #342b55;
//     border-radius: 8px;
//     color: white;
//     outline: none;
// }

// textarea {
//     height: 90px;
//     resize: vertical;
// }

// input:focus,
// select:focus,
// textarea:focus {
//     border-color: #7041ff;
// }

// .ejercicio input {
//     flex: 1;
// }

// .acciones {
//     display: flex;
//     justify-content: flex-end;
//     gap: 10px;
//     margin-top: 20px;
// }


// /* EJERCICIOS */

// .ejercicio-item {
//     display: flex;
//     justify-content: space-between;
//     background: #151329;
//     padding: 12px;
//     border-radius: 8px;
//     margin-top: 8px;
// }

// .eliminar-ejercicio {
//     color: #ff5b72;
//     cursor: pointer;
// }


// /* RUTINAS */

// .encabezado-seccion {
//     display: flex;
//     justify-content: space-between;
//     align-items: center;
//     margin-bottom: 20px;
// }

// .encabezado-seccion input {
//     max-width: 280px;
// }

// .rutinas-grid {
//     display: grid;
//     grid-template-columns: repeat(3, 1fr);
//     gap: 20px;
// }

// .rutina {
//     background: #0e0d1c;
//     border: 1px solid #292044;
//     border-radius: 14px;
//     padding: 20px;
// }

// .rutina h3 {
//     margin-bottom: 8px;
// }

// .rutina p {
//     color: #aaa7c4;
//     margin: 7px 0;
// }

// .badge {
//     display: inline-block;
//     background: #20164a;
//     color: #9b7cff;
//     padding: 5px 9px;
//     border-radius: 20px;
//     font-size: 12px;
// }

// .botones-rutina {
//     display: flex;
//     gap: 7px;
//     margin-top: 15px;
// }

// .botones-rutina button {
//     flex: 1;
//     padding: 9px;
//     border-radius: 7px;
//     cursor: pointer;
//     border: 1px solid #403568;
//     background: #131225;
//     color: white;
// }

// .botones-rutina button:hover {
//     border-color: #7041ff;
// }


// /* MODALES */

// .modal {
//     position: fixed;
//     inset: 0;
//     background: rgba(0, 0, 0, .75);
//     display: flex;
//     align-items: center;
//     justify-content: center;
// }

// .modal-contenido {
//     width: 400px;
//     background: #0e0d1c;
//     border: 1px solid #493078;
//     border-radius: 15px;
//     padding: 25px;
//     position: relative;
// }

// .modal-contenido p {
//     color: #aaa7c4;
//     margin: 10px 0 20px;
// }

// .modal-contenido input,
// .modal-contenido select {
//     margin-bottom: 15px;
// }

// .cerrar {
//     position: absolute;
//     right: 15px;
//     top: 10px;
//     background: none;
//     border: none;
//     color: white;
//     font-size: 25px;
//     cursor: pointer;
// }

// .oculto {
//     display: none;
// }


// /* RESPONSIVE */

// @media (max-width: 800px) {

//     nav {
//         display: none;
//     }

//     .titulo {
//         display: block;
//     }

//     .titulo .btn-principal {
//         margin-top: 20px;
//     }

//     .estadisticas,
//     .rutinas-grid {
//         grid-template-columns: 1fr;
//     }

//     .fila {
//         flex-direction: column;
//     }
// }
