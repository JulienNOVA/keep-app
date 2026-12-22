import { el } from '../../utils/dom.js';

export function renderMemories({ container, emptyState, countEl, headingEl, memories, query, i18n, onSelect }) {
  headingEl.textContent = query ? i18n.t('memories.results') : i18n.t('memories.recent');
  countEl.textContent = String(memories.length);
  container.replaceChildren();

  if (!memories.length) {
    emptyState.classList.remove('hidden');
    emptyState.querySelector('.empty-title').textContent = query
      ? i18n.t('memories.noResults')
      : i18n.t('memories.emptyTitle');
    emptyState.querySelector('.empty-subtitle').classList.toggle('hidden', Boolean(query));
    return;
  }

  emptyState.classList.add('hidden');
  for (const memory of memories) {
    const card = el('button', {
      type: 'button',
      className: 'memory-card',
      role: 'listitem',
      onClick: () => onSelect(memory)
    }, [
      el('div', { className: 'memory-meta' }, [
        el('span', { className: 'memory-badge', text: i18n.t(`memory.type.${memory.type}`) }),
        el('time', { datetime: memory.updatedAt, text: i18n.formatDate(memory.updatedAt) })
      ]),
      el('h3', { className: 'memory-title', text: memory.title }),
      memory.originalText ? el('p', { className: 'memory-excerpt', text: memory.originalText }) : null
    ]);
    container.append(card);
  }
}
