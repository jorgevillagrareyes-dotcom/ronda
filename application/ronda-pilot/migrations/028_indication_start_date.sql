-- Ronda 0.9 · El día de tratamiento vive en la propia indicación.
--
-- Primer día de uso real, 11-09-2026. Jorge: «las indicaciones ya tienen todos los
-- medicamentos» y «para que los antibioticos salgan cuantos dias lleva».
--
-- Hasta hoy contar días exigía registrar el antibiótico dos veces: una en la hoja de
-- indicaciones, que es lo que se dicta, y otra como curso antimicrobiano, que era lo único
-- que tenía fecha de inicio. Escribir lo mismo en dos sitios es exactamente la clase de
-- trabajo que Ronda debía quitar.
--
-- La fecha se guarda como día, no como instante: nadie recuerda la hora a la que empezó un
-- antibiótico, y fingir precisión con un `datetime` invita a inventarla. Un día basta para
-- contar días.
--
-- Queda NULL cuando no se registró. NULL significa «no se sabe cuándo empezó», y entonces
-- Ronda no cuenta nada: no deduce el día uno de la fecha en que alguien escribió la línea.

ALTER TABLE indication_entries ADD COLUMN started_on TEXT;
