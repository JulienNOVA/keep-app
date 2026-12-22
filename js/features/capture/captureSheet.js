import { el } from '../../utils/dom.js';
import { handleError } from '../../core/errorHandler.js';
import {
  SCAN_FILTERS,
  defaultQuadCorners,
  rotateQuadCorners90,
  suggestDocumentCorners,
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

  // 3-step scanner flow:
  // Step 1 ('source'): Choose between Camera ("Prendre une photo") or Photo Library ("Choisir dans la photothèque")
  // Step 2 ('corners'): Auto-suggested + freely editable 4 corners on live photo preview + top loupe bubble with crosshair on drag
  // Step 3 ('visual'): Aspect-preserved rendered scan preview + choose scan filter ('document' / 'bw' / 'grayscale')
  const openDocumentScannerForm = () => {
    let step = 'source'; // 'source' | 'corners' | 'visual'
    let corners = defaultQuadCorners();
    let autoDetected = false;
    let selectedFilter = SCAN_FILTERS.DOCUMENT;
    let scannedBlob = null;
    let activeCornerIdx = null;
    let renderToken = 0;

    const cameraInput = el('input', {
      type: 'file',
      accept: 'image/*',
      capture: 'environment',
      className: 'hidden'
    });
    const libraryInput = el('input', {
      type: 'file',
      accept: 'image/*',
      className: 'hidden'
    });

    const sourceImg = el('img', { alt: '' });
    const polyLine = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polyLine.setAttribute('fill', 'rgba(10, 132, 255, 0.16)');
    polyLine.setAttribute('stroke', '#0A84FF');
    polyLine.setAttribute('stroke-width', '2.5');

    const svgOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgOverlay.setAttribute('class', 'scanner-svg');
    svgOverlay.setAttribute('viewBox', '0 0 100 100');
    svgOverlay.setAttribute('preserveAspectRatio', 'none');
    svgOverlay.appendChild(polyLine);

    const handles = corners.map((_, idx) =>
      el('button', {
        type: 'button',
        className: 'scanner-handle',
        'aria-label': `Corner ${idx + 1}`,
        onPointerDown: (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          activeCornerIdx = idx;
          handle.setPointerCapture?.(ev.pointerId);
          drawLoupe(corners[idx].x, corners[idx].y);
        }
      })
    );

    const cornerStage = el('div', { className: 'scanner-stage' }, [
      sourceImg,
      svgOverlay,
      ...handles
    ]);

    // Top bubble loupe with a crisp crosshair showing exact landing corner position on release
    const loupeSize = 112;
    const loupeCanvas = document.createElement('canvas');
    loupeCanvas.width = loupeSize;
    loupeCanvas.height = loupeSize;
    const loupeCtx = loupeCanvas.getContext('2d');

    const loupeCaptionText = el('span', { text: i18n.t('memory.scanLoupeHint') });
    const loupeHeader = el('div', { className: 'scanner-loupe-header' }, [
      el('div', { className: 'scanner-loupe-bubble' }, [loupeCanvas]),
      el('div', { className: 'scanner-loupe-caption' }, [loupeCaptionText])
    ]);

    const drawLoupe = (nx, ny) => {
      if (!loupeCtx || !sourceImg.naturalWidth || !sourceImg.naturalHeight) return;
      const srcW = sourceImg.naturalWidth;
      const srcH = sourceImg.naturalHeight;
      const cx = clamp01(nx) * srcW;
      const cy = clamp01(ny) * srcH;

      // Sample ~16% of image width around the corner for crisp precision
      const radiusSrc = Math.max(24, Math.min(srcW, srcH) * 0.09);
      const sx = cx - radiusSrc;
      const sy = cy - radiusSrc;
      const sw = radiusSrc * 2;
      const sh = radiusSrc * 2;

      loupeCtx.clearRect(0, 0, loupeSize, loupeSize);
      loupeCtx.fillStyle = '#111';
      loupeCtx.fillRect(0, 0, loupeSize, loupeSize);
      loupeCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, loupeSize, loupeSize);

      // Draw exact center crosshair where the corner will sit on release
      const mid = loupeSize / 2;
      loupeCtx.save();
      loupeCtx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      loupeCtx.lineWidth = 2;
      loupeCtx.beginPath();
      loupeCtx.moveTo(mid - 14, mid);
      loupeCtx.lineTo(mid - 4, mid);
      loupeCtx.moveTo(mid + 4, mid);
      loupeCtx.lineTo(mid + 14, mid);
      loupeCtx.moveTo(mid, mid - 14);
      loupeCtx.lineTo(mid, mid - 4);
      loupeCtx.moveTo(mid, mid + 4);
      loupeCtx.lineTo(mid, mid + 14);
      loupeCtx.stroke();

      loupeCtx.strokeStyle = '#0A84FF';
      loupeCtx.lineWidth = 1.5;
      loupeCtx.beginPath();
      loupeCtx.arc(mid, mid, 6, 0, Math.PI * 2);
      loupeCtx.stroke();
      loupeCtx.restore();
    };

    const syncHandles = () => {
      const imgRect = sourceImg.getBoundingClientRect();
      const stageRect = cornerStage.getBoundingClientRect();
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
      const focusIdx = activeCornerIdx ?? 0;
      const focusPt = corners[focusIdx] || corners[0];
      drawLoupe(focusPt.x, focusPt.y);
    };

    const applyAutoSuggestion = ({ notify = false } = {}) => {
      if (!sourceImg.src || !sourceImg.naturalWidth) return;
      const suggestion = suggestDocumentCorners(sourceImg);
      corners = suggestion.corners;
      autoDetected = suggestion.autoDetected;
      syncHandles();
      if (notify) {
        showToast(i18n.t('memory.scanAutoDetectedToast'));
      }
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

    cornerStage.addEventListener('pointermove', updateCornerFromPointer);
    const releaseDrag = () => {
      activeCornerIdx = null;
    };
    cornerStage.addEventListener('pointerup', releaseDrag);
    cornerStage.addEventListener('pointercancel', releaseDrag);

    const previewImg = el('img', { className: 'detail-image hidden', alt: '' });
    const scanStatus = el('span', { className: 'recorder-status', text: '' });
    const titleInput = el('input', { type: 'text', placeholder: i18n.t('memory.titlePlaceholder') });
    const noteInput = el('textarea', { placeholder: i18n.t('memory.bodyPlaceholder') });

    const refreshVisualPreview = async () => {
      if (!sourceImg.src || !sourceImg.naturalWidth) return;
      const token = ++renderToken;
      scanStatus.textContent = i18n.t('memory.scanUpdating');
      try {
        const blob = await renderScannedDocumentBlob(sourceImg, {
          corners,
          filter: selectedFilter
        });
        if (token !== renderToken) return;
        scannedBlob = blob;
        previewImg.src = URL.createObjectURL(scannedBlob);
        previewImg.classList.remove('hidden');
        scanStatus.textContent = i18n.t('memory.scanReady');
      } catch (err) {
        if (token === renderToken) handleError(err, showToast);
      }
    };

    const filterButtons = [
      { id: SCAN_FILTERS.DOCUMENT, label: i18n.t('memory.scanFilter.document') },
      { id: SCAN_FILTERS.BW, label: i18n.t('memory.scanFilter.bw') },
      { id: SCAN_FILTERS.GRAYSCALE, label: i18n.t('memory.scanFilter.grayscale') }
    ].map((item) => {
      const btn = el('button', {
        type: 'button',
        className: `filter-pill ${item.id === selectedFilter ? 'active' : ''}`,
        text: item.label,
        onClick: async () => {
          selectedFilter = item.id;
          filterButtons.forEach((b) => b.el.classList.toggle('active', b.id === selectedFilter));
          await refreshVisualPreview();
        }
      });
      return { id: item.id, el: btn };
    });

    const step1Box = el('div', { className: 'choice-stack' }, [
      el('button', {
        type: 'button',
        className: 'choice-btn',
        onClick: () => cameraInput.click()
      }, [
        el('strong', { text: i18n.t('memory.scanTakePhoto') }),
        el('small', { text: i18n.t('memory.cameraHint') })
      ]),
      el('button', {
        type: 'button',
        className: 'choice-btn',
        onClick: () => libraryInput.click()
      }, [
        el('strong', { text: i18n.t('memory.scanFromLibrary') }),
        el('small', { text: i18n.t('memory.photosHint') })
      ])
    ]);

    const step2Box = el('div', { className: 'hidden' }, [
      el('p', { className: 'settings-note', text: i18n.t('memory.scanCornersHint') }),
      loupeHeader,
      cornerStage,
      el('div', { className: 'scanner-toolbar' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanAutoDetect'),
          onClick: () => applyAutoSuggestion({ notify: true })
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanResetCorners'),
          onClick: () => {
            corners = defaultQuadCorners();
            autoDetected = false;
            syncHandles();
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanRotate'),
          onClick: () => {
            corners = rotateQuadCorners90(corners);
            syncHandles();
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanChangePhoto'),
          onClick: () => {
            step = 'source';
            updateStepUI();
          }
        })
      ]),
      el('div', { className: 'btn-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: i18n.t('memory.scanToVisualStep'),
          onClick: async () => {
            step = 'visual';
            updateStepUI();
            await refreshVisualPreview();
          }
        })
      ])
    ]);

    const step3Box = el('div', { className: 'hidden' }, [
      el('div', { className: 'field' }, [
        el('label', { text: i18n.t('memory.scanFilterLabel') }),
        el('div', { className: 'filter-pills' }, filterButtons.map((b) => b.el))
      ]),
      el('div', { className: 'scanner-preview-box' }, [
        el('div', { className: 'recorder-row' }, [
          el('strong', { text: i18n.t('memory.scanPreviewTitle') }),
          scanStatus
        ]),
        previewImg
      ]),
      el('div', { className: 'scanner-toolbar' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanEditAngles'),
          onClick: () => {
            step = 'corners';
            updateStepUI();
            requestAnimationFrame(syncHandles);
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary',
          text: i18n.t('memory.scanChangePhoto'),
          onClick: () => {
            step = 'source';
            updateStepUI();
          }
        })
      ]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.titleLabel') }), titleInput]),
      el('div', { className: 'field' }, [el('label', { text: i18n.t('memory.bodyLabel') }), noteInput]),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-secondary', text: i18n.t('common.cancel'), onClick: close }),
        el('button', { type: 'submit', className: 'btn btn-primary', text: i18n.t('memory.save') })
      ])
    ]);

    const stepBannerLabel = el('span', { text: i18n.t('memory.scanStep1Title') });

    function updateStepUI() {
      step1Box.classList.toggle('hidden', step !== 'source');
      step2Box.classList.toggle('hidden', step !== 'corners');
      step3Box.classList.toggle('hidden', step !== 'visual');
      if (step === 'source') stepBannerLabel.textContent = i18n.t('memory.scanStep1Title');
      else if (step === 'corners') stepBannerLabel.textContent = i18n.t('memory.scanStep2Title');
      else stepBannerLabel.textContent = i18n.t('memory.scanStep3Title');
    }

    const handlePickedFile = (file) => {
      if (!file) return;
      corners = defaultQuadCorners();
      autoDetected = false;
      scannedBlob = null;
      previewImg.classList.add('hidden');
      scanStatus.textContent = '';
      sourceImg.onload = () => {
        step = 'corners';
        updateStepUI();
        requestAnimationFrame(() => {
          applyAutoSuggestion({ notify: false });
          syncHandles();
        });
      };
      sourceImg.src = URL.createObjectURL(file);
    };

    cameraInput.addEventListener('change', () => handlePickedFile(cameraInput.files?.[0]));
    libraryInput.addEventListener('change', () => handlePickedFile(libraryInput.files?.[0]));

    const form = el('form', {
      className: 'sheet',
      onSubmit: async (e) => {
        e.preventDefault();
        if (!sourceImg.src) {
          showToast(i18n.t('memory.scanRequired'));
          return;
        }
        try {
          if (!scannedBlob) {
            await refreshVisualPreview();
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
            scanMeta: { filter: selectedFilter, corners, autoDetected }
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
      el('div', { className: 'scanner-step-banner' }, [stepBannerLabel]),
      cameraInput,
      libraryInput,
      step1Box,
      step2Box,
      step3Box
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

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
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
