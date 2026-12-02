import {
    actualizarResumenPresupuesto
} from "./resumen-presupuesto.js";
import { subitemsIniciales } from "./database/subitems.js";
import { materiales } from "./database/materiales.js";
 // ==========================================
 // LISTADO DE MATERIALES
 // ==========================================
// 1. CONFIGURACIÓN
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// Elementos HTML
const cuerpoTabla = document.getElementById("cuerpo-listado-materiales");
const mensajeVacio = document.getElementById("mensaje-materiales-vacio");
const indicadorMateriales = document.getElementById("total-materiales");
const indicadorSubitems = document.getElementById("total-subitems-materiales");
const indicadorCosto = document.getElementById("costo-total-materiales");
const totalFinal = document.getElementById("total-final-materiales");
const buscador = document.getElementById("buscar-material-listado");
const filtroAgrupacion = document.getElementById("filtro-agrupacion-material");
const botonExpandir = document.getElementById("btn-expandir-materiales");
const botonContraer = document.getElementById("btn-contraer-materiales");
// Estado de expansión
const materialesExpandidos = new Set();
// ==========================================
// 2. OBTENER PROYECTO
// ==========================================
function obtenerProyecto() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    const proyectos = datos ? JSON.parse(datos) : [];
    return proyectos.find(
        proyecto => proyecto.id === idProyecto
    );
}
// ==========================================
// 3. FUNCIONES AUXILIARES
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
function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
function formatearCantidad(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3
    });
}
// ==========================================
// 4. CALCULAR LISTADO DE MATERIALES
// ==========================================

function calcularListadoMateriales(proyecto) {
    const agrupados = new Map();
    let totalSubitemsConMateriales = 0;
    // Recorremos todos los ítems del proyecto.
    (proyecto.computo || []).forEach(item => {
        // Recorremos los subítems computados.
        (item.subitems || []).forEach(subitem => {
            const cantidadComputada = Number(subitem.cantidad);
            // Ignoramos subítems sin cantidad.
            if (
                !Number.isFinite(cantidadComputada) ||
                cantidadComputada <= 0
            ) {
                return;
            }
            // Buscar el subítem original en la biblioteca.
            const subitemBiblioteca = subitemsIniciales.find(
                elemento => elemento.id === subitem.id
            );
            if (!subitemBiblioteca) return;
            // Obtener los materiales originales del subítem.
            const materialesDelSubitem = Array.isArray(
                subitemBiblioteca.materiales
            )
                ? subitemBiblioteca.materiales
                : [];
            let tieneMaterialesValidos = false;
            // Recorrer los materiales del subítem.
            materialesDelSubitem.forEach(materialSubitem => {
                const consumoUnitario = Number(
                    materialSubitem.cantidad
                );
                if (
                    !Number.isFinite(consumoUnitario) ||
                    consumoUnitario <= 0
                ) {
                    return;
                }
                // Buscar el material original en la biblioteca.
                const materialBiblioteca = materiales.find(
                    elemento => elemento.id === materialSubitem.insumoId
                );
                if (!materialBiblioteca) return;
                tieneMaterialesValidos = true;
                // Calcular el consumo total.
                const consumoTotal =
                    cantidadComputada * consumoUnitario;
                // Incorporar el material si todavía no existe.
                if (!agrupados.has(materialBiblioteca.id)) {
                    agrupados.set(materialBiblioteca.id, {
                        id: materialBiblioteca.id,
                        codigo: materialBiblioteca.codigo ??
                            materialBiblioteca.id,
                        nombre: materialBiblioteca.nombre,
                        unidad: materialBiblioteca.unidad,
                        unidadComercial:
                            materialBiblioteca.unidadComercial,
                        equivalenciaComercial: Number(
                            materialBiblioteca.equivalenciaComercial
                        ),
                        precio: Number(materialBiblioteca.precio) || 0,
                        agrupacion: materialBiblioteca.agrupacion,
                        cantidadTecnica: 0,
                        cantidadComercial: 0,
                        cantidadCompra: 0,
                        costoNecesario: 0,
                        costoCompra: 0,
                        origenes: []
                    });
                }
                const registro = agrupados.get(
                    materialBiblioteca.id
                );
                // Sumar el consumo técnico.
                registro.cantidadTecnica += consumoTotal;
                // Registrar el origen del consumo.
                registro.origenes.push({
                    subitemId: subitem.id,
                    codigo: subitemBiblioteca.codigo,
                    descripcion: subitemBiblioteca.descripcion,
                    cantidadComputada,
                    consumoUnitario,
                    consumoTotal
                });
            });
            // Contar el subítem una sola vez.
            if (tieneMaterialesValidos) {
                totalSubitemsConMateriales++;
            }
        });
    });
    // ======================================
    // CONVERSIÓN A UNIDADES COMERCIALES
    // ======================================
    agrupados.forEach(registro => {
        const equivalencia = registro.equivalenciaComercial;
        if (
            !Number.isFinite(equivalencia) ||
            equivalencia <= 0
        ) {
            registro.cantidadComercial = 0;
            registro.cantidadCompra = 0;
            return;
        }
        // Convertir el consumo técnico a unidades comerciales.
        registro.cantidadComercial =
            registro.cantidadTecnica / equivalencia;
        // Determinar si corresponde comprar unidades enteras.
        const esPresentacionComercial =
            registro.unidadComercial !== registro.unidad;
        registro.cantidadCompra = esPresentacionComercial
            ? Math.ceil(registro.cantidadComercial - 1e-10)
            : registro.cantidadComercial;
        // Calcular los costos.
        registro.costoNecesario =
            registro.cantidadComercial * registro.precio;
        registro.costoCompra =
            registro.cantidadCompra * registro.precio;
    });
    return {
        materiales: Array.from(agrupados.values()),
        totalSubitemsConMateriales
    };
}

// ==========================================
// 6. GENERAR FILTROS DE AGRUPACIÓN
// ==========================================
function actualizarFiltroAgrupacion(materiales) {
    const agrupaciones = [
        ...new Set(
            materiales
                .map(material => material.agrupacion)
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, "es"));
    const seleccionActual = filtroAgrupacion.value;
    filtroAgrupacion.innerHTML = `
        <option value="">Todas las categorías</option>
        ${agrupaciones.map(agrupacion => `
            <option value="${escaparHTML(agrupacion)}">
                ${escaparHTML(agrupacion)}
            </option>
        `).join("")}
    `;
    // Conservamos la selección si todavía existe
    if (agrupaciones.includes(seleccionActual)) {
        filtroAgrupacion.value = seleccionActual;
    }
}
// ==========================================
// 7. FILTRAR MATERIALES
// ==========================================
function obtenerMaterialesFiltrados(materiales) {
    const textoBusqueda = buscador.value
        .trim()
        .toLowerCase();
    const agrupacionSeleccionada = filtroAgrupacion.value;
    return materiales.filter(material => {
        const coincideBusqueda =
            material.nombre.toLowerCase().includes(textoBusqueda) ||
            material.codigo.toLowerCase().includes(textoBusqueda);
        const coincideAgrupacion =
            !agrupacionSeleccionada ||
            material.agrupacion === agrupacionSeleccionada;
        return coincideBusqueda && coincideAgrupacion;
    });
}
// ==========================================
// 8. MOSTRAR INDICADORES
// ==========================================
function mostrarIndicadores(resultado) {
    const materiales = resultado.materiales;
    const costoTotal = materiales.reduce(
        (total, material) => total + material.costoCompra,
        0
    );
    indicadorMateriales.textContent = materiales.length;
    indicadorSubitems.textContent =
        resultado.totalSubitemsConMateriales;
    indicadorCosto.textContent = formatearMoneda(costoTotal);
    totalFinal.textContent = formatearMoneda(costoTotal);
}
// ==========================================
// 9. MOSTRAR DETALLE DE MATERIAL
// ==========================================
function crearFilaDetalle(material) {
    const fila = document.createElement("tr");
    fila.className = "fila-detalle-material";
    fila.innerHTML = `
        <td colspan="7">
            <div class="detalle-material">
                <strong>Origen del consumo</strong>
                <table class="tabla-detalle-material">
                    <thead>
                        <tr>
                            <th>Código</th>
                            <th>Subítem</th>
                            <th>Cantidad computada</th>
                            <th>Consumo unitario</th>
                            <th>Consumo total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${material.origenes.map(origen => `
                            <tr>
                                <td>${escaparHTML(origen.codigo)}</td>
                                <td>${escaparHTML(origen.descripcion)}</td>
                                <td>
                                    ${formatearCantidad(origen.cantidadComputada)}
                                </td>
                                <td>
                                    ${formatearCantidad(origen.consumoUnitario)}
                                    ${escaparHTML(material.unidad)}
                                </td>
                                <td>
                                    ${formatearCantidad(origen.consumoTotal)}
                                    ${escaparHTML(material.unidad)}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </td>
    `;
    return fila;
}
// ==========================================
// 10. MOSTRAR TABLA DE MATERIALES
// ==========================================
function mostrarTabla(materiales) {
    cuerpoTabla.innerHTML = "";
    materiales.forEach(material => {
        const expandido = materialesExpandidos.has(material.id);
        const fila = document.createElement("tr");
        fila.className = "fila-material-listado";
        fila.innerHTML = `
            <td class="codigo-material">
                ${escaparHTML(material.codigo)}
            </td>
            <td class="nombre-material">
                <button
                    type="button"
                    class="boton-expandir-material"
                    data-material-id="${escaparHTML(material.id)}"
                    aria-expanded="${expandido}"
                >
                    <span class="icono-expansion">
                        ${expandido ? "▼" : "▶"}
                    </span>
                    <strong>
                        ${escaparHTML(material.nombre)}
                    </strong>
                </button>
            </td>
            <td>
                ${escaparHTML(material.unidadComercial)}
            </td>
            <td>
                ${formatearCantidad(material.cantidadTecnica)}
                ${escaparHTML(material.unidad)}
            </td>
            <td class="cantidad-compra-material">
                <strong>
                    ${formatearCantidad(material.cantidadCompra)}
                </strong>
                ${escaparHTML(material.unidadComercial)}
            </td>
            <td>
                ${formatearMoneda(material.precio)}
            </td>
            <td class="costo-material">
                ${formatearMoneda(material.costoCompra)}
            </td>
        `;
        cuerpoTabla.appendChild(fila);
        // Si está expandido, mostramos sus subítems de origen
        if (expandido) {
            cuerpoTabla.appendChild(
                crearFilaDetalle(material)
            );
        }
    });
    // Mensaje cuando no hay resultados
    mensajeVacio.hidden = materiales.length > 0;
    if (materiales.length === 0) {
        mensajeVacio.textContent =
            "No se encontraron materiales para mostrar.";
    }
}
// ==========================================
// 11. ACTUALIZAR LISTADO COMPLETO
// ==========================================
function actualizarListadoMateriales() {
    const proyecto = obtenerProyecto();
    if (!proyecto) {
        cuerpoTabla.innerHTML = "";
        mensajeVacio.hidden = false;
        mensajeVacio.textContent = "No se encontró el proyecto.";
        indicadorMateriales.textContent = "0";
        indicadorSubitems.textContent = "0";
        indicadorCosto.textContent = formatearMoneda(0);
        totalFinal.textContent = formatearMoneda(0);
        return;
    }
    const resultado = calcularListadoMateriales(proyecto);
    // Actualizamos indicadores
    mostrarIndicadores(resultado);
    // Actualizamos las opciones del filtro
    actualizarFiltroAgrupacion(resultado.materiales);
    // Aplicamos búsqueda y filtros
    const materialesFiltrados = obtenerMaterialesFiltrados(
        resultado.materiales
    );
    // Mostramos la tabla
    mostrarTabla(materialesFiltrados);
}
// ==========================================
// 12. EXPANDIR Y CONTRAER
// ==========================================
function alternarMaterial(materialId) {
    if (materialesExpandidos.has(materialId)) {
        materialesExpandidos.delete(materialId);
    } else {
        materialesExpandidos.add(materialId);
    }
    actualizarListadoMateriales();
}
function expandirTodo() {
    const proyecto = obtenerProyecto();
    if (!proyecto) return;
    const resultado = calcularListadoMateriales(proyecto);
    const materialesFiltrados = obtenerMaterialesFiltrados(
        resultado.materiales
    );
    materialesFiltrados.forEach(material => {
        materialesExpandidos.add(material.id);
    });
    actualizarListadoMateriales();
}
function contraerTodo() {
    materialesExpandidos.clear();
    actualizarListadoMateriales();
}
// ==========================================
// 13. EVENTOS
// ==========================================
// Expandir o contraer materiales
cuerpoTabla.addEventListener("click", evento => {
    const boton = evento.target.closest(
        ".boton-expandir-material"
    );
    if (!boton) return;
    alternarMaterial(boton.dataset.materialId);
});
// Búsqueda
buscador.addEventListener(
    "input",
    actualizarListadoMateriales
);
// Filtro por agrupación
filtroAgrupacion.addEventListener(
    "change",
    actualizarListadoMateriales
);
// Expandir y contraer todo
botonExpandir.addEventListener("click", expandirTodo);
botonContraer.addEventListener("click", contraerTodo);
// Escuchar cambios del cómputo en la misma página
window.addEventListener("computo:actualizado", () => {
    actualizarListadoMateriales();
});
// Escuchar cambios de localStorage desde otras páginas
window.addEventListener("storage", evento => {
    if (evento.key === "computo_presupuesto_proyectos") {
        actualizarListadoMateriales();
    }

});

// ==========================================
// 14. INICIAR MÓDULO
// ==========================================

actualizarListadoMateriales();