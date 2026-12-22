# KEEP (Vertical Slice 1)

## Tester sur votre PC

1. Extrayez l'archive ZIP.
2. Ouvrez un terminal dans le dossier extrait et lancez un serveur local (nécessaire pour les modules ES et le Service Worker) :
   ```bash
   npx http-server . -p 8080 -c-1
   ```
   *(ou avec Python : `python3 -m http.server 8080`)*
3. Ouvrez `http://localhost:8080` dans votre navigateur.
4. Pour lancer les tests unitaires :
   ```bash
   node --test tests/unit/*.test.mjs
   ```
