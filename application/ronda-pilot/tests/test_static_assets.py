import unittest
from html.parser import HTMLParser
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


class FormInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.in_new_patient_form = False
        self.form_depth = 0
        self.inputs: list[dict[str, str | None]] = []
        self.ids: list[str] = []

    def handle_starttag(self, tag, attrs) -> None:
        attributes = dict(attrs)
        if attributes.get("id"):
            self.ids.append(attributes["id"])
        if tag == "form" and attributes.get("id") == "new-patient-form":
            self.in_new_patient_form = True
            self.form_depth = 1
            return
        if self.in_new_patient_form:
            if tag == "form":
                self.form_depth += 1
            if tag in {"input", "textarea"}:
                self.inputs.append(attributes)

    def handle_endtag(self, tag) -> None:
        if self.in_new_patient_form and tag == "form":
            self.form_depth -= 1
            if self.form_depth == 0:
                self.in_new_patient_form = False


class StaticAssetTests(unittest.TestCase):
    def setUp(self) -> None:
        self.html = (PROJECT_ROOT / "public" / "index.html").read_text(encoding="utf-8")
        # El cliente dejó de ser un archivo: `app.js` arranca y los módulos de
        # `public/modules/` tienen el contenido. Lo que estas pruebas comprueban son
        # contratos del cliente, así que miran todo el cliente.
        publico = PROJECT_ROOT / "public"
        fuentes = [publico / "app.js", *sorted((publico / "modules").glob("*.js"))]
        self.javascript = "\n".join(ruta.read_text(encoding="utf-8") for ruta in fuentes)
        self.service_worker = (PROJECT_ROOT / "public" / "service-worker.js").read_text(
            encoding="utf-8"
        )

    def test_new_patient_form_has_no_prefilled_clinical_values(self) -> None:
        inspector = FormInspector()
        inspector.feed(self.html)
        self.assertGreater(len(inspector.inputs), 0)
        for field in inspector.inputs:
            self.assertNotIn("value", field, msg=f"Campo precargado: {field.get('name')}")

    def test_html_ids_are_unique(self) -> None:
        inspector = FormInspector()
        inspector.feed(self.html)
        duplicates = {item for item in inspector.ids if inspector.ids.count(item) > 1}
        self.assertEqual(set(), duplicates)

    def test_service_worker_never_caches_api(self) -> None:
        self.assertIn('url.pathname.startsWith("/api/")', self.service_worker)
        self.assertNotIn('"/api/', self.service_worker.split("STATIC_ASSETS", 1)[1].split("];", 1)[0])
        self.assertIn('ronda-pilot-v0.9.0-indicaciones-tipo-40', self.service_worker)
        self.assertNotIn('ronda-pilot-v0.9.0-simplificacion-39', self.service_worker)

    def test_the_client_is_split_into_modules_and_every_one_is_cached(self) -> None:
        """`app.js` era 3.800 líneas: cada cambio obligaba a leer mucho para no romper algo lejano.

        Ahora arranca la aplicación y nada más. Lo que esta prueba impide es que el
        monolito vuelva por acumulación, y que un módulo nuevo se quede fuera del caché:
        sin conexión, eso deja la aplicación cargada y a medias, que es peor que no cargar.
        """
        publico = PROJECT_ROOT / "public"
        entrada = (publico / "app.js").read_text(encoding="utf-8")
        self.assertLess(len(entrada.splitlines()), 120, "app.js solo arranca; el contenido vive en módulos")
        self.assertIn('<script type="module" src="/app.js"></script>', self.html)

        modulos = sorted(ruta.name for ruta in (publico / "modules").glob("*.js"))
        self.assertGreaterEqual(len(modulos), 8)
        for nombre in modulos:
            self.assertIn(f'"/modules/{nombre}"', self.service_worker, f"{nombre} no está en el caché")
        # Ningún módulo debe crecer hasta volver a ser un monolito.
        for nombre in modulos:
            lineas = len((publico / "modules" / nombre).read_text(encoding="utf-8").splitlines())
            self.assertLess(lineas, 1200, f"{nombre} tiene {lineas} líneas: conviene dividirlo")

    def test_fluid_profile_marks_the_paired_blood_sample_without_hardcoding_analytes(self) -> None:
        """La marca sale de la categoría del catálogo, no de una lista escrita a mano.

        Si mañana se agrega otro examen de sangre a un perfil de líquido, queda señalado
        solo porque su categoría no es LIQUIDOS. Ronda señala; no compara ni concluye.
        """
        for marker in (
            'entryCategory(entry) === "LIQUIDOS"',
            "const isBlood = (entry) => hasFluid",
            "panel-entry--blood",
            "panel-entry__sample",
            "muestra tomada junto a la punción",
        ):
            self.assertIn(marker, self.javascript)
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        self.assertIn(".panel-entry-grid fieldset.panel-entry--blood", styles)
        self.assertIn(".panel-entry__sample", styles)

    def test_desktop_entry_point_opens_without_a_console_window(self) -> None:
        """El acceso directo del escritorio y el .cmd tienen que abrir lo mismo.

        La ventana negra de consola detrás de la aplicación era lo contrario de una
        experiencia de escritorio; .pyw la evita porque Windows lo ejecuta con pythonw.
        """
        launcher = PROJECT_ROOT / "scripts" / "app.pyw"
        self.assertTrue(launcher.is_file(), "Falta el punto de entrada de escritorio")
        source = launcher.read_text(encoding="utf-8")
        self.assertIn("--app=", source, "La ventana debe abrirse en modo aplicación")
        self.assertIn("--user-data-dir=", source, "La ventana necesita su propio perfil")
        self.assertIn("MessageBoxW", source, "Sin consola, los errores necesitan un aviso")
        shortcut = (PROJECT_ROOT / "ABRIR_COMO_APP.cmd").read_text(encoding="utf-8")
        self.assertIn("scripts\\app.pyw", shortcut)

    def test_the_executable_bundles_the_interface_but_never_the_database(self) -> None:
        """PyInstaller descomprime lo incluido en una carpeta temporal que se borra al cerrar.

        La interfaz y las migraciones pueden viajar ahí porque no cambian. La base NO: una
        base en esa carpeta desaparecería con los pacientes dentro. Va junto al ejecutable,
        donde se ve, se respalda y se puede cifrar.
        """
        guion = (PROJECT_ROOT / "scripts" / "build_executable.py").read_text(encoding="utf-8")
        self.assertIn("--add-data", guion)
        self.assertIn("'public'", guion)
        self.assertIn("'migrations'", guion)
        self.assertNotIn("data{separador}data", guion)
        self.assertIn("--noconsole", guion)

        entrada = (PROJECT_ROOT / "scripts" / "app.pyw").read_text(encoding="utf-8")
        # Bajo PyInstaller, `__file__` apunta dentro de la carpeta temporal: subir un nivel
        # lleva a un sitio sin migraciones, y el ejecutable arrancaba con la base vacía.
        self.assertIn("_MEIPASS", entrada)
        self.assertIn("def _raiz_de_datos", entrada)
        self.assertIn("DATOS_ROOT / \"data\" / \"ventana\"", entrada)

        config = (PROJECT_ROOT / "src" / "wardos" / "config.py").read_text(encoding="utf-8")
        self.assertIn("def bundled_root", config)
        self.assertIn("def user_data_root", config)

    def test_client_does_not_persist_patient_data_in_browser_storage(self) -> None:
        combined = f"{self.javascript}\n{self.service_worker}"
        self.assertNotIn("localStorage", combined)
        self.assertNotIn("sessionStorage", combined)
        self.assertNotIn("indexedDB", combined)

    def test_i1_client_exposes_progressive_intake_filters_and_history(self) -> None:
        for marker in (
            'id="census-filters"',
            'name="status"',
            'name="carePathway"',
            'name="priority"',
        ):
            self.assertIn(marker, self.html)
        for marker in (
            'id="episode-edit-form"',
            'id="episode-transition-form"',
            "expectedVersion: episode.version",
            "expectedPriorityVersion",
            'error.status === 409',
        ):
            self.assertIn(marker, self.javascript)

    def test_new_patient_can_start_as_incomplete_draft_without_pathway_default(self) -> None:
        form_start = self.html.index('id="new-patient-form"')
        pathway_start = self.html.index('<select name="carePathway">', form_start)
        pathway_end = self.html.index("</select>", pathway_start)
        pathway_markup = self.html[pathway_start:pathway_end]
        self.assertIn('<option value="" selected>Sin registrar</option>', pathway_markup)
        self.assertNotIn("required", pathway_markup)

    def test_admission_save_does_not_ask_for_an_edit_reason(self) -> None:
        form_start = self.javascript.index('id="episode-edit-form"')
        form_end = self.javascript.index("</form>", form_start)
        admission_form = self.javascript[form_start:form_end]
        self.assertNotIn('name="changeReason"', admission_form)
        self.assertIn("Guardar ingreso clínico", admission_form)

    def test_i2_client_exposes_management_without_supervision(self) -> None:
        for marker in (
            'data-view="tasks"',
            'id="tasks-view"',
            'id="task-filters"',
            'id="task-center-list"',
        ):
            self.assertIn(marker, self.html)
        for marker in (
            'id="problem-create-form"',
            'id="objective-create-form"',
            'id="plan-create-form"',
            'id="task-create-form"',
            'id="consultation-create-form"',
            "Visita clínica",
            "expectedTaskVersion",
        ):
            self.assertIn(marker, self.javascript)
        self.assertNotIn("listo para revisión", self.html.lower())
        self.assertNotIn("listo para revisión", self.javascript.lower())

    def test_i3_client_exposes_empty_encounters_three_lab_methods_and_no_auto_assessment(self) -> None:
        for marker in (
            'id="encounter-create-form"',
            'data-encounter-draft',
            'data-encounter-correction',
            'Crear evaluación de hoy',
            'Confirmar y generar SOAP',
            'id="device-create-form"',
            'id="lab-individual-form"',
            'id="panel-create-form"',
            'id="lab-text-create-form"',
            'data-lab-correction',
            '<option value="">Selecciona un examen</option>',
            '<span>Examen</span><select name="analyteId" required>',
            'name="value" inputmode="decimal"',
            'name="sampleDate" type="date"',
            'Hora y rango',
            'workspace-section-disclosure',
            'Resultados anteriores (${results.length})',
            'name="sampleTime" type="time"',
            'renderLabSampleFields(result.sample_datetime)',
            'No reconocidas; no se adivinó contenido',
            'Sin calificación clínica automática',
        ):
            self.assertIn(marker, self.javascript)
        self.assertNotIn('<span>Analito</span>', self.javascript)
        self.assertNotIn('Marcar revisado', self.javascript)
        self.assertNotIn('value="Paciente', self.html)

    def test_simplified_task_ui_and_professional_controls_are_visible(self) -> None:
        for marker in (
            'id="global-patient-search"',
            'id="global-task-alerts"',
            'Sin asignación',
        ):
            self.assertIn(marker, self.html + self.javascript)
        for marker in ("data-task-close", "Cerrar tarea", "closureNote", "Deshacer"):
            self.assertIn(marker, self.javascript)
        for marker in (
            'prioritySelect.value = "ROUTINE"',
            'ownerSelect.value = state.session.user.id',
            'priorityReasonField.hidden = !needsReason',
        ):
            self.assertIn(marker, self.javascript)
        for retired in ("closeCriterionLabels", "executorLabel", "reevaluateWhen", "closeEvidence"):
            self.assertNotIn(retired, self.javascript)

    def test_i4_client_exposes_live_visit_automatic_soap_and_safe_copy_semantics(self) -> None:
        for marker in (
            'id="visit-summary"',
            'id="imaging-create-form"',
            "SOAP automático, trazable y editable",
            "data-evolution-draft",
            "sourceRefs",
            "Origen confirmado",
            "No se registró ningún evento de copia",
            "navigator.clipboard.writeText",
            "separadas del plan clínico",
            "data-evolution-buffer-status",
            "sameEvolutionTexts",
            "/edit-buffer",
            "El texto visible no fue reemplazado",
            "renderVisitImagingResults",
            "item.human_summary || item.report_text",
            "visit-imaging-result",
            "renderVisitTrajectory",
            "Trayectoria desde el ingreso",
            "Orden cronológico; Ronda no interpreta mejoría ni deterioro.",
            "renderVisitLaboratory",
            "Unidad sin registrar",
            "visit-lab-result",
            'const recordedUnit = value.unit ? ` ${value.unit}` : "";',
        ):
            self.assertIn(marker, self.javascript)
        self.assertNotIn('class="brief-presentation"', self.javascript)
        self.assertNotIn('id="evolution-compose-form"', self.javascript)
        self.assertNotIn("registrado automáticamente en la ficha", self.javascript.lower())

    def test_visit_laboratory_uses_clinical_group_order_and_unit_contract(self) -> None:
        expected_groups = (
            '["HEMOGRAMA", "Hemograma"]',
            '["ELECTROLITOS", "Electrolitos"]',
            '["INFLAMACION", "Parámetros inflamatorios"]',
            '["HEPATICO", "Perfil hepático"]',
            '["RENAL", "Perfil renal"]',
            '["OTHER", "Otros"]',
        )
        positions = [self.javascript.index(marker) for marker in expected_groups]
        self.assertEqual(positions, sorted(positions))
        for marker in (
            "visitLaboratoryGroupOrder",
            "visit-lab-group",
            "Unidad sin registrar",
            'localeCompare(String(right.analyte_name), "es")',
        ):
            self.assertIn(marker, self.javascript)

    def test_visit_trend_curves_are_compact_and_collapsed_by_default(self) -> None:
        for marker in (
            "function renderVisitTrends(trends)",
            'class="visit-trends-disclosure"',
            "Curvas de tendencia",
            '? "examen" : "exámenes"',
            " · desplegar",
            "no infieren mejoría ni deterioro",
        ):
            self.assertIn(marker, self.javascript)
        disclosure = self.javascript.split('class="visit-trends-disclosure"', 1)[1].split(">", 1)[0]
        self.assertNotIn(" open", disclosure)

    def test_visit_context_and_plan_use_simple_clinical_labels(self) -> None:
        for marker in (
            "visit-context-meta",
            "Motivo de hospitalización",
            "Condición al ingreso",
            "Antecedentes y problemas",
            "Evaluación clínica de ingreso",
            "renderVisitObjective",
            "Plan: ${escapeHtml(item.text)}",
            "separadas del plan clínico",
        ):
            self.assertIn(marker, self.javascript)
        visit_section = self.javascript.split('id="visit-summary"', 1)[1].split('class="workspace-panel composition-inputs"', 1)[0]
        self.assertNotIn("Plan humano:", visit_section)
        self.assertNotIn("Propuesto por usuario", visit_section)

    def test_visit_tasks_prioritize_urgency_and_deadline_without_inference(self) -> None:
        for marker in (
            "function renderVisitTasks(items)",
            "const priorityOrder = { CRITICAL: 0, HIGH: 1, ROUTINE: 2, LOW: 3 }",
            'class="visit-task-list"',
            'data-priority=',
            'data-overdue="true"',
            "Sin plazo registrado",
        ):
            self.assertIn(marker, self.javascript)
        self.assertIn("isTaskOverdue(item)", self.javascript)

    def test_visit_mode_exposes_latest_saved_soap_as_read_only_disclosure(self) -> None:
        for marker in (
            "function renderVisitSoap(drafts)",
            'class="visit-soap-disclosure"',
            "SOAP más reciente",
            "Revisado y guardado",
            "última versión guardada",
            "Vista de lectura. Edita y guarda el SOAP desde Evolucionar",
            "visit-soap-sections",
        ):
            self.assertIn(marker, self.javascript)
        disclosure = self.javascript.split('class="visit-soap-disclosure"', 1)[1].split(">", 1)[0]
        self.assertNotIn(" open", disclosure)

    def test_desktop_uses_full_focus_with_a_floating_header_and_press_feedback(self) -> None:
        """Decisión de Jorge, 10-09-2026: gana el foco completo del bloque A.

        El censo permanente en columna llegó a implementarse y se retiró: en escritorio
        abrir un paciente oculta el censo por completo y la ficha ocupa el ancho, con un
        botón explícito para volver.
        """
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            ".app-shell.patient-panel-open .main-content { display: none; }",
            ".app-shell.patient-panel-open .patient-header__back { display: inline-flex; }",
            "backdrop-filter: blur(20px) saturate(180%);",
            ".patient-card:active",
            "transform: scale(.99);",
            "@media (prefers-reduced-motion: reduce)",
        ):
            self.assertIn(marker, styles)
        # El censo no vuelve como columna fija junto a la ficha.
        self.assertNotIn("grid-template-columns: 322px minmax(0, 1fr);", styles)
        self.assertNotIn(".app-shell.patient-panel-open .patient-header__back { display: none; }", styles)

    def test_settings_view_is_global_and_keeps_preferences_personal(self) -> None:
        """Bloque B: Configuración deja de ser un desplegable dentro de laboratorio."""
        for marker in ('data-view="settings"', 'id="settings-view"', 'id="settings-content"', "<h1>Configuración</h1>"):
            self.assertIn(marker, self.html)
        for marker in (
            "async function loadSettings(",
            'if (view === "settings") loadSettings();',
            '/api/lab-settings',
            "Exámenes favoritos",
            "Paneles frecuentes",
            'name="favorite__',
            'name="unit__',
        ):
            self.assertIn(marker, self.javascript)
        # Subpáginas: perfil, laboratorio, actividad y datos, en vez de una sola pantalla.
        for marker in ('id="settings-tabs"', 'data-settings-tab="profile"', 'data-settings-tab="activity"'):
            self.assertIn(marker, self.html)
        self.assertIn('const SETTINGS_TABS = ["profile", "laboratory", "activity", "data"]', self.javascript)
        # Guardar envía solo lo que cambió y nunca crea exámenes en el catálogo del equipo.
        self.assertIn("if (unit === before.unit && favorite === before.favorite) return [];", self.javascript)
        self.assertIn("No cambia el catálogo para nadie más", self.html)

    def test_algorithms_are_reference_material_and_never_reach_the_patient_record(self) -> None:
        """Los algoritmos son material de consulta, como tener la guía abierta al lado.

        Lo que se comprueba es la separación: la vista existe en el menú, declara que es
        referencia y no indicación, y su contenido no se inyecta en ninguna parte de la
        ficha ni se mezcla con el plan escrito por el profesional.
        """
        for marker in ('data-view="algorithms"', 'id="algorithms-view"', 'id="algorithm-list"', "Referencia, no indicación"):
            self.assertIn(marker, self.html)
        self.assertIn("const ALGORITHMS = [", self.javascript)
        self.assertIn('if (view === "algorithms") loadAlgorithms();', self.javascript)
        # El módulo solo dibuja su propia vista: nunca escribe dentro del espacio del paciente.
        cuerpo = self.javascript.split("function loadAlgorithms(", 1)[1].split("\n}\n", 1)[0]
        for prohibido in ("patientDialogContent", "visit-summary", "plan-create-form", "api("):
            self.assertNotIn(prohibido, cuerpo)

    def test_visit_reads_in_two_columns_without_reordering_its_blocks(self) -> None:
        """Bloque F: lectura rápida sin mover nada de sitio."""
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            '<article class="visit-identity"><strong>1 ',
            '<article class="visit-history"><strong>2 ',
            '<article class="visit-current-state"><strong>3 ',
            '<article class="visit-action"><strong>4 ',
        ):
            self.assertIn(marker, self.javascript)
        for marker in (
            ".visit-current-state { columns: 2;",
            "break-inside: avoid;",
            "column-span: all;",
            ".live-visit-grid > .visit-identity",
        ):
            self.assertIn(marker, styles)
        # El orden numerado de los cuatro bloques no cambia: 1, 2, 3 y luego 4.
        order = [self.javascript.index(f'"visit-{name}"') for name in ("identity", "history", "current-state", "action")]
        self.assertEqual(order, sorted(order))

    def test_visit_omits_routine_empty_sections_but_keeps_essential_missing_summary(self) -> None:
        for marker in (
            "function renderVisitEssentialMissing",
            "Información importante pendiente",
            "Alergias",
            "Evolución de hoy",
            "Signos vitales de hoy",
            "Examen físico de hoy",
            "Laboratorio actual",
            'if (current.encounter && !drafts.length) missing.push("SOAP")',
            'class="visit-essential-missing"',
            "showMissing = true",
        ):
            self.assertIn(marker, self.javascript)
        current_state = self.javascript.index('renderVisitList(currentComponents, ([type, item]) =>')
        indications = self.javascript.index("${renderIndicationsForVisit(state.activeIndications)}", current_state)
        laboratory = self.javascript.index("${renderVisitLaboratory(latestLabs)}", indications)
        self.assertLess(current_state, indications)
        self.assertLess(indications, laboratory)

    def test_copying_says_it_is_not_the_official_record_without_occupying_the_screen(self) -> None:
        """Jorge, primer día de uso: «todas estas cosas son innecesarias, se asumen».

        El contrato clínico no desaparece, cambia de sitio: en vez de un párrafo fijo en la
        ficha, el aviso sale como mensaje en el momento de copiar, que es cuando importa.
        """
        for marker in (
            "Copiado. Falta pegarlo en la ficha del hospital.",
            "No se registró ningún evento de copia",
            "navigator.clipboard.writeText",
        ):
            self.assertIn(marker, self.javascript)
        for retirado in (
            'class="copy-action-disclosure"',
            "Copiar para ficha hospitalaria",
            "no registrado oficialmente",
        ):
            self.assertNotIn(retirado, self.javascript)

    def test_visit_separates_regular_medication_from_hospital_treatment(self) -> None:
        for marker in (
            "const regularTreatment = [",
            '["Medicamentos habituales", profile.regularMedications]',
            '["Antiagregación / anticoagulación", profile.antithromboticTherapy]',
            "Tratamiento habitual",
            "visit-regular-treatment",
        ):
            self.assertIn(marker, self.javascript)

    def test_medication_lives_only_in_the_indication_sheet(self) -> None:
        """Jorge, primer día de uso: «quitar tratamiento actual, las indicaciones ya tienen
        todos los medicamentos».

        El módulo de tratamiento hospitalario desaparece de la interfaz entera: ficha,
        visita y hoja impresa. La tabla y su historial siguen en la base, pero nadie vuelve
        a escribir un medicamento dos veces.
        """
        for retirado in (
            "renderVisitCurrentTreatment",
            'id="hospital-treatment-create-form"',
            "data-hospital-treatment-update",
            "data-treatment-suspend",
            "data-treatment-resume",
            'id="medication-reconciliation-create-form"',
            "data-reconciliation-update",
            'id="course-create-form"',
            "data-course-update",
        ):
            self.assertNotIn(retirado, self.javascript)
        # Y lo que lo reemplaza: el antibiótico con su día, tomado de la propia indicación.
        for marker in (
            'entry.section_code === "ANTIBIOTICS"',
            "indicacionAntibiotico.dayOfTreatment",
            "data-indication-start",
        ):
            self.assertIn(marker, self.javascript)

    def test_census_orders_with_a_segmented_control_and_keeps_selection_visible(self) -> None:
        """Bloque G: el censo se ordena, no se filtra.

        El panel de filtros con cinco campos se retiró —decisión de Jorge del 11-09-2026,
        y coincide con la mesa «Censo» del lienzo—. Queda un control segmentado con el
        orden, y la búsqueda vive en la barra superior. El formulario sobrevive oculto
        porque sigue siendo el estado del listado que se envía a la API.
        """
        for marker in (
            'id="census-sort" class="segmented"',
            'data-census-sort="PRIORITY"',
            'data-census-sort="STAY"',
            'data-census-sort="NAME"',
            'id="census-filters" class="census-filters" role="search" hidden',
        ):
            self.assertIn(marker, self.html)
        # Lo que se retiró no debe volver por descuido.
        for ausente in ('id="toggle-census-filters"', 'id="round-mode-toggle"', 'id="theme-toggle"'):
            self.assertNotIn(ausente, self.html)
        for marker in (
            "censusSort",
            'class="patient-card${state.activeEpisodeId === episode.id ? " is-selected" : ""}"',
            'role", "tablist"',
            '"ArrowLeft", "ArrowRight", "Home", "End"',
            'patient-panel-open',
        ):
            self.assertIn(marker, self.javascript)
        for ausente in ("toggleCensusFilters", "roundModeToggle", "theme-dark"):
            self.assertNotIn(ausente, self.javascript)

    def test_the_stylesheet_is_organised_in_cascade_layers(self) -> None:
        """Las capas deciden quién gana un conflicto por orden, no por especificidad.

        Antes había que leer el archivo entero contando selectores. También se comprueba
        que no vuelva el marcador BOM: al repartir el archivo en capas quedó dentro del
        primer bloque e invalidó toda la capa base; la aplicación salió sin estilos y la
        comparación visual lo detectó en una ejecución.
        """
        crudo = (PROJECT_ROOT / "public" / "styles.css").read_bytes()
        self.assertFalse(crudo.startswith(b"\xef\xbb\xbf"), "styles.css no debe llevar BOM")
        styles = crudo.decode("utf-8")
        self.assertNotIn("﻿", styles, "Un BOM dentro de una capa la invalida entera")
        self.assertIn("@layer base, componentes, vistas, adaptacion;", styles)
        for capa in ("base", "componentes", "vistas", "adaptacion"):
            self.assertIn(f"@layer {capa} {{", styles)
        # Toda regla vive dentro de una capa: una regla suelta ganaría siempre a todas.
        fuera = styles.split("@layer base {", 1)[0]
        self.assertNotIn("{", fuera.replace("@layer base, componentes, vistas, adaptacion;", ""))

    def test_single_light_theme_without_a_colour_switch(self) -> None:
        """Decisión de Jorge del 11-09-2026: un solo tema, claro. Sin interruptor."""
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        self.assertNotIn("theme-dark", styles)
        self.assertNotIn("prefers-color-scheme", styles)
        self.assertIn("color-scheme: light", styles)
        # Los comentarios del stylesheet quedaron con doble codificación en algún guardado
        # anterior; que no vuelva a pasar es parte de que el archivo se pueda leer.
        self.assertNotIn("Ã", styles)
        self.assertNotIn("â€", styles)

    def test_session_expiry_closes_dialogs_and_saved_soap_state_remains_visible(self) -> None:
        for marker in (
            'document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close())',
            'error.code = "SESSION_EXPIRED"',
            "los datos que ya guardaste se conservan",
            'status.classList.add("is-saved")',
            'DRAFT_SAVED: "Revisión guardada"',
            'COMPOSED: "Borrador generado"',
        ):
            self.assertIn(marker, self.javascript)

    def test_i5_client_exposes_since_review_stale_warning_and_nonclinical_handoff(self) -> None:
        for marker in (
            # La lista de cambios ya no encabeza el panel: vive plegada, porque en un piloto
            # individual es siempre lo que uno mismo acaba de hacer.
            "cambios desde tu última revisión",
            'id="mark-episode-reviewed"',
            "Puede haber datos desactualizados",
            'id="handoff-form"',
            "ningún dato clínico fue reiniciado",
            "expectedResponsibilityVersion",
        ):
            self.assertIn(marker, self.javascript)

    def test_i6_client_exposes_print_metrics_and_verified_focus_styles(self) -> None:
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            'id="print-census"',
            "Iniciar medición de preparación",
            "Terminar preparación",
            "Pendientes olvidados",
            # Dentro del paciente quedan dos acciones; la medición del piloto se lee aparte.
            "Imprimir ficha de este paciente",
            'id="export-episode"',
            "no se registró la exportación",
            "Sin registrar",
        ):
            self.assertIn(marker, self.html + self.javascript)
        self.assertIn(":focus-visible", styles)
        # Mesa «Estados»: contorno de 2 px en el acento, con 2 px de separación.
        self.assertIn("outline: 2px solid var(--blue-700)", styles)
        self.assertIn("outline-offset: 2px", styles)
        self.assertEqual(1, self.html.count('tabindex="-1"'))
        self.assertIn('id="main-content" class="main-content" tabindex="-1"', self.html)

    def test_i7_client_keeps_evidence_visually_separate_and_exposes_missing_data(self) -> None:
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            "Evidencia silenciosa · I7",
            'id="toggle-evidence-library"',
            'id="evaluate-evidence"',
            "Datos usados",
            "Datos ausentes",
            "No se emite recomendación",
            "Nunca modifica el plan escrito por el profesional",
            "committeeStatus",
        ):
            self.assertIn(marker, self.javascript)
        self.assertIn(".evidence-workspace", styles)
        self.assertIn(".evidence-recommendation", styles)
        self.assertIn(".evidence-withheld", styles)

    def test_patient_workspace_uses_four_clinical_paths_and_collapsed_progressive_disclosure(self) -> None:
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            '["admission", "Ingreso clínico", "button--secondary"]',
            '["evolve", "Evolucionar", "button--primary"]',
            '["perioperative", "Procedimientos", "button--secondary"]',
            '["visit", "Visita", "button--secondary"]',
            'root, "admission", "Ingreso clínico"',
            'root, "evolve", "Evolucionar"',
            'root, "perioperative", "Procedimientos"',
            'root, "visit", "Modo visita"',
            'root, "more", "Más opciones del paciente"',
            "openPatientWorkspaces: new Set()",
            'state.openPatientWorkspaces = new Set(["admission"])',
            'state.openPatientWorkspaces = new Set(["evolve"])',
            'evolveWorkspace?.scrollIntoView',
            "simplifyPatientWorkspace(elements.patientDialogContent)",
            'role", "tablist"',
            "patient-panel-open",
        ):
            self.assertIn(marker, self.javascript)
        self.assertNotIn('["soap", "Preparar SOAP"', self.javascript)
        self.assertNotIn('root, "soap", "Preparar evolución SOAP"', self.javascript)
        self.assertIn(".patient-primary-actions", styles)
        self.assertIn("repeat(4, minmax(0, 1fr))", styles)
        for marker in (
            "Ronda no está disponible en este momento",
            "INICIAR_RONDA.cmd",
            "function pathologyExamGuide",
            "Recordatorio contextual, no autocompletado",
            'class="clinical-form-group"',
        ):
            self.assertIn(marker, self.javascript)
        self.assertIn(".clinical-form-group", styles)
        self.assertIn(".pathology-exam-guide", styles)
        self.assertIn(".workspace-disclosure", styles)
        self.assertIn(".workspace-disclosure__content", styles)
        self.assertNotIn('<details class="workspace-disclosure" open', self.javascript)

    def test_episode_refresh_is_scoped_and_every_workspace_draft_is_protected(self) -> None:
        for marker in (
            "const EPISODE_SCOPES = {",
            'clinical: ["clinical", "composition", "contingency"]',
            'composition: ["composition", "clinical", "contingency"]',
            'perioperative: ["perioperative", "composition", "contingency"]',
            'management: ["management", "composition", "contingency"]',
            "everything: EPISODE_BUNDLES",
            'async function refreshEpisode(episodeId = state.activeEpisodeId, scope = "everything")',
            'refreshEpisode(state.activeEpisodeId, "clinical")',
            'refreshEpisode(state.activeEpisodeId, "management")',
            'refreshEpisode(state.activeEpisodeId, "composition")',
            'refreshEpisode(state.activeEpisodeId, "continuity")',
            'refreshEpisode(state.activeEpisodeId, "contingency")',
            'refreshEpisode(state.activeEpisodeId, "evidence")',
            'refreshEpisode(episode.id, "everything")',
            "form:not([data-evolution-draft]):not([data-no-draft-capture])",
        ):
            self.assertIn(marker, self.javascript)
        # La protección dejó de ser una lista blanca de tres formularios de tratamiento.
        self.assertNotIn(
            ".treatment-refinement-form, #medication-reconciliation-create-form",
            self.javascript,
        )
        # El SOAP conserva su propio borrador comprobado; no se duplica en esta capa.
        self.assertIn("data-evolution-draft", self.javascript)

    def test_patient_record_leads_with_allergies_attending_and_active_problems(self) -> None:
        """Bloque D: jerarquía de la ficha y campo único de tratante."""
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            "renderPatientContextStrip",
            "<span>Tratante</span>",
            "<span>Problemas activos",
            '<span>Nombre de tratante</span>',
            'name="attendingName"',
            '"attendingName", "gyneObHistory"',
            "Responsabilidad y traspaso entre integrantes",
        ):
            self.assertIn(marker, self.javascript)
        for marker in (
            ".patient-context-strip", ".problem-chips", ".collaboration-secondary",
            # Bloque G: una sola cabecera; las filas conservan su significado sin marco repetido.
            ".patient-header-card",
            ".patient-header-card > * + * { border-top",
        ):
            self.assertIn(marker, styles)
        self.assertIn('<div class="patient-header-card">', self.javascript)
        # La marca es el símbolo de Ronda, no una letra suelta.
        self.assertIn(".brand-mark svg", styles)
        # La ausencia de datos se muestra en gris; el ámbar queda para estado clínico.
        self.assertIn(".missing-list strong { color: var(--muted)", styles)
        self.assertNotIn("border-left: 5px solid var(--amber-900); border-radius: 8px; background: var(--amber-50); }\n.visit-essential-missing strong", styles)
        # Los tres estados de alergia siguen existiendo y siendo distinguibles.
        for state in ("allergy-banner--known", "allergy-banner--none", "allergy-banner--unknown"):
            self.assertIn(state, self.javascript)
            self.assertIn(f".{state}", styles)
        # Las alergias siguen primero y la tira de contexto va inmediatamente después.
        allergy = self.javascript.index("${allergyBanner}")
        context = self.javascript.index("${renderPatientContextStrip(episode, management)}")
        composition = self.javascript.index("${renderCompositionWorkspace(episode, composition, perioperative)}")
        self.assertLess(allergy, context)
        self.assertLess(context, composition)
        # Dentro de Evolucionar, los problemas anteceden al registro de datos.
        management_first = self.javascript.index('...root.querySelectorAll(".management-section")')
        clinical_after = self.javascript.index('...root.querySelectorAll(".clinical-workspace")')
        self.assertLess(management_first, clinical_after)
        # El tratante es un nombre escrito, no una cuenta ni un cambio de responsabilidad.
        self.assertIn("No crea una cuenta ni cambia el responsable de seguimiento", self.javascript)

    def test_procedures_lead_with_what_was_done_and_keep_preparation_secondary(self) -> None:
        """Bloque E: la interfaz principal es Procedimientos, no una preparación extensa."""
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            "<h3>Procedimientos</h3>",
            '["perioperative", "Procedimientos", "button--secondary"]',
            'root, "perioperative", "Procedimientos"',
            # La tarjeta se lee en una línea —qué se hizo, cuándo, qué día posoperatorio—
            # y debajo el texto clínico. El formulario conserva la captura completa.
            "día ${escapeHtml(item.postoperative_day)} posoperatorio",
            "<span>Hallazgos operatorios</span>",
            "<span>Eventos o complicaciones informadas</span>",
            "1 · Procedimiento y hallazgos",
            # La preparación preoperatoria se conserva, pero como divulgación secundaria.
            "3 · Preparación preoperatoria",
            "Divulgación secundaria",
            "Coordinación previa",
        ):
            self.assertIn(marker, self.javascript)
        for marker in (".procedure-narrative", ".procedure-secondary"):
            self.assertIn(marker, styles)
        # Ningún campo del modelo longitudinal se perdió al reorganizar.
        for field in (
            "anesthesiaAssessmentStatus", "consentStatus", "safetyChecklistStatus", "anesthesiaNotes",
            "fastingPlan", "antithromboticPlan", "antimicrobialProphylaxisPlan", "vteProphylaxisPlan",
            "bloodPreparationPlan", "riskAssessment", "criticalRisks", "actualProcedure", "performedAt",
            "endedAt", "operativeFindings", "intraoperativeEvents", "estimatedBloodLossMl",
            "postoperativeDestination", "specimens", "drains", "postoperativeInstructions",
            "cancellationReason", "readinessBlockers", "nextMilestone", "surgicalSite", "scheduledAt",
        ):
            self.assertIn(f'name="{field}"', self.javascript)
        self.assertNotIn("<h3>Perioperatorio</h3>", self.javascript)

    def test_perioperative_module_is_progressive_separate_and_non_authorizing(self) -> None:
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            "renderPerioperativeWorkspace",
            'id="perioperative-create-form"',
            "data-perioperative-update",
            "Evaluación anestésica informada",
            "Consentimiento informado por el profesional",
            "Lista institucional informada",
            "No reemplaza consentimiento, evaluación anestésica, lista institucional ni registro operatorio",
            "renderVisitPerioperative",
            'const EPISODE_BUNDLES = ["management", "clinical", "composition", "indications", "perioperative", "continuity", "contingency", "evidence"]',
            "api(`${base}/${name}`)",
            'compositionMutation(form, `/api/perioperative/${encodeURIComponent(form.dataset.perioperativeUpdate)}`',
        ):
            self.assertIn(marker, self.javascript)
        for marker in (
            ".perioperative-workspace",
            ".perioperative-card",
            ".perioperative-core-grid",
            ".perioperative-readiness-grid",
        ):
            self.assertIn(marker, styles)
        self.assertNotIn("Autorizar cirugía", self.javascript)
        self.assertNotIn("Aprobar cirugía", self.javascript)

    def test_algorithms_offer_indication_templates_by_pathology(self) -> None:
        """Jorge, primer día de uso: «un apartado para crear algoritmos terapeuticos… puede
        llamarse como indicaciones… que cada usuario vaya añadiendo por patologias»."""
        self.assertIn('data-algorithm-kind="INDICATIONS"', self.html)
        self.assertIn(">Indicaciones<", self.html)
        for marker in (
            'kind === "INDICATIONS"',
            "loadIndicationTemplates",
            'id="indication-template-create-form"',
            "data-template-update",
            "data-template-delete",
            'id="indication-template-apply"',
            "/indications/apply-template",
            # El resultado de aplicar se dice en voz alta: qué se copió y qué se respetó.
            "Se respetó lo ya escrito en",
            "Revisa y ajusta a este paciente",
        ):
            self.assertIn(marker, self.html + self.javascript)
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (".indication-template-apply", ".template-preview", ".template-edit"):
            self.assertIn(marker, styles)

    def test_the_indication_sheet_groups_its_medications_and_counts_antibiotic_days(self) -> None:
        """Jorge, primer día de uso: separar los fármacos «por grupos medicamentosos de
        relevancia, como antiemeticos, analgesicos, antibioticos» y que el antibiótico
        muestre «cuantos dias lleva»."""
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            'class="indication-group"',
            "section.groupLabel",
            "section.countsDays",
            'data-indication-start="',
            "data-indication-day",
            "startedOn: field.value || null",
        ):
            self.assertIn(marker, self.javascript)
        for marker in (".indication-group", ".indication-row__start", ".visit-indications__day"):
            self.assertIn(marker, styles)
        # El puente al curso antimicrobiano deja de existir: sobraba en cuanto la propia
        # indicación pasó a llevar su fecha de inicio.
        self.assertNotIn("indication-bridge", self.javascript)
        self.assertNotIn(".indication-bridge", styles)
    def test_complete_admission_imaging_recovery_and_three_level_priority_are_visible(self) -> None:
        styles = (PROJECT_ROOT / "public" / "styles.css").read_text(encoding="utf-8")
        for marker in (
            "Historia de la enfermedad actual",
            "Examen físico de ingreso detallado y dirigido",
            "renderAdmissionProfileForVisit",
            "Borrador guardado automáticamente",
            "data-imaging-correct",
            "data-set-episode-priority",
            'MEDIUM: "Media"',
        ):
            self.assertIn(marker, self.javascript)
        self.assertIn('name="sort"', self.html)
        self.assertIn(".priority-quick-control", styles)
        self.assertIn(".admission-form-sections", styles)


if __name__ == "__main__":
    unittest.main()
