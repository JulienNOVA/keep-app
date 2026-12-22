# KEEP — Development Status

- **Version:** `2.4.0-alpha.1` (Slice V2.4 — Document chooser: Import a document vs Scan a document with 4-corner perspective warp & scan filters)
- **Completed:**
  - Single "Photo" capture button opening a choice between "Prendre une photo" and "Charger à partir de la photothèque"
  - Single "Document" capture button opening a choice between "Importer un document" and "Scanner un document"
  - Document scanner with camera capture, draggable 4 corners + perspective homography correction, rotation/reset, and scan-specific filters (document scan, high-contrast B&W, grayscale)
  - Direct microphone recording (`MediaRecorder`) in the Audio capture flow and local JSON backup/restore (`BackupService`) in Settings
- **Next steps:** AI enrichment pipeline on top of `AIProcessingService`.
