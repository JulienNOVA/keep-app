# KEEP — Development Status

- **Version:** `2.4.2` (Slice V2.4.2 — Network-first SW updates + 3-step document scanner with live preview, 4 corners, visual filter & re-edit)
- **Completed:**
  - Network-first Service Worker (`keep-shell-v2-4-2`) with `cache: 'no-store'`, immediate activation, auto-reload on controller change, and manual "Actualiser / Vérifier la mise à jour" action in Settings
  - 3-step Document Scanner: (1) choose between "Prendre une photo" and "Choisir dans la photothèque", (2) drag the 4 corners directly on the visible preview (+ reset / rotate 90°), (3) live rendered scan preview with scan-specific filters and buttons to edit corners or change/retake photo at any moment
- **Next steps:** AI enrichment pipeline on top of `AIProcessingService`.
