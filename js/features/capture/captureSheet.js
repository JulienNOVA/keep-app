import { el } from '../../utils/dom.js';
import { handleError } from '../../core/errorHandler.js';
import {
  SCAN_FILTERS,
  defaultQuadCorners,
  rotateQuadCorners90,
  renderScannedDocumentBlob
} from '../../adapters/documentScannerAdapter.js';

export function openCaptureSheet({ modalRoot, i18n, importService, onClose, showToast }) {
  let activeStream = null;
  let activeRecorder = null;

  const stopRecordingMedia = () => {
    try {
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        activeRecorder.stop();
      }
    } catch {}
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
    activeRecorder = null;
  };

  const close = () => {
    stopRecordingMedia();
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
        try {
          await importService.importText({ title: titleInput.value, text: bodyInput.value });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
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

  const openPhotoForm = ({ captureMode = false } = {}) => {
    const fileInput = el('input', {
      type: 'file',
      accept: 'image/*',
      multiple: captureMode ? null : ''
    });
    if (captureMode) fileInput.setAttribute('capture', 'environment');

    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        if (!fileInput.files?.length) return;
        try {
          await importService.importImages({
            files: fileInput.files,
            title: titleInput.value,
            note: noteInput.value
          });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t(captureMode ? 'capture.takePhoto' : 'capture.fromLibrary') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.photosLabel') }), fileInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
  };

  const openPhotoSourcePicker = () => {
    const picker = el('div', { className: 'sheet' }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('capture.photoSourceTitle') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'choice-stack' }, [
        el('button', {
          type: 'button',
          className: 'choice-btn',
          onClick: () => openPhotoForm({ captureMode: true })
        }, [
          el('strong', { text: i18n.t('capture.takePhoto') }),
          el('small', { text: i18n.t('memory.cameraHint') })
        ]),
        el('button', {
          type: 'button',
          className: 'choice-btn',
          onClick: () => openPhotoForm({ captureMode: false })
        }, [
          el('strong', { text: i18n.t('capture.fromLibrary') }),
          el('small', { text: i18n.t('memory.photosHint') })
        ])
      ])
    ]);
    modalRoot.replaceChildren(picker);
  };

  const openDocumentImportForm = () => {
    const fileInput = el('input', {
      type: 'file',
      accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.md,.csv,.json,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/*'
    });
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        const file = fileInput.files?.[0];
        if (!file) return;
        try {
          await importService.importDocument({
            file,
            title: titleInput.value,
            note: noteInput.value
          });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('memory.importDocumentAction') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.documentLabel') }), fileInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
  };

  const openDocumentScannerForm = () => {
    let corners = defaultQuadCorners();
    let selectedFilter = SCAN_FILTERS.DOCUMENT;
    let scannedBlob = null;
    let activeCornerIdx = null;

    const cameraInput = el('input', {
      type: 'file',
      accept: 'image/*',
      capture: 'environment'
    });

    const sourceImg = el('img', { className: 'hidden', alt: '' });
    const polyLine = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polyLine.setAttribute('fill', 'rgba(10, 132, 255, 0.16)');
    polyLine.setAttribute('stroke', '#0A84FF');
    polyLine.setAttribute('stroke-width', '2.5');

    const svgOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgOverlay.setAttribute('class', 'scanner-svg');
    svgOverlay.setAttribute('viewBox', '0 0 100 100');
    svgOverlay.setAttribute('preserveAspectRatio', 'none');
    svgOverlay.appendChild(polyLine);

    const handles = corners.map((_, idx) => {
      const handle = el('button', {
        type: 'button',
        className: 'scanner-handle',
        'aria-label': `Corner ${idx + 1}`,
        onPointerDown: (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          activeCornerIdx = idx;
          handle.setPointerCapture?.(ev.pointerId);
        }
      });
      return handle;
    });

    const stage = el('div', { className: 'scanner-stage hidden' }, [
      sourceImg,
      svgOverlay,
      ...handles
    ]);

    const syncHandles = () => {
      const imgRect = sourceImg.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      if (!imgRect.width || !imgRect.height || !stageRect.width || !stageRect.height) return;

      const offsetLeft = imgRect.left - stageRect.left;
      const offsetTop = imgRect.top - stageRect.top;
      const pts = [];

      corners.forEach((pt, idx) => {
        const px = offsetLeft + pt.x * imgRect.width;
        const py = offsetTop + pt.y * imgRect.height;
        handles[idx].style.left = `${px}px`;
        handles[idx].style.top = `${py}px`;
        const pctX = (px / stageRect.width) * 100;
        const pctY = (py / stageRect.height) * 100;
        pts.push(`${pctX.toFixed(2)},${pctY.toFixed(2)}`);
      });

      polyLine.setAttribute('points', pts.join(' '));
    };

    const updateCornerFromPointer = (ev) => {
      if (activeCornerIdx === null) return;
      const imgRect = sourceImg.getBoundingClientRect();
      if (!imgRect.width || !imgRect.height) return;
      const nx = Math.max(0, Math.min(1, (ev.clientX - imgRect.left) / imgRect.width));
      const ny = Math.max(0, Math.min(1, (ev.clientY - imgRect.top) / imgRect.height));
      corners[activeCornerIdx] = { x: nx, y: ny };
      syncHandles();
    };

    stage.addEventListener('pointermove', updateCornerFromPointer);
    const releaseDrag = () => {
      activeCornerIdx = null;
    };
    stage.addEventListener('pointerup', releaseDrag);
    stage.addEventListener('pointercancel', releaseDrag);

    const previewImg = el('img', { className: 'detail-image hidden', alt: '' });
    const scanStatus = el('span', { className: 'recorder-status', text: '' });
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const filterButtons = [
      { id: SCAN_FILTERS.DOCUMENT, label: i18n.t('memory.scanFilter.document') },
      { id: SCAN_FILTERS.BW, label: i18n.t('memory.scanFilter.bw') },
      { id: SCAN_FILTERS.GRAYSCALE, label: i18n.t('memory.scanFilter.grayscale') }
    ].map((item) => {
      const btn = el('button', {
        type: 'button',
        className: `filter-pill ${item.id === selectedFilter ? 'active' : ''}`,
        text: item.label,
        onClick: () => {
          selectedFilter = item.id;
          filterButtons.forEach((b) => b.el.classList.toggle('active', b.id === selectedFilter));
        }
      });
      return { id: item.id, el: btn };
    });

    const generateScan = async () => {
      if (!sourceImg.src) return;
      try {
        scannedBlob = await renderScannedDocumentBlob(sourceImg, {
          corners,
          filter: selectedFilter
        });
        previewImg.src = URL.createObjectURL(scannedBlob);
        previewImg.classList.remove('hidden');
        scanStatus.textContent = i18n.t('memory.scanReady');
      } catch (err) {
        handleError(err, showToast);
      }
    };

    const resetBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary',
      text: i18n.t('memory.scanResetCorners'),
      onClick: () => {
        corners = defaultQuadCorners();
        syncHandles();
      }
    });

    const rotateBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary',
      text: i18n.t('memory.scanRotate'),
      onClick: () => {
        corners = rotateQuadCorners90(corners);
        syncHandles();
      }
    });

    const applyScanBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary',
      text: i18n.t('memory.scanApply'),
      onClick: generateScan
    });

    cameraInput.addEventListener('change', () => {
      const file = cameraInput.files?.[0];
      if (!file) return;
      corners = defaultQuadCorners();
      scannedBlob = null;
      previewImg.classList.add('hidden');
      scanStatus.textContent = '';
      sourceImg.onload = () => {
        stage.classList.remove('hidden');
        requestAnimationFrame(syncHandles);
      };
      sourceImg.src = URL.createObjectURL(file);
    });

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        if (!scannedBlob && !sourceImg.src) return;
        try {
          if (!scannedBlob) {
            await generateScan();
          }
          if (!scannedBlob) {
            showToast(i18n.t('memory.scanRequired'));
            return;
          }
          await importService.importScannedDocument({
            blob: scannedBlob,
            filename: `scan-${Date.now()}.jpg`,
            title: titleInput.value,
            note: noteInput.value,
            scanMeta: { filter: selectedFilter, corners }
          });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('memory.scanDocumentAction') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.scanPhotoLabel') }), cameraInput]),
      el('small', { text: i18n.t('memory.scanCornersHint') }),
      stage,
      el('div', { className: 'scanner-toolbar' }, [resetBtn, rotateBtn, applyScanBtn]),
      el('div', { className: 'field' }, [
        el('label', { text: i18n.t('memory.scanFilterLabel') }),
        el('div', { className: 'filter-pills' }, filterButtons.map((b) => b.el))
      ]),
      scanStatus,
      previewImg,
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
  };

  const openDocumentSourcePicker = () => {
    const picker = el('div', { className: 'sheet' }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('memory.documentSourceTitle') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'choice-stack' }, [
        el('button', {
          type: 'button',
          className: 'choice-btn',
          onClick: openDocumentImportForm
        }, [
          el('strong', { text: i18n.t('memory.importDocumentAction') }),
          el('small', { text: i18n.t('memory.importDocumentHint') })
        ]),
        el('button', {
          type: 'button',
          className: 'choice-btn',
          onClick: openDocumentScannerForm
        }, [
          el('strong', { text: i18n.t('memory.scanDocumentAction') }),
          el('small', { text: i18n.t('memory.scanDocumentHint') })
        ])
      ])
    ]);
    modalRoot.replaceChildren(picker);
  };

  const openAudioForm = () => {
    let recordedFile = null;
    const fileInput = el('input', {
      type: 'file',
      accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac'
    });
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });
    const statusLabel = el('span', { className: 'recorder-status', text: '' });
    const previewAudio = el('audio', { className: 'detail-audio hidden', controls: '' });

    const canRecord = Boolean(
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== 'undefined'
    );

    const startBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary',
      text: i18n.t('memory.recordStart')
    });
    const stopBtn = el('button', {
      type: 'button',
      className: 'btn btn-danger hidden',
      text: i18n.t('memory.recordStop')
    });

    startBtn.addEventListener('click', async () => {
      try {
        stopRecordingMedia();
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        activeStream = stream;
        const chunks = [];
        const recorder = new MediaRecorder(stream);
        activeRecorder = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          const mimeType = recorder.mimeType || 'audio/webm';
          const ext = mimeType.includes('mp4') || mimeType.includes('m4a') ? 'm4a' : 'webm';
          const blob = new Blob(chunks, { type: mimeType });
          recordedFile = new File([blob], `vocal-${Date.now()}.${ext}`, { type: mimeType });
          previewAudio.src = URL.createObjectURL(recordedFile);
          previewAudio.classList.remove('hidden');
          statusLabel.textContent = i18n.t('memory.recordedReady');
          startBtn.classList.remove('hidden');
          stopBtn.classList.add('hidden');
          if (activeStream) {
            activeStream.getTracks().forEach((t) => t.stop());
            activeStream = null;
          }
        };

        recorder.start();
        statusLabel.textContent = i18n.t('memory.recordingInProgress');
        startBtn.classList.add('hidden');
        stopBtn.classList.remove('hidden');
      } catch (err) {
        handleError(err, showToast);
      }
    });

    stopBtn.addEventListener('click', () => {
      stopRecordingMedia();
    });

    const recorderBox = el('div', { className: 'recorder-box' }, [
      canRecord
        ? el('div', { className: 'recorder-row' }, [startBtn, stopBtn, statusLabel])
        : el('small', { text: i18n.t('memory.micUnavailable') }),
      previewAudio
    ]);

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        const file = recordedFile || fileInput.files?.[0];
        if (!file) return;
        try {
          stopRecordingMedia();
          await importService.importAudio({
            file,
            title: titleInput.value,
            note: noteInput.value
          });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('capture.audio') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [recorderBox]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.audioLabel') }), fileInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
  };

  const openLinkForm = () => {
    const urlInput = el('input', {
      type: 'url',
      required: '',
      placeholder: i18n.t('memory.urlPlaceholder')
    });
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        try {
          await importService.importURL({
            url: urlInput.value,
            title: titleInput.value,
            note: noteInput.value
          });
          showToast(i18n.t('memory.saved'));
          close();
        } catch (err) {
          handleError(err, showToast);
        }
      }
    }, [
      el('div', { className: 'sheet-header' }, [
        el('h2', { className: 'sheet-title', text: i18n.t('capture.link') }),
        el('button', { type: 'button', className: 'icon-btn', text: '×', 'aria-label': i18n.t('common.close'), onClick: close })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.urlLabel') }), urlInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);
    modalRoot.replaceChildren(form);
    urlInput.focus();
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
      el('button', { type: 'button', className: 'capture-option', onClick: openPhotoSourcePicker }, [
        el('strong', { text: i18n.t('capture.photo') })
      ]),
      el('button', { type: 'button', className: 'capture-option', onClick: openDocumentSourcePicker }, [
        el('strong', { text: i18n.t('capture.document') })
      ]),
      el('button', { type: 'button', className: 'capture-option', onClick: openLinkForm }, [
        el('strong', { text: i18n.t('capture.link') })
      ]),
      el('button', { type: 'button', className: 'capture-option', onClick: openAudioForm }, [
        el('strong', { text: i18n.t('capture.audio') })
      ])
    ])
  ]);

  modalRoot.replaceChildren(menu);
  modalRoot.classList.remove('hidden');
}

export async function openMemoryDetailSheet({ modalRoot, memory, i18n, memoryService, showToast }) {
  const close = () => {
    modalRoot.classList.add('hidden');
    modalRoot.replaceChildren();
  };
  const titleInput = el('input', { type: 'text', value: memory.title });
  const bodyInput = el('textarea', {}, []);
  bodyInput.value = memory.originalText || '';

  const gallery = el('div', { className: 'detail-gallery' });
  const mediaBox = el('div');
  const actionsBox = el('div', { className: 'detail-actions-box' });

  if (memory.metadata?.url) {
    actionsBox.append(
      el('span', { text: memory.metadata.url }),
      el('a', {
        className: 'btn btn-secondary',
        href: memory.metadata.url,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: i18n.t('memory.openLink')
      })
    );
  }

  if (typeof memoryService.getAttachmentsForMemory === 'function') {
    const atts = await memoryService.getAttachmentsForMemory(memory.id);
    for (const att of atts) {
      if (!att.blob) continue;
      const objUrl = URL.createObjectURL(att.blob);
      if (memory.type === 'image' || (memory.type === 'document' && att.mimeType?.startsWith('image/'))) {
        gallery.append(el('img', { className: 'detail-image', src: objUrl, alt: att.filename }));
      }
      if (memory.type === 'audio') {
        mediaBox.append(el('audio', { className: 'detail-audio', src: objUrl, controls: '' }));
      }
      if (memory.type !== 'image') {
        actionsBox.append(
          el('span', { text: att.filename }),
          el('a', {
            className: 'btn btn-secondary',
            href: objUrl,
            download: att.filename,
            rel: 'noopener noreferrer',
            text: i18n.t('memory.openFile')
          })
        );
      }
    }
  }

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
    gallery.childNodes.length ? gallery : null,
    mediaBox.childNodes.length ? mediaBox : null,
    actionsBox.childNodes.length ? actionsBox : null,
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
