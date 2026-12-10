// Entregar y recibir pacientes entre integrantes del equipo.
// El archivo viaja por cualquier medio; el código se dicta en persona, nunca junto al archivo.

import * as almacen from "../db/almacen";
import type { Episodio } from "../dominio/episodios";
import { listarPendientes } from "../dominio/pendientes";
import { listarProblemas } from "../dominio/problemas";
import { exportarPaciente, importarPaciente, listarTraspasos } from "../dominio/traspaso";
import { abrirDialogo, aviso, campo, fechaCorta, h, mensajeDeError } from "./dom";
import { cuando } from "./pendientes";
import { ir } from "./rutas";

/** Borrador de la nota hecho solo con lo registrado. Quien entrega lo corrige. */
function borradorDeNota(e: Episodio): string {
  const base = almacen.base();
  const problemas = listarProblemas(base, e.id).filter((p) => p.estado !== "RESUELTO");
  const pendientes = listarPendientes(base, e.id);
  const lineas: string[] = [];
  if (problemas.length) lineas.push("Problemas:", ...problemas.map((p) => `- ${p.titulo}${p.plan ? `: ${p.plan.replace(/\s+/g, " ")}` : ""}`));
  if (pendientes.length) lineas.push("Pendientes:", ...pendientes.map((p) => `- ${p.titulo}${p.urgente ? " (urgente)" : ""}${p.vence ? `, para ${cuando(p.vence)}` : ""}`));
  lineas.push("Vigilar: ");
  return lineas.join("\n");
}

function descargar(contenido: string, nombre: string): File {
  const archivo = new File([contenido], nombre, { type: "application/octet-stream" });
  const url = URL.createObjectURL(archivo);
  const a = h("a", { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return archivo;
}

export function entregar(e: Episodio): void {
  abrirDialogo(`Entregar a ${e.alias}`, (cerrar) => {
    const persona = h("input", { name: "persona", maxlength: 80, autocomplete: "off", placeholder: "Por ejemplo, interna de turno" });
    const nota = h("textarea", { name: "resumen", rows: 8, maxlength: 4000, required: true }, borradorDeNota(e));
    const sacar = h("input", { type: "checkbox", name: "sacar", checked: true });
    const boton = h("button", { type: "submit", class: "boton boton--primario" }, "Preparar traspaso");
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          boton.disabled = true;
          try {
            const r = await almacen.trasCambiar((b) => exportarPaciente(b, e.id, { persona: persona.value, resumen: nota.value }, { sacarDeLaSala: sacar.checked }));
            cerrar();
            const archivo = descargar(r.archivo, r.nombre);
            mostrarCodigo(r.codigo, archivo);
            if (sacar.checked) ir("/");
          } catch (error) {
            aviso(mensajeDeError(error), "error");
            boton.disabled = false;
          }
        },
      },
      h("p", { class: "formulario__nota" }, "Ronda prepara un archivo cifrado con todo el paciente: problemas, plan, pendientes e indicaciones. Quien lo recibe lo abre en su Ronda con un código que tú le dictas."),
      campo("Para quién (opcional)", persona),
      campo("Nota de traspaso", nota, "El borrador sale solo de lo registrado. Corrígelo y agrega qué vigilar."),
      h("label", { class: "casilla" }, sacar, " Sacar de Mi sala al entregar (queda en Egresados como Entregado)"),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), boton),
    );
  });
}

function mostrarCodigo(codigo: string, archivo: File): void {
  abrirDialogo("Código del traspaso", (cerrar) => {
    const compartible = typeof navigator.canShare === "function" && navigator.canShare({ files: [archivo] });
    return h(
      "div",
      { class: "formulario" },
      h("p", {}, "Se descargó el archivo. Envíalo por el medio que uses y dicta este código en persona:"),
      h("p", { class: "codigo-traspaso", "aria-label": `Código ${codigo.split("").join(" ")}` }, codigo),
      h("p", { class: "formulario__nota" }, "No envíes el código junto al archivo: quien tenga ambos puede abrirlo. El código no se puede recuperar después de cerrar esta ventana."),
      h(
        "div",
        { class: "formulario__acciones" },
        compartible
          ? h(
              "button",
              {
                type: "button",
                class: "boton",
                onclick: () => {
                  navigator.share({ files: [archivo] }).catch(() => undefined);
                },
              },
              "Compartir archivo",
            )
          : null,
        h("button", { type: "button", class: "boton boton--primario", onclick: cerrar }, "Listo"),
      ),
    );
  });
}

export function recibir(): void {
  abrirDialogo("Recibir un paciente", (cerrar) => {
    const archivo = h("input", { type: "file", name: "archivo", accept: ".ronda-traspaso,application/octet-stream,application/json", required: true });
    const codigo = h("input", { name: "codigo", required: true, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "XXXX-XXXX-XXXX", class: "codigo-entrada" });
    const boton = h("button", { type: "submit", class: "boton boton--primario" }, "Recibir");
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const elegido = archivo.files?.[0];
          if (!elegido) return;
          if (elegido.size > 25 * 1024 * 1024) {
            aviso("El archivo es demasiado grande para ser un traspaso de Ronda.", "error");
            return;
          }
          boton.disabled = true;
          try {
            const texto = await elegido.text();
            const nuevo = await almacen.trasCambiar((b) => importarPaciente(b, texto, codigo.value));
            cerrar();
            ir(`/p/${nuevo.id}`);
            aviso(`${nuevo.alias} recibido. Revisa la nota de traspaso.`);
          } catch (error) {
            aviso(mensajeDeError(error), "error");
            boton.disabled = false;
          }
        },
      },
      h("p", { class: "formulario__nota" }, "Elige el archivo que te enviaron y escribe el código que te dictaron. Siempre se crea un paciente nuevo: nada de tu sala se sobrescribe."),
      campo("Archivo de traspaso", archivo),
      campo("Código", codigo),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), boton),
    );
  });
}

/** Nota recibida arriba en la ficha; el historial completo, plegado. */
export function seccionTraspasos(e: Episodio): HTMLElement | null {
  const traspasos = listarTraspasos(almacen.base(), e.id);
  if (!traspasos.length) return null;
  const [ultimo] = traspasos;
  const rotulo = (t: (typeof traspasos)[number]) => `${t.direccion === "RECIBIDO" ? "Recibido" : "Entregado"} el ${fechaCorta(t.ocurrido)}${t.persona ? ` · ${t.direccion === "RECIBIDO" ? "de" : "a"} ${t.persona}` : ""}`;
  return h(
    "details",
    { class: "bloque bloque--plegable nota-traspaso", open: ultimo?.direccion === "RECIBIDO" },
    h("summary", {}, h("h2", {}, "Traspaso"), h("span", { class: "tenue" }, ultimo ? rotulo(ultimo) : "")),
    ...traspasos.map((t) => h("div", { class: "nota-traspaso__item" }, h("span", { class: "rotulo" }, rotulo(t)), h("p", { class: "texto-libre" }, t.resumen))),
  );
}
