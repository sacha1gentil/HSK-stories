# Histoires HSK 2 — Lecteur interactif (Chinois / Français)

Application web hors ligne (sans serveur ni dépendances externes) pour lire des histoires en mandarin de niveau **HSK 2** (vocabulaire HSK 1–2 avec 5 % de mots HSK 3 selon les listes HSK 3.0).

---

## Ouvrir l'application

Double-cliquez simplement sur **`index.html`** pour l'ouvrir dans votre navigateur (Chrome, Edge, Firefox…).
Aucune connexion internet ni serveur local n'est nécessaire : les données sont chargées via `stories-data.js`.

### Fonctionnalités principales
- **Page de garde avec icônes** : chaque histoire possède son icône thématique et sa couleur d'accent, avec filtres (*Toutes*, *À lire*, *Lues*, *Favoris*) et barre de recherche (par titre FR/ZH/pinyin ou mot HSK 3).
- **Lecteur interactif mot par mot** :
  - Cliquez sur n'importe quel mot pour afficher son **pinyin**, sa **traduction contextuelle en français**, son **niveau HSK**, écouter sa prononciation (`🔊 Écouter`) ou lancer la lecture de l'histoire à partir de ce mot (`▶ Lire d'ici`).
  - Modes d'affichage du pinyin : **Tout**, **HSK 3 uniquement**, ou **Masqué** (raccourci clavier `P`).
  - **Couleurs HSK** pour repérer d'un coup d'œil les mots HSK 2 et les 5 % de mots HSK 3.
  - **Traduction française complète** dépliable (raccourci clavier `T`).
  - **Lecture audio synchronisée (hors ligne)** : voix neurale mandarin (`zh-CN-XiaoxiaoNeural`, fichiers `.mp3` dans `audio/`) avec surlignage **mot à mot** et par phrase en temps réel, défilement automatique (**Suivre**), barre de progression interactive, boutons `-5s` / `+5s`, réglage de vitesse (`0.7×`, `0.85×`, `1.0×`, `1.15×`) et raccourci `Espace` pour Lecture / Pause.
  - **Mes mots** : enregistrez des mots en cours de lecture, filtrez-les par niveau HSK et exportez votre liste en JSON.

---

## Ajouter de nouvelles histoires facilement

### Option 1 : Ajout permanent dans le projet (recommandé)
1. Créez un nouveau fichier dans `stories/` (par exemple `stories/story_11.json`) en vous inspirant de [`stories/_template.json`](stories/_template.json).
   - Chiffres et champs requis : `id`, `icon`, `accent`, `title` (`zh`, `pinyin`, `fr`), `translation_fr`, `words`.
   - Vous n'avez pas besoin de calculer `full_text_zh`, `estimated_duration_minutes` ni `stats` : le script s'en charge automatiquement.
2. *(Optionnel mais recommandé pour la voix synchronisée)* Générez le fichier MP3 et les horodatages mot-à-mot (`edge-tts` requis) :
   ```pwsh
   python scripts/generate-audio.py --story 11
   ```
3. Exécutez la commande de validation et de génération :
   ```pwsh
   pwsh -File scripts/build-stories.ps1
   ```
   *(Ajoutez `-StrictGates` si vous souhaitez imposer strictement 450–560 caractères et 4,5 %–5,5 % de mots HSK 3.)*
4. Rechargez `index.html` dans votre navigateur : la nouvelle histoire (et son audio synchronisé) apparaît immédiatement sur la page de garde !

### Option 2 : Import rapide depuis l'interface
Cliquez sur **« Importer (.json) »** en haut à droite de l'application pour charger un fichier JSON d'histoire directement dans le navigateur (stocké dans `localStorage`).

---

## Icônes disponibles (`"icon"`)

Vous pouvez indiquer l'un des identifiants d'icônes SVG intégrés suivants (ou directement un emoji comme `"🚲"` ou `"🍜"`) :

`market`, `train`, `rain`, `house`, `gift`, `book`, `park`, `phone-off`, `coffee`, `mountain`, `food`, `music`, `plane`, `school`, `family`, `sport`, `city`, `clock`, `heart`, `sun`, `bike`, `star`
