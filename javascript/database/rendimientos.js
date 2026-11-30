
// javascript/database/rendimientos.js

export const rendimientos = [
    {
        id: "REN-04.1",
        nombre: "Mampostería de ladrillo común",
        descripcion: "Ejecución de mampostería de elevación con ladrillo común.",
        unidadProduccion: "m²",
        manoObra: [
            {
                categoria: "Ayudante",
                cantidad: 1,
                tiempo: 0.80,
                unidadTiempo: "h"
            },
            {
                categoria: "Oficial",
                cantidad: 1,
                tiempo: 1.20,
                unidadTiempo: "h"
            }
        ],
        fuenteId: "",
        observaciones: ""
    },
    {
        id: "REN-04.2",
        nombre: "Mampostería de ladrillo hueco",
        descripcion: "Ejecución de mampostería con ladrillos cerámicos huecos.",
        unidadProduccion: "m²",
        manoObra: [
            {
                categoria: "Ayudante",
                cantidad: 1,
                tiempo: 0.65,
                unidadTiempo: "h"
            },
            {
                categoria: "Oficial",
                cantidad: 1,
                tiempo: 1.10,
                unidadTiempo: "h"
            }
        ],
        fuenteId: "",
        observaciones: ""
    }
];
