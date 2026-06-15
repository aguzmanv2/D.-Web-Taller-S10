(function () {
  const form = document.querySelector('.person-form');
  if (!form) {
    return;
  }

  const hint = form.querySelector('[data-form-hint]');
  const inputs = Array.from(form.querySelectorAll('input[name]'));

  function getErrorElement(name) {
    return form.querySelector(`[data-error-for="${name}"]`);
  }

  function setFieldError(name, message) {
    const input = form.querySelector(`[name="${name}"]`);
    const error = getErrorElement(name);
    const label = input ? input.closest('label') : null;

    if (label) {
      label.classList.toggle('is-invalid', Boolean(message));
    }

    if (error) {
      error.textContent = message || '';
    }
  }

  function clearErrors() {
    inputs.forEach((input) => setFieldError(input.name, ''));
    if (hint) {
      hint.textContent = '';
    }
  }

  function validate() {
    const values = Object.fromEntries(
      inputs.map((input) => [input.name, input.value.trim()])
    );

    clearErrors();

    let valid = true;

    if (!values.nombre) {
      setFieldError('nombre', 'El nombre es obligatorio.');
      valid = false;
    }

    if (!values.apellido) {
      setFieldError('apellido', 'El apellido es obligatorio.');
      valid = false;
    }

    const edad = Number(values.edad);
    if (!values.edad || !Number.isInteger(edad) || edad < 0) {
      setFieldError('edad', 'Ingresa una edad valida.');
      valid = false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!values.correoElectronico || !emailPattern.test(values.correoElectronico)) {
      setFieldError('correoElectronico', 'Ingresa un correo electronico valido.');
      valid = false;
    }

    if (!valid && hint) {
      hint.textContent = 'Revisa los campos marcados antes de continuar.';
    }

    return valid;
  }

  inputs.forEach((input) => {
    input.addEventListener('input', () => {
      setFieldError(input.name, '');
      if (hint) {
        hint.textContent = '';
      }
    });
  });

  form.addEventListener('submit', (event) => {
    if (!validate()) {
      event.preventDefault();
    }
  });
})();
