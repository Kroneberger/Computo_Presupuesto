import { rubros } from "./database/items.js";
import { subitemsIniciales } from "./database/subitems.js";
import { materiales } from "./database/materiales.js";
import { manoObra } from "./database/manodeobra.js";
import { equipos } from "./database/equipos.js";
import { calcularAPU } from "./apu.js";

 // ==========================================
 // 1. CONFIGURACIÓN
 // ==========================================
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const VERSION_COMPUTO = 2;
const parametrosURL = new URLSearchParams(window.location.search);
const proyectoId = parametrosURL.get("id");
// Elementos HTML
const cuerpoTabla = document.getElementById("cuerpo-tabla-computo");
const filtroComputados = document.getElementById("filtro-computados");
const botonExpandir = document.getElementById("btn-expandir-todo");
const botonContraer = document.getElementById("btn-contraer-todo");
const indicadorComputados = document.getElementById("cantidad-subitems-computados");
const indicadorTotal = document.getElementById("cantidad-subitems-total");
const mensajeVacio = document.getElementById("mensaje-computo-vacio");
// Estados visuales de expansión
const rubrosExpandidos = new Set();
const itemsExpandidos = new Set();
// ==========================================
// 2. OBTENER Y GUARDAR PROYECTOS
// ==========================================
function obtenerProyectos() {
    return JSON.parse(
        localStorage.getItem(CLAVE_PROYECTOS)
    ) || [];
}
function guardarProyectos(proyectos) {
    localStorage.setItem(
        CLAVE_PROYECTOS,
        JSON.stringify(proyectos)
    );
}
function obtenerProyectoActual() {
    const proyectos = obtenerProyectos();
    return proyectos.find(
        proyecto => proyecto.id === proyectoId
    );
}
function guardarProyectoActual(proyectoActualizado) {
    const proyectos = obtenerProyectos();
    const indice = proyectos.findIndex(
        proyecto => proyecto.id === proyectoActualizado.id
    );
    if (indice === -1) return;
    proyectos[indice] = proyectoActualizado;
    guardarProyectos(proyectos);
}

function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function crearSnapshotAPU(subitemProyecto) {
    // Buscamos la ficha técnica original del subítem
    const subitemBiblioteca = subitemsIniciales.find(
        subitem => subitem.id === subitemProyecto.id
    );

    if (!subitemBiblioteca) return null;
    // Calculamos el APU utilizando las bibliotecas actuales
    const resultadoAPU = calcularAPU(
        subitemBiblioteca,
        materiales,
        manoObra,
        equipos
    );
    // Guardamos una copia de los resultados
    return {
        ...resultadoAPU,
        fechaActualizacion: new Date().toISOString()
    };
}

// ==========================================
// 3. CREAR LA ESTRUCTURA DEL CÓMPUTO
// ==========================================
function crearComputoInicial(proyecto) {
    // Recuperamos las cantidades que pudieran existir
    // en la versión anterior del cómputo.
    const cantidadesAnteriores = new Map();
    if (Array.isArray(proyecto.computo)) {
        proyecto.computo.forEach(item => {
            if (!Array.isArray(item.subitems)) return;
            item.subitems.forEach(subitem => {
                cantidadesAnteriores.set(
                    subitem.id,
                    subitem.cantidad
                );
            });
        });
    }
    // Construimos una copia de toda la biblioteca.
    const nuevoComputo = [];
    rubros.forEach(rubro => {
        rubro.items.forEach(item => {
            // Buscamos todos los subítems de este ítem.
            const subitemsDelItem = subitemsIniciales.filter(
                subitem => subitem.itemId === item.id
            );
            // Copiamos los datos de cada subítem.
            const subitemsCopiados = subitemsDelItem.map(subitem => {
                const cantidadAnterior = cantidadesAnteriores.get(subitem.id);
                return {
                    id: subitem.id,
                    codigo: subitem.codigo,
                    descripcion: subitem.descripcion,
                    unidad: subitem.unidad,
                    cantidad: cantidadAnterior > 0
                        ? cantidadAnterior
                        : null,
                    observaciones: ""
                };
            });
            nuevoComputo.push({
                id: item.id,
                codigo: item.codigo,
                nombre: item.nombre,
                rubroId: rubro.id,
                rubroNombre: rubro.nombre,
                subitems: subitemsCopiados
            });
        });
    });
    proyecto.computo = nuevoComputo;
    proyecto.computoVersion = VERSION_COMPUTO;
    guardarProyectoActual(proyecto);
}
// ==========================================
// 4. PREPARAR EL CÓMPUTO DEL PROYECTO
// ==========================================
function prepararComputo() {
    const proyecto = obtenerProyectoActual();
    if (!proyecto) {
        cuerpoTabla.innerHTML = "";
        mensajeVacio.hidden = false;
        mensajeVacio.textContent = "No se encontró el proyecto.";
        return false;
    }
    // Si el proyecto todavía no tiene la nueva estructura,
    // la construimos utilizando la biblioteca técnica.
    if (
        proyecto.computoVersion !== VERSION_COMPUTO ||
        !Array.isArray(proyecto.computo)
    ) {
        crearComputoInicial(proyecto);
    }
    // Comprobamos que todos los subítems tengan
    // una propiedad para guardar observaciones.
    let huboCambios = false;
    proyecto.computo.forEach(item => {
        item.subitems.forEach(subitem => {
            // Verificamos las observaciones
            if (typeof subitem.observaciones !== "string") {
                subitem.observaciones = "";
                huboCambios = true;
            }
            // Creamos el APU si todavía no existe
            if (!subitem.apu) {
                subitem.apu = crearSnapshotAPU(subitem);
                huboCambios = true;
            }
        });
    });
    if (huboCambios) {
        guardarProyectoActual(proyecto);    
    }
    return true;
}
// ==========================================
// 5. FUNCIONES AUXILIARES
// ==========================================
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
function obtenerTodosLosSubitems(proyecto) {
    return proyecto.computo.flatMap(
        item => item.subitems
    );
}
function tieneCantidad(subitem) {
    return Number(subitem.cantidad) > 0;
}



// ==========================================
// 6. MOSTRAR LA TABLA
// ==========================================
function mostrarComputo() {
    const proyecto = obtenerProyectoActual();
    if (!proyecto) return;
    cuerpoTabla.innerHTML = "";
    const mostrarSoloComputados = filtroComputados.checked;
    let totalSubitems = 0;
    let totalComputados = 0;
    // Recorremos los rubros originales para
    // conservar su orden y agrupación.
    rubros.forEach(rubro => {
        const itemsDelRubro = proyecto.computo.filter(
            item => item.rubroId === rubro.id
        );
        if (itemsDelRubro.length === 0) return;
        // Contamos los subítems del rubro.
        const subitemsDelRubro = itemsDelRubro.flatMap(
            item => item.subitems
        );
        const computadosDelRubro = subitemsDelRubro.filter(
            tieneCantidad
        );
        totalSubitems += subitemsDelRubro.length;
        totalComputados += computadosDelRubro.length;
        // Si el filtro está activo y no hay cantidades,
        // ocultamos el rubro completo.
        if (
            mostrarSoloComputados &&
            computadosDelRubro.length === 0
        ) {
            return;
        }
        // ----------------------------------
        // FILA DEL RUBRO
        // ----------------------------------
        const rubroExpandido = rubrosExpandidos.has(rubro.id);
        const filaRubro = document.createElement("tr");
        filaRubro.className = "fila-rubro-computo";
        filaRubro.innerHTML = `
            <td colspan="7">
                <button
                    type="button"
                    class="boton-expandir-computo boton-rubro-computo"
                    data-rubro-id="${escaparHTML(rubro.id)}"
                    aria-expanded="${rubroExpandido}"
                >
                    <span class="icono-expansion">
                        ${rubroExpandido ? "▼" : "▶"}
                    </span>
                    <strong>
                        ${escaparHTML(rubro.id)} — ${escaparHTML(rubro.nombre)}
                    </strong>
                    <span class="contador-rubro-computo">
                        ${computadosDelRubro.length} / ${subitemsDelRubro.length}
                    </span>
                </button>
            </td>
        `;
        cuerpoTabla.appendChild(filaRubro);
        // Si el rubro está contraído, no mostramos sus ítems.
        if (!rubroExpandido) return;
        // ----------------------------------
        // RECORRER ÍTEMS
        // ----------------------------------
        itemsDelRubro.forEach(item => {
            const subitemsComputados = item.subitems.filter(
                tieneCantidad
            );
            // Con el filtro activo, ocultamos los ítems
            // que no tengan ningún subítem computado.
            if (
                mostrarSoloComputados &&
                subitemsComputados.length === 0
            ) {
                return;
            }
            const itemExpandido = itemsExpandidos.has(item.id);
            const filaItem = document.createElement("tr");
            filaItem.className = "fila-item-computo";
            filaItem.innerHTML = `
                <td>${escaparHTML(item.codigo)}</td>
                <td colspan="6">
                    <button
                        type="button"
                        class="boton-expandir-computo boton-item-computo"
                        data-item-id="${escaparHTML(item.id)}"
                        aria-expanded="${itemExpandido}"
                    >
                        <span class="icono-expansion">
                            ${itemExpandido ? "▼" : "▶"}
                        </span>
                        <strong>
                            ${escaparHTML(item.nombre)}
                        </strong>
                        <span class="contador-item-computo">
                            ${subitemsComputados.length} computados
                        </span>
                    </button>
                </td>
            `;
            cuerpoTabla.appendChild(filaItem);
            // Si el ítem está contraído, no mostramos sus subítems.
            if (!itemExpandido) return;
            // ----------------------------------
            // RECORRER SUBÍTEMS
            // ----------------------------------
            item.subitems.forEach(subitem => {
                if (
                    mostrarSoloComputados &&
                    !tieneCantidad(subitem)
                ) {
                    return;
                }
                const precioUnitario = subitem.apu?.precioUnitario ?? 0;
                const precioParcial = tieneCantidad(subitem)
                    ? Number(subitem.cantidad) * precioUnitario
                    : 0;
                const filaSubitem = document.createElement("tr");
                filaSubitem.className = "fila-subitem-computo";
                // Construimos el enlace a la ficha técnica.
                const enlaceFicha = `subitem.html?id=${encodeURIComponent(subitem.id)}`;
                filaSubitem.innerHTML = `
                    <td class="codigo-subitem">
                        <a
                            href="${escaparHTML(enlaceFicha)}"
                            class="enlace-subitem-computo"
                        >
                            ${escaparHTML(subitem.codigo)}
                        </a>
                    </td>
                    <td class="descripcion-subitem">
                        <a
                            href="${escaparHTML(enlaceFicha)}"
                            class="enlace-subitem-computo"
                        >
                            ${escaparHTML(subitem.descripcion)}
                        </a>
                    </td>
                    <td class="unidad-subitem">
                        ${escaparHTML(subitem.unidad)}
                    </td>
                    <td class="celda-cantidad-computo">
                        <input
                            type="number"
                            class="input-cantidad-computo"
                            min="0"
                            step="any"
                            placeholder="—"
                            value="${subitem.cantidad ?? ""}"
                            data-item-id="${escaparHTML(item.id)}"
                            data-subitem-id="${escaparHTML(subitem.id)}"
                            aria-label="Cantidad de ${escaparHTML(subitem.descripcion)}"
                        >
                    </td>
                    <td class="celda-precio-unitario">
                        ${formatearMoneda(precioUnitario)}
                    </td>
                    <td class="celda-precio-parcial">
                        ${formatearMoneda(precioParcial)}
                    </td>
                    <td class="celda-observaciones-computo">
                        <input
                            type="text"
                            class="input-observaciones-computo"
                            placeholder="Agregar observación..."
                            value="${escaparHTML(subitem.observaciones ?? "")}"
                            data-item-id="${escaparHTML(item.id)}"
                            data-subitem-id="${escaparHTML(subitem.id)}"
                            aria-label="Observaciones de ${escaparHTML(subitem.descripcion)}"
                        >
                    </td>
                `;
                cuerpoTabla.appendChild(filaSubitem);
            });
        });
    });
    // ----------------------------------
    // ACTUALIZAR INDICADORES
    // ----------------------------------
    indicadorComputados.textContent = totalComputados;
    indicadorTotal.textContent = totalSubitems;
    mensajeVacio.hidden = cuerpoTabla.children.length > 0;
    if (cuerpoTabla.children.length === 0) {
        mensajeVacio.textContent = mostrarSoloComputados
            ? "Todavía no hay subítems computados."
            : "No hay subítems disponibles en la biblioteca.";
    }
}


// ==========================================
// 7. EXPANDIR Y CONTRAER RUBROS
// ==========================================
function alternarRubro(rubroId) {
    if (rubrosExpandidos.has(rubroId)) {
        rubrosExpandidos.delete(rubroId);
        // Al contraer un rubro, también contraemos
        // visualmente todos sus ítems.
        const rubro = rubros.find(
            elemento => elemento.id === rubroId
        );
        rubro.items.forEach(item => {
            itemsExpandidos.delete(item.id);
        });
    } else {
        rubrosExpandidos.add(rubroId);
    }
    mostrarComputo();
}
// ==========================================
// 8. EXPANDIR Y CONTRAER ÍTEMS
// ==========================================
function alternarItem(itemId) {
    if (itemsExpandidos.has(itemId)) {
        itemsExpandidos.delete(itemId);
    } else {
        itemsExpandidos.add(itemId);
    }
    mostrarComputo();
}
// ==========================================
// 9. EXPANDIR TODO
// ==========================================
function expandirTodo() {
    rubros.forEach(rubro => {
        rubrosExpandidos.add(rubro.id);
        rubro.items.forEach(item => {
            itemsExpandidos.add(item.id);
        });
    });
    mostrarComputo();
}
// ==========================================
// 10. CONTRAER TODO
// ==========================================
function contraerTodo() {
    rubrosExpandidos.clear();
    itemsExpandidos.clear();
    mostrarComputo();
}
// ==========================================
// 11. GUARDAR CANTIDADES
// ==========================================
function modificarCantidad(evento) {
    if (!evento.target.classList.contains("input-cantidad-computo")) {
        return;
    }
    const input = evento.target;
    const itemId = input.dataset.itemId;
    const subitemId = input.dataset.subitemId;
    const valor = input.value.trim();
    // Permitimos dejar la celda vacía.
    // Una cantidad vacía equivale a no computado.
    const nuevaCantidad = valor === ""
        ? null
        : Number(valor);
    if (
        nuevaCantidad !== null &&
        (
            !Number.isFinite(nuevaCantidad) ||
            nuevaCantidad < 0
        )
    ) {
        alert("Ingresá una cantidad válida.");
        mostrarComputo();
        return;
    }
    const proyecto = obtenerProyectoActual();
    const item = proyecto.computo.find(
        elemento => elemento.id === itemId
    );
    if (!item) return;
    const subitem = item.subitems.find(
        elemento => elemento.id === subitemId
    );
    if (!subitem) return;
    subitem.cantidad = nuevaCantidad;
    guardarProyectoActual(proyecto);
    // Actualizamos la tabla y los indicadores.
    // Los estados de expansión se conservan.
    mostrarComputo();
}


function modificarObservacion(evento) {
    // Comprobamos que el cambio provenga
    // de un campo de observaciones.
    if (!evento.target.classList.contains("input-observaciones-computo")) {
        return;
    }
    const input = evento.target;
    // Recuperamos los identificadores.
    const itemId = input.dataset.itemId;
    const subitemId = input.dataset.subitemId;
    // Recuperamos el texto ingresado.
    const nuevaObservacion = input.value;
    // Buscamos el proyecto actual.
    const proyecto = obtenerProyectoActual();
    if (!proyecto) return;
    // Buscamos el ítem correspondiente.
    const item = proyecto.computo.find(
        elemento => elemento.id === itemId
    );
    if (!item) return;
    // Buscamos el subítem correspondiente.
    const subitem = item.subitems.find(
        elemento => elemento.id === subitemId
    );
    if (!subitem) return;
    // Actualizamos la observación.
    subitem.observaciones = nuevaObservacion;
    // Guardamos el proyecto.
    guardarProyectoActual(proyecto);
}



// ==========================================
// 12. EVENTOS
// ==========================================
// Expandir o contraer rubros e ítems.
cuerpoTabla.addEventListener("click", evento => {
    const botonRubro = evento.target.closest(".boton-rubro-computo");
    const botonItem = evento.target.closest(".boton-item-computo");
    if (botonRubro) {
        alternarRubro(botonRubro.dataset.rubroId);
        return;
    }
    if (botonItem) {
        alternarItem(botonItem.dataset.itemId);
    }
});
// Guardar cantidades.
cuerpoTabla.addEventListener("change", modificarCantidad);
// Guardar observaciones.
cuerpoTabla.addEventListener("change", modificarObservacion);
// Filtro de subítems computados.
filtroComputados.addEventListener("change", mostrarComputo);
// Controles generales.
botonExpandir.addEventListener("click", expandirTodo);
botonContraer.addEventListener("click", contraerTodo);
// ==========================================
// 13. INICIAR MÓDULO
// ==========================================
if (prepararComputo()) {
    mostrarComputo();
}
