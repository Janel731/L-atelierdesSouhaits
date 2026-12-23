# L'Atelier des Souhaits

**L'Atelier des Souhaits** est une expérience web 3D interactive sur le thème de Noël. Plongé dans un salon contemporain chaleureux, l'utilisateur peut décorer un sapin (*Abies Nordmanniana*), ajuster la lumière et l'ambiance hivernale, explorer l'atelier en mode histoire et exporter une carte postale personnalisée en compagnie de **Luma**, un petit compagnon interactif.

---

## Fonctionnalités

- **Personnalisation du sapin en 3D** :
  - Placement interactif d'ornements directement sur les branches (jusqu'à 16 emplacements).
  - Deux collections disponibles :
    - **Velours & Or** : Nœud velours, Or satiné, Rouge profond, Goutte laiton.
    - **Champagne & Givre** : Porcelaine, Champagne, Nœud ivoire, Flocon givré.
  - Ruban décoratif activable, décoration automatique, annulation de la dernière pièce et réinitialisation.
- **Lumière & Ambiance** :
  - Transition entre les modes **Jour** et **Veillée / Soirée** (éclairage du salon, bougies, halo du sapin).
  - Guirlande lumineuse avec 3 palettes (*Or Chaud*, *Champagne*, *Ambre Feu*) et animation lumineuse.
  - Effets de neige derrière la fenêtre (*Calme*, *Neige douce*, *Bourrasque*).
- **Parcours guidé & Mode Histoire** :
  - **Atelier guidé** en 4 étapes : *Ornements*, *Lumière*, *Neige*, *Carte*.
  - **Mode Histoire** en 3 chapitres (*L'Arbre*, *Les Matières*, *La Veillée*) avec travellings de caméra.
- **Compagnon Luma** :
  - Avatar interactif (`open-bot-avatar`) qui suit le curseur du regard, change d'expression selon les actions et affiche des conseils contextuels.
- **Export en carte postale** :
  - Saisie d'un message de vœux (45 caractères max) et téléchargement de la scène 3D au format PNG.
- **Audio & Responsive** :
  - Carillons générés via la Web Audio API (activables/désactivables).
  - Interface dédiée pour bureau et mobile (`MobileAtelierDock`).

---

## Stack technique

- **Framework** : [React 19](https://react.dev/) + TypeScript
- **Build & Dev** : [Vite](https://vite.dev/)
- **Rendu 3D** : [Three.js](https://threejs.org/) (`OrbitControls`, `RoomEnvironment`)
- **Styles** : [Tailwind CSS v4](https://tailwindcss.com/)
- **Icônes** : [Lucide React](https://lucide.dev/)
- **Compagnon** : `open-bot-avatar`
- **Audio** : Web Audio API native

---

## Installation et lancement

### Prérequis

- [Node.js](https://nodejs.org/) (v20+ recommandé)

### 1. Installer les dépendances

```bash
npm install --legacy-peer-deps
```

> Le drapeau `--legacy-peer-deps` permet d'éviter le conflit de dépendance optionnelle (`peerOptional`) entre `vite` et `esbuild` sous npm. Si vous utilisez [Bun](https://bun.sh/), `bun install` fonctionne directement avec le fichier `bun.lock`.

### 2. Lancer le serveur de développement

```bash
npm run dev
```

L'application est accessible par défaut sur `http://localhost:3000`.

### Scripts disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Démarre le serveur Vite sur le port `3000` (`--host=0.0.0.0`) |
| `npm run build` | Compile le projet pour la production dans `dist/` |
| `npm run preview` | Prévisualise le build de production localement |
| `npm run lint` | Vérifie le typage TypeScript (`tsc --noEmit`) |

---

## Structure du projet

```text
src/
├── audio/
│   └── soundEngine.ts          # Synthèse de carillons via Web Audio API
├── components/
│   ├── CatDialogueBubble.tsx   # Bulle de dialogue et contrôles de Luma
│   ├── FluffyCatCompanion.tsx  # Rendu et animations du compagnon Luma
│   ├── HudOverlay.tsx          # Interface principale (bureau et mobile)
│   ├── IntroOverlay.tsx        # Écran d'introduction
│   ├── MobileAtelierDock.tsx   # Barre d'outils adaptée au mobile
│   ├── SceneCanvas.tsx         # Scène Three.js, caméra et interactions 3D
│   └── WelcomeModal.tsx        # Fenêtre d'accueil
├── scene/
│   ├── atmospherePresets.ts    # Étapes du guide, guirlandes et modes de neige
│   ├── catAnchor.ts            # Projection 3D -> écran de Luma et de sa bulle
│   ├── createAtmosphere.ts     # Effets de neige et guirlande lumineuse
│   ├── createLighting.ts       # Lumières jour/soirée du salon
│   ├── createOrnaments.ts      # Placement et géométrie des ornements
│   ├── createRoom.ts           # Salon contemporain, fenêtre et bougies
│   ├── createTree.ts           # Sapin Abies Nordmanniana 3D
│   ├── lightingPresets.ts      # Préréglages d'éclairage et caméra
│   ├── ornamentCatalog.ts      # Catalogue des collections et ornements
│   ├── storyChapters.ts        # Chapitres du mode histoire et poses caméra
│   └── textures.ts             # Génération de textures procédurales
├── utils/
│   └── exportPostcard.ts       # Génération et téléchargement de la carte postale PNG
├── App.tsx                     # Orchestration de l'état de l'application
└── main.tsx                    # Point d'entrée React
```
