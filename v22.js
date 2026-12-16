'use strict';

const bySelector = (selector) => document.querySelector(selector);
const radarScenarios = {
  48: ['Punto de partida', 'Hay documentos. El equipo no siempre sabe dónde están.'],
  76: ['Con responsables', 'La documentación principal se localiza. Quedan comprobaciones abiertas.'],
  92: ['Listo para revisar', 'Las evidencias están a mano y cada pendiente tiene responsable.']
};

document.querySelectorAll('[data-score]').forEach((button) => {
  button.addEventListener('click', () => {
    const score = Number(button.dataset.score);
    document.querySelectorAll('[data-score]').forEach((candidate) => {
      const selected = candidate === button;
      candidate.classList.toggle('selected', selected);
      candidate.setAttribute('aria-pressed', String(selected));
    });
    bySelector('#radar')?.setAttribute('stroke-dasharray', score + ' 100');
    if (bySelector('#radar-number')) bySelector('#radar-number').textContent = String(score);
    if (bySelector('#radar-state')) bySelector('#radar-state').textContent = score + '/100 · ' + radarScenarios[score][0];
    if (bySelector('#radar-copy')) bySelector('#radar-copy').textContent = radarScenarios[score][1];
  });
});

const productViews = [
  ['Obligaciones laborales', 'Qué toca revisar y por qué', 'Altas y contratos: comprobar altas antes del primer día de trabajo.', 'Retribución: localizar el registro retributivo de la empresa.', 'Convenio: identificar quién revisa las condiciones aplicables.'],
  ['Documentación y evidencias', 'Lo que puedes localizar cuando lo necesitas', 'Justificante de alta: localizado por administración.', 'Evaluación de riesgos: confirmar que corresponde a este centro.', 'Evidencia de comunicación: pendiente de localizar.'],
  ['Protocolo de acoso', 'Tener el documento y saber cómo se activa son cosas distintas', 'Localizar la versión del procedimiento.', 'Verificar que la plantilla sabe dónde consultarlo.', 'Confirmar quién supervisa su comunicación.'],
  ['Prevención de riesgos', 'Detectar antes lo que merece revisión', 'Identificar la evaluación de riesgos del centro de trabajo.', 'Comprobar el justificante de formación preventiva.', 'Elevar a revisión especializada las dudas sobre medidas o aplicación.'],
  ['Preparación ante inspecciones', 'Reconstruir el expediente sin una cadena de llamadas', 'Localizar los justificantes de alta de las últimas incorporaciones.', 'Localizar la evaluación del centro y el procedimiento frente al acoso.', 'Identificar qué falta antes de dar el expediente por revisado.'],
  ['Seguimiento de pendientes', 'Dejar un siguiente paso por escrito', 'Dirección revisa si la evaluación es la vigente para el centro.', 'La persona responsable de personal localiza el justificante de comunicación.', 'Administración comprueba quién puede encontrar ambos documentos.']
];

const renderProductView = (index) => {
  const panel = bySelector('#product-panel');
  if (!panel) return;
  const [label, title, ...items] = productViews[index];
  panel.replaceChildren();
  const kicker = document.createElement('p');
  kicker.className = 'kicker';
  kicker.textContent = label;
  const heading = document.createElement('h3');
  heading.textContent = title;
  const list = document.createElement('ul');
  items.forEach((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    list.append(item);
  });
  panel.append(kicker, heading, list);
};

if (bySelector('#product-panel')) {
  renderProductView(0);
  document.querySelectorAll('[data-panel]').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('[data-panel]').forEach((candidate) => {
        const selected = candidate === button;
        candidate.classList.toggle('selected', selected);
        candidate.setAttribute('aria-pressed', String(selected));
      });
      renderProductView(Number(button.dataset.panel));
    });
  });
}
