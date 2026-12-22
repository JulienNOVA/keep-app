import { el } from '../../utils/dom.js';

export function openCaptureSheet({ modalRoot, i18n, importService, onClose, showToast }) {
  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.replaceChildren();
    onClose?.();
  };

  const openNoteForm = () => {
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const bodyInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        if (!titleInput.value.trim() && !bodyInput.value.trim()) return;
        await importService.importText({ title: titleInput.value, text: bodyInput.value });
        showToast(i18n.t('memory.saved'));
        close();
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('capture.note') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), bodyInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
    titleInput.focus();
  };

  const menu = el('div', { className: 'sheet' }, [
    el('div', { className: 'sheet-header' }, [
      el('h2', { className: 'sheet-title', text: i18n.t('capture.title') }),
      el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
    ]),
    el('div', { className: 'capture-grid' }, [
      el('button', { type: 'button', className: 'capture-option', onClick: openNoteForm }, [
        el('strong', { text: i18n.t('capture.note') })
      ]),
      ...['photoLibrary', 'camera', 'document', 'link', 'audio'].map((key) =>
        el('button', { type: 'button', className: 'capture-option', disabled: '' }, [
          el('strong', { text: i18n.t(`capture.${key}`) }),
          el('small', { text: i18n.t('capture.planned') })
        ])
      )
    ])
  ]);

  modalRoot.replaceChildren(menu);
  modalRoot.classList.remove('hidden');
}

export function openMemoryDetailSheet({ modalRoot, memory, i18n, memoryService, showToast }) {
  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.replaceChildren();
  };
  const titleInput = el('input', { type: 'text', value: memory.title });
  const bodyInput = el('textarea', {}, []);
  bodyInput.value = memory.originalText || '';

  const form = el('form', {
    className: 'sheet',
    onSubmit: async (e) => {
      e.preventDefault();
      await memoryService.update(memory.id, { title: titleInput.value, originalText: bodyInput.value });
      showToast(i18n.t('memory.updated'));
      close();
    }
  }, [
    el('div', { className: 'sheet-header' }, [
      el('h2', { className: 'sheet-title', text: i18n.t(`memory.type.${memory.type}`) }),
      el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
    ]),
    el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
    el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), bodyInput]),
    el('div', { className: 'btn-row' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-danger',
        text: i18n.t('memory.delete'),
        onClick: async () => {
          if (!confirm(i18n.t('memory.deleteConfirm'))) return;
          await memoryService.remove(memory.id);
          showToast(i18n.t('memory.deleted'));
          close();
        }
      }),
      el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.update') })
    ])
  ]);
  modalRoot.replaceChildren(form);
  modalRoot.classList.remove('hidden');
}
