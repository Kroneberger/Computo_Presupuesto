import { rubros } from "./database/items.js";
import { subitemsIniciales } from "./database/subitems.js";
import { materiales } from "./database/materiales.js";
import { manoObra } from "./database/manodeobra.js";
import { equipos } from "./database/equipos.js";
import { calcularAPU } from "./apu.js";
import {
    actualizarResumenPresupuesto
} from "./resumen-presupuesto.js";

 // ==========================================
 // 1. CONFIGURACIÓN
 // ==========================================
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const VERSION_COMPUTO = 3;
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
        //Llama a computo_presupuesto_proyectos para obtener los proyectos.
        localStorage.getItem(CLAVE_PROYECTOS)
    ) || [];
}
function guardarProyectos(proyectos) {
    //Guarda los proyectos en computo_preupuesto_proyectos
    localStorage.setItem(
        CLAVE_PROYECTOS,
        JSON.stringify(proyectos)
    );
}
function obtenerProyectoActual() {
    //Dentro de proyectos (obtenidos previamente), busca el que tenga el mismo id.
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
    // Actualizar indicadores de cómputo
    actualizarIndicadoresComputo(
        proyectoActualizado.computo
    );
    // Actualizar resumen de presupuesto
    actualizarResumenPresupuesto();
}

function formatearMoneda(valor) {
    //formatea la moneda a dos digitos.
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function obtenerAPUActual(subitemId) {
    // Buscar el subítem original
    const subitemBiblioteca = subitemsIniciales.find(
        subitem => subitem.id === subitemId
    );
    if (!subitemBiblioteca) return null;
    // Calcular el APU con las bibliotecas actuales
    return calcularAPU(
        subitemBiblioteca,
        materiales,
        manoObra,
        equipos
    );
    //Antes aca se creaba una copia. Eso era uno de los problemas
}


function crearSnapshotMateriales(subitemProyecto) {
    // Buscamos la ficha técnica original
    const subitemBiblioteca = subitemsIniciales.find(
        subitem => subitem.id === subitemProyecto.id
    );
    if (!subitemBiblioteca) return [];
    // Recuperamos los materiales asociados al subítem
    return (subitemBiblioteca.materiales || [])
        .map(recurso => {
            const material = materiales.find(
                elemento => elemento.id === recurso.insumoId
            );
            if (!material) return null;
            return {
                id: material.id,
                codigo: material.id,
                nombre: material.nombre,
                unidad: material.unidad,
                unidadComercial: material.unidadComercial,
                equivalenciaComercial: Number(
                    material.equivalenciaComercial
                ),
                precio: Number(material.precio),
                agrupacion: material.agrupacion,
                consumoUnitario: Number(recurso.cantidad)
            };
        })
        .filter(Boolean);
}

// ==========================================
// 3. CREAR LA ESTRUCTURA DEL CÓMPUTO
// ==========================================
function crearComputoInicial(proyecto) {
    // Recuperar cantidades y observaciones anteriores
    const datosAnteriores = new Map();
    if (Array.isArray(proyecto.computo)) {
        proyecto.computo.forEach(item => {
            if (!Array.isArray(item.subitems)) return;
            item.subitems.forEach(subitem => {
                datosAnteriores.set(subitem.id, {
                    cantidad: subitem.cantidad ?? null,
                    observaciones: subitem.observaciones ?? ""
                });
            });
        });
    }
    // Crear la nueva estructura del cómputo
    const nuevoComputo = rubros.flatMap(rubro => {
        return rubro.items.map(item => {
            const subitemsDelItem = subitemsIniciales.filter(
                subitem => subitem.itemId === item.id
            );
            return {
                id: item.id,
                rubroId: rubro.id,
                subitems: subitemsDelItem.map(subitem => {
                    const datos = datosAnteriores.get(subitem.id);
                    return {
                        id: subitem.id,
                        cantidad: datos?.cantidad ?? null,
                        observaciones: datos?.observaciones ?? ""
                    };
                })
            };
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
    if (
        proyecto.computoVersion !== VERSION_COMPUTO ||
        !Array.isArray(proyecto.computo)
    ) {
        crearComputoInicial(proyecto);
    }
    let huboCambios = false;
    proyecto.computo.forEach(item => {
    if (!Array.isArray(item.subitems)) return;
    item.subitems.forEach(subitem => {
            if (typeof subitem.observaciones !== "string") {
                subitem.observaciones = "";
                huboCambios = true;
            }
            // Eliminar datos antiguos que ya no utilizamos.
            if ("apu" in subitem) {
                delete subitem.apu;
                huboCambios = true;
            }
            if ("materialesSnapshot" in subitem) {
                delete subitem.materialesSnapshot;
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
// ACTUALIZAR INDICADORES DE CÓMPUTO
// ==========================================

function actualizarIndicadoresComputo(computo) {
    computo = computo || [];
    // Contar ítems computados
    const itemsComputados = computo.filter(item =>
        (item.subitems || []).some(subitem =>
            Number(subitem.cantidad) > 0
        )
    ).length;
    // Contar subítems computados
    const subitemsComputados = computo.reduce((total, item) => {
        const cantidadComputados = (item.subitems || []).filter(
            subitem => Number(subitem.cantidad) > 0
        ).length;
        return total + cantidadComputados;
    }, 0);
    // Calcular presupuesto total
    const costoTotal = computo.reduce((total, item) => {
        const subtotalItem = (item.subitems || []).reduce(
            (subtotal, subitem) => {
                const cantidad = Number(subitem.cantidad) || 0;
                const apuActual = obtenerAPUActual(subitem.id);
                const precioUnitario = apuActual?.precioUnitario ?? 0;
                return subtotal + (
                    cantidad > 0
                        ? cantidad * precioUnitario
                        : 0
                );
            },
            0
        );
        return total + subtotalItem;
    }, 0);
    // Actualizar HTML
    document.getElementById("total-items-computados").textContent =
        itemsComputados;
    document.getElementById("total-subitems-computados").textContent =
        subitemsComputados;
    document.getElementById("presupuesto-total").textContent =
        formatearMoneda(costoTotal);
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
                        ${escaparHTML(rubro.id.slice(-2))} — ${escaparHTML(rubro.nombre)}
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
            const itemBiblioteca = rubro.items.find(
            elemento => elemento.id === item.id
            );
            if (!itemBiblioteca) return;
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
                <td>${escaparHTML(itemBiblioteca.codigo)}</td>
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
                            ${escaparHTML(itemBiblioteca.nombre)}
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
                // Buscar el subítem original en la biblioteca
                const subitemBiblioteca = subitemsIniciales.find(
                    elemento => elemento.id === subitem.id
                );
                if (!subitemBiblioteca) return;
                // Aplicar filtro de subítems computados
                if (
                    mostrarSoloComputados &&
                    !tieneCantidad(subitem)
                ) {
                    return;
                }
                //Antigua variable de precioUnitario. Buscaba en 
                //const precioUnitario = subitem.apu?.precioUnitario ?? 0;
                const apuActual = obtenerAPUActual(subitemBiblioteca.id);
                const precioUnitario = apuActual?.precioUnitario ?? 0;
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
                            ${escaparHTML(subitemBiblioteca.codigo)}
                        </a>
                    </td>
                    <td class="descripcion-subitem">
                        <a
                            href="${escaparHTML(enlaceFicha)}"
                            class="enlace-subitem-computo"
                        >
                            ${escaparHTML(subitemBiblioteca.descripcion)}
                        </a>
                    </td>
                    <td class="unidad-subitem">
                        ${escaparHTML(subitemBiblioteca.unidad)}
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
                            aria-label="Cantidad de ${escaparHTML(subitemBiblioteca.descripcion)}"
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
                            aria-label="Observaciones de ${escaparHTML(subitemBiblioteca.descripcion)}"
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
    mostrarComputo();
    // Avisamos a los demás módulos que cambió el cómputo.
    window.dispatchEvent(
        new CustomEvent("computo:actualizado")
    );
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
