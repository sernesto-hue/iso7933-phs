# ISO 7933 — Indice de sudation requise et PHS

Calculateur scientifique de l'indice de sudation requise (SWreq, la sudation nécessaire pour maintenir l'équilibre thermique) et du modèle de contrainte thermique prévisible (PHS, Predicted Heat Strain) selon les normes ISO 7933:2023 et ISO 7726. L'application permet aussi de générer un programme Python standardisé reprenant ces formules.

*English: Scientific calculator for required sweat rate (SWreq) and the Predicted Heat Strain (PHS) model, following ISO 7933:2023 and ISO 7726.*

## Lancer l'application en local

Prérequis : Node.js.

1. Installer les dépendances : `npm install`
2. Copier `.env.example` vers `.env.local`, puis renseigner `GEMINI_API_KEY` (clé API Gemini, sans la commettre dans Git)
3. Lancer l'application : `npm run dev` (le serveur de développement s'ouvre sur le port 3000)

Construit avec Google AI Studio.

⚠️ Outil pédagogique et d'aide à la révision, pas un dispositif médical ; ne remplace pas le jugement clinique.

Auteur : Dr Ernesto Sanchez-Diez, médecin du travail.
