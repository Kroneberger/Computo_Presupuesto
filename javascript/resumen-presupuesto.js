// ============================================
// RESUMEN DE PRESUPUESTO
// ============================================
// BIBLIOTECAS
import { rubros as rubrosBiblioteca } from "./database/items.js";
import { subitemsIniciales } from "./database/subitems.js";
import { materiales } from "./database/materiales.js";
import { manoObra } from "./database/manodeobra.js";
import { equipos } from "./database/equipos.js";

import { calcularAPU } from "./apu.js";
// 1. CONFIGURACIÓN
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// 2. OBTENER EL PROYECTO DESDE LOCALSTORAGE
function obtenerProyecto() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    const proyectos = datos ? JSON.parse(datos) : [];
    return proyectos.find(proyecto => proyecto.id === idProyecto);
}
// 3. OBTENER EL APU ACTUALIZADO
function obtenerAPUActual(subitemId) {
    const subitemBiblioteca = subitemsIniciales.find(
        subitem => subitem.id === subitemId
    );
    if (!subitemBiblioteca) return null;
    return calcularAPU(
        subitemBiblioteca,
        materiales,
        manoObra,
        equipos
    );
}
// 3. ELEMENTOS HTML
const elementoPresupuestoTotal =
    document.getElementById("presupuesto-total-2");
const elementoSuperficie =
    document.getElementById("resumen-superficie");
const elementoCostoM2 =
    document.getElementById("resumen-costo-m2");
const elementoSubitemsComputados =
    document.getElementById("resumen-subitems-computados");
const cuerpoTabla =
    document.getElementById("cuerpo-resumen-presupuesto");
const totalTabla =
    document.getElementById("total-tabla-presupuesto");
const mensajeResumen =
    document.getElementById("mensaje-resumen-presupuesto");
// 4. FORMATEAR MONEDA
function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// 5. CALCULAR EL RESUMEN POR RUBRO

// 5. CALCULAR EL RESUMEN POR RUBRO

function calcularResumen(proyecto) {
    let costoTotal = 0;
    let totalSubitemsComputados = 0;
    const items = Array.isArray(proyecto.computo)
        ? proyecto.computo
        : [];
    // Mapa para agrupar los costos por rubro.
    const resumenPorRubro = new Map();
    items.forEach(item => {
        // Buscar el rubro original en la biblioteca.
        const rubroBiblioteca = rubrosBiblioteca.find(
            rubro => rubro.id === item.rubroId
        );
        const rubroNombre = rubroBiblioteca?.nombre ?? "Sin rubro";
        // Incorporar el rubro si todavía no existe.
        if (!resumenPorRubro.has(item.rubroId)) {
            resumenPorRubro.set(item.rubroId, {
                id: item.rubroId,
                nombre: rubroNombre,
                costo: 0,
                cantidadSubitems: 0
            });
        }
        const rubro = resumenPorRubro.get(item.rubroId);
        const subitems = Array.isArray(item.subitems)
            ? item.subitems
            : [];
        subitems.forEach(subitem => {
            const cantidad = Number(subitem.cantidad) || 0;
            if (cantidad <= 0) return;
            // Obtener el APU actualizado desde las bibliotecas.
            const apuActual = obtenerAPUActual(subitem.id);
            const precioUnitario = apuActual?.precioUnitario ?? 0;
            const precioParcial = cantidad * precioUnitario;
            rubro.costo += precioParcial;
            rubro.cantidadSubitems++;
            totalSubitemsComputados++;
        });
    });
    // Convertir el mapa en un array.
    const resumenRubros = Array.from(
        resumenPorRubro.values()
    );
    // Calcular el costo total.
    resumenRubros.forEach(rubro => {
        costoTotal += rubro.costo;
    });
    // Calcular la incidencia de cada rubro.
    resumenRubros.forEach(rubro => {
        rubro.incidencia = costoTotal > 0
            ? (rubro.costo / costoTotal) * 100
            : 0;
    });
    return {
        costoTotal,
        totalSubitemsComputados,
        resumenRubros
    };
}
// 6. MOSTRAR LOS INDICADORES
function mostrarIndicadores(proyecto, resumen) {
    const superficie = Number(proyecto.superficie) || 0;
    elementoPresupuestoTotal.textContent = "";
    elementoPresupuestoTotal.textContent =
        formatearMoneda(resumen.costoTotal);
    elementoSuperficie.textContent =
        `${superficie.toLocaleString("es-AR")} m²`;
    elementoCostoM2.textContent =
        formatearMoneda(
            superficie > 0
                ? resumen.costoTotal / superficie
                : 0
        );
    elementoSubitemsComputados.textContent =
        resumen.totalSubitemsComputados;
}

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

// 7. MOSTRAR LA TABLA
// 7. MOSTRAR LA TABLA POR RUBRO

function mostrarTabla(resumen) {
    cuerpoTabla.innerHTML = "";
    resumen.resumenRubros.forEach(rubro => {
        // Omitimos rubros sin subítems computados
        if (rubro.cantidadSubitems === 0) return;
        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td>${escaparHTML(rubro.id.slice(-2))}</td>
            <td>${escaparHTML(rubro.nombre)}</td>
            <td>${rubro.cantidadSubitems}</td>
            <td>${formatearMoneda(rubro.costo)}</td>
            <td>${rubro.incidencia.toFixed(2)} %</td>
        `;
        cuerpoTabla.appendChild(fila);
    });
    totalTabla.textContent =
        formatearMoneda(resumen.costoTotal);
    mensajeResumen.hidden =
        cuerpoTabla.children.length > 0;
}

/*ACTUALIZAR*/
export function actualizarResumenPresupuesto() {
    const proyecto = obtenerProyecto();
    if (!proyecto) return;
    const resumen = calcularResumen(proyecto);
    mostrarIndicadores(proyecto, resumen);
    mostrarTabla(resumen);
}


// 8. INICIAR EL RESUMEN
actualizarResumenPresupuesto();
