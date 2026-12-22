import { el } from '../../utils/dom.js';

export async function renderMemories({ container, emptyState, countEl, headingEl, memories, memoryService, query, i18n, onSelect }) {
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
    const thumbs = [];
    let fileChip = null;

    if (memory.metadata?.attachmentIds?.length && typeof memoryService.getAttachmentsForMemory === 'function') {
      const atts = await memoryService.getAttachmentsForMemory(memory.id);
      if (memory.type === 'image') {
        for (const att of atts.slice(0, 4)) {
          const srcBlob = att.thumbnailBlob || att.blob;
          if (srcBlob) {
            const url = URL.createObjectURL(srcBlob);
            thumbs.push(el('img', { className: 'memory-thumb', src: url, alt: att.filename }));
          }
        }
      } else if (memory.type === 'document' && atts[0]?.thumbnailBlob) {
        const url = URL.createObjectURL(atts[0].thumbnailBlob);
        thumbs.push(el('img', { className: 'memory-thumb', src: url, alt: atts[0].filename }));
        fileChip = atts[0].filename;
      } else if ((memory.type === 'document' || memory.type === 'audio') && atts[0]) {
        fileChip = atts[0].filename;
      }
    }

    const card = el('button', {
      type: 'button',
      className: 'memory-card',
      role: 'listitem',
      onClick: () => onSelect(memory)
    }, [
      thumbs.length ? el('div', { className: 'memory-thumb-strip' }, thumbs) : null,
      el('div', { className: 'memory-meta' }, [
        el('span', { className: 'memory-badge', text: i18n.t(`memory.type.${memory.type}`) }),
        el('time', { datetime: memory.updatedAt, text: i18n.formatDate(memory.updatedAt) })
      ]),
      el('h3', { className: 'memory-title', text: memory.title }),
      fileChip ? el('span', { className: 'doc-chip', text: fileChip }) : null,
      memory.metadata?.url ? el('span', { className: 'link-preview', text: memory.metadata.url }) : null,
      memory.originalText ? el('p', { className: 'memory-excerpt', text: memory.originalText }) : null
    ]);
    container.append(card);
  }
}
