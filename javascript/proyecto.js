// ============================================
// FICHA INDIVIDUAL - CÓMPUTO Y PRESUPUESTO
// ============================================

// --------------------------------------------
// 1. CONFIGURACIÓN
// --------------------------------------------
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
// --------------------------------------------
// 2. OBTENER IDENTIFICADOR DE LA URL
// --------------------------------------------
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// --------------------------------------------
// 3. OBTENER INFORMACIÓN DEL PROYECTO
// --------------------------------------------
function obtenerProyectos() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    return datos ? JSON.parse(datos) : [];
}
function obtenerProyectoActual() {
    const proyectos = obtenerProyectos();
    return proyectos.find(proyecto => proyecto.id === idProyecto);
}

const costoTotalelemento = document.getElementById("presupuesto-total-2");
const costoTotal = costoTotalelemento.textContent;

// --------------------------------------------
// 4. FUNCIONES AUXILIARES
// --------------------------------------------
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return caracteres[caracter];
    });
}
function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";
    const partes = fecha.split("-");
    if (partes.length !== 3) return "Sin fecha";
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}
function formatearFechaCreacion(fecha) {
    if (!fecha) return "Sin fecha";
    const fechaObjeto = new Date(fecha);
    if (isNaN(fechaObjeto.getTime())) return "Sin fecha";
    return fechaObjeto.toLocaleDateString("es-AR");
}
function formatearNumero(numero) {
    return Number(numero || 0).toLocaleString("es-AR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// 4. FORMATEAR MONEDA
function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// --------------------------------------------
// 5. MOSTRAR INFORMACIÓN DEL PROYECTO
// --------------------------------------------
function mostrarDatosProyecto(proyecto) {
    // Identificación
    document.getElementById("identificador-proyecto").textContent =
        proyecto.id;
    // Datos principales
    document.getElementById("nombre-proyecto").textContent =
        proyecto.nombre;
    document.getElementById("ubicacion-proyecto").textContent =
        proyecto.ubicacion || "Sin ubicación";
    document.getElementById("comitente-proyecto").textContent =
        proyecto.comitente || "Sin especificar";
    document.getElementById("superficie-proyecto").textContent =
        `${formatearNumero(proyecto.superficie)} m²`;
    document.getElementById("fecha-proyecto").textContent =
        formatearFecha(proyecto.fecha);
    document.getElementById("fecha-creacion-proyecto").textContent =
        formatearFechaCreacion(proyecto.fechaCreacion);
    document.getElementById("descripcion-proyecto").textContent =
        proyecto.descripcion || "Sin descripción.";
    // Estado del proyecto
    const estados = {
        "en-curso": "En curso",
        "pausado": "Pausado",
        "finalizado": "Finalizado"
    };
    const elementoEstado = document.getElementById("estado-proyecto");
    elementoEstado.textContent =
        estados[proyecto.estado] || "Sin estado";
    elementoEstado.className =
        `estado-proyecto estado-${proyecto.estado}`;
    // Resumen del cómputo
    const computo = Array.isArray(proyecto.computo)
        ? proyecto.computo
        : [];
    document.getElementById("total-items-computados").textContent =
        computo.length;
    // Por ahora el formato definitivo de subítems se definirá
    // cuando desarrollemos el módulo de cómputo.
    const totalSubitems = computo.reduce((total, item) => {
        return total + (
            Array.isArray(item.subitems)
                ? item.subitems.length
                : 0
        );
    }, 0);
    document.getElementById("total-subitems-computados").textContent =
        totalSubitems;
    // Título de la pestaña
    document.title =
        `${proyecto.nombre} | Cómputo y Presupuesto`;
}
// --------------------------------------------
// 6. EDITAR DATOS GENERALES
// --------------------------------------------
function editarDatosProyecto() {
    const proyecto = obtenerProyectoActual();
    if (!proyecto) return;
    const nuevoNombre = prompt(
        "Nombre del proyecto:",
        proyecto.nombre
    );
    if (nuevoNombre === null) return;
    if (!nuevoNombre.trim()) {
        alert("El nombre del proyecto no puede estar vacío.");
        return;
    }
    const nuevoComitente = prompt(
        "Comitente:",
        proyecto.comitente || ""
    );
    if (nuevoComitente === null) return;
    const nuevaUbicacion = prompt(
        "Ubicación:",
        proyecto.ubicacion || ""
    );
    if (nuevaUbicacion === null) return;
    const nuevaSuperficie = prompt(
        "Superficie (m²):",
        proyecto.superficie || 0
    );
    if (nuevaSuperficie === null) return;
    if (nuevaSuperficie.trim() === "" ||
        !Number.isFinite(Number(nuevaSuperficie)) ||
        Number(nuevaSuperficie) < 0) {
        alert("Ingresá una superficie válida.");
        return;
    }
    const nuevaFecha = prompt(
        "Fecha de inicio (AAAA-MM-DD):",
        proyecto.fecha || ""
    );
    if (nuevaFecha === null) return;
    const nuevaDescripcion = prompt(
        "Descripción:",
        proyecto.descripcion || ""
    );
    if (nuevaDescripcion === null) return;
    // Actualizar información
    const proyectos = obtenerProyectos();
    const indice = proyectos.findIndex(p => p.id === idProyecto);
    if (indice === -1) return;
    proyectos[indice] = {
        ...proyectos[indice],
        nombre: nuevoNombre.trim(),
        comitente: nuevoComitente.trim(),
        ubicacion: nuevaUbicacion.trim(),
        superficie: Number(nuevaSuperficie),
        fecha: nuevaFecha,
        descripcion: nuevaDescripcion.trim()
    };
    // Guardar cambios
    localStorage.setItem(
        CLAVE_PROYECTOS,
        JSON.stringify(proyectos)
    );
    // Actualizar pantalla
    mostrarDatosProyecto(proyectos[indice]);
}
// --------------------------------------------
// 7. MOSTRAR ERROR SI NO EXISTE EL PROYECTO
// --------------------------------------------
function mostrarErrorProyecto() {
    document.querySelector(".pagina-proyecto").style.display = "none";
    document.getElementById("error-proyecto").hidden = false;
}
//ACTUALIZA LOS ITEMS Y SUBITEMS COMPUTADOS
function actualizarIndicadoresComputo(computo) {
    // Evitamos errores si el proyecto todavía no tiene cómputo
    computo = computo || [];
    // Contamos los ítems que tienen al menos un subítem computado
    const itemsComputados = computo.filter(item =>
        item.subitems.some(subitem =>
            Number(subitem.cantidad) > 0
        )
    ).length;
    // Contamos únicamente los subítems con cantidad mayor a cero
    const subitemsComputados = computo.reduce((total, item) => {
        const cantidadComputados = item.subitems.filter(subitem =>
            Number(subitem.cantidad) > 0
        ).length;
        return total + cantidadComputados;
    }, 0);
    // Calculamos el costo total de la obra
    const costoTotal = computo.reduce((total, item) => {
        const subtotalItem = (item.subitems || []).reduce((subtotal, subitem) => {
            const cantidad = Number(subitem.cantidad) || 0;
            const precioUnitario = Number(subitem.apu?.precioUnitario) || 0;
            return subtotal + (cantidad > 0 ? cantidad * precioUnitario : 0);
        }, 0);
        return total + subtotalItem;
    }, 0);
    // Actualizamos los indicadores del HTML
    document.getElementById("total-items-computados").textContent =
        itemsComputados;
    document.getElementById("total-subitems-computados").textContent =
        subitemsComputados;
    document.getElementById("presupuesto-total").textContent =
        formatearMoneda(costoTotal);
}
// --------------------------------------------
// 8. INICIALIZACIÓN
// --------------------------------------------
function inicializarProyecto() {
    if (!idProyecto) {
        mostrarErrorProyecto();
        return;
    }
    const proyecto = obtenerProyectoActual();
    if (!proyecto) {
        mostrarErrorProyecto();
        return;
    }
    const botonPDF = document.getElementById("btn-pdf-resumen");
    if (botonPDF) {
        botonPDF.href =
            `pdf-resumen.html?id=${encodeURIComponent(idProyecto)}`;
    }
    const botonPDFDetalle = document.getElementById("btn-pdf-detalle");
    if (botonPDFDetalle) {
        botonPDFDetalle.href =
            `pdf-detalle.html?id=${encodeURIComponent(idProyecto)}`;
    }
    mostrarDatosProyecto(proyecto);
    actualizarIndicadoresComputo(proyecto.computo);
    // Evento para editar los datos generales
    document.getElementById("boton-editar-datos")
        .addEventListener("click", editarDatosProyecto);
}


// Ejecutar
inicializarProyecto();
