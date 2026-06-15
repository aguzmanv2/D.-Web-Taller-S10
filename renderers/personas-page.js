const fs = require('fs');
const path = require('path');

const htmlTemplate = fs.readFileSync(path.join(__dirname, '..', 'views', 'index.html'), 'utf8');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderTemplate(template, replacements) {
  let output = template;

  for (const [key, value] of Object.entries(replacements)) {
    output = output.replace(new RegExp(`{{${key}}}`, 'g'), () => value);
  }

  return output;
}

function renderPage({ personas, editPersona, message }) {
  const isEditing = Boolean(editPersona);
  const formAction = isEditing
    ? `/personas/${editPersona._id.toString()}/update`
    : '/personas';
  const submitLabel = isEditing ? 'Actualizar persona' : 'Guardar persona';
  const pageTitle = isEditing ? 'Editar persona' : 'Nuevo registro';
  const panelHiddenClass = isEditing ? '' : ' panel-hidden';

  const rows = personas.length
    ? personas
        .map(
          (persona) => `
            <tr>
              <td>${escapeHtml(persona.nombre)}</td>
              <td>${escapeHtml(persona.apellido)}</td>
              <td>${escapeHtml(persona.edad)}</td>
              <td>${escapeHtml(persona.correoElectronico)}</td>
              <td class="actions">
                <a class="button button-secondary" href="/?edit=${persona._id.toString()}">Editar</a>
                <form action="/personas/${persona._id.toString()}/delete" method="POST">
                  <button class="button button-danger" type="submit">Eliminar</button>
                </form>
              </td>
            </tr>
          `
        )
        .join('')
    : `
      <tr>
        <td colspan="5" class="empty-state">Aun no hay registros guardados.</td>
      </tr>
    `;

  return renderTemplate(htmlTemplate, {
    MESSAGE_BLOCK: message ? `<div class="alert">${escapeHtml(message)}</div>` : '',
    PANEL_HIDDEN_CLASS: panelHiddenClass,
    IS_EDITING: isEditing ? 'true' : 'false',
    PAGE_TITLE: escapeHtml(pageTitle),
    FORM_TITLE: isEditing ? 'Actualizar registro' : 'Agregar persona',
    FORM_ACTION: escapeHtml(formAction),
    SUBMIT_LABEL: escapeHtml(submitLabel),
    EDIT_LINK: isEditing ? '<a class="button button-ghost" href="/">Cerrar</a>' : '',
    CANCEL_LINK: isEditing ? '<a class="button button-ghost" href="/">Cancelar</a>' : '',
    FORM_NOMBRE: escapeHtml(editPersona?.nombre || ''),
    FORM_APELLIDO: escapeHtml(editPersona?.apellido || ''),
    FORM_EDAD: escapeHtml(editPersona?.edad || ''),
    FORM_CORREO: escapeHtml(editPersona?.correoElectronico || ''),
    ROWS: rows,
    PERSONA_COUNT: String(personas.length),
  });
}

module.exports = {
  renderPage,
};
