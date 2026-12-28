# Contrat des adaptateurs propres à chaque site

Deux sites ne partagent pas automatiquement leur catalogue, leur fiche, leurs
saisons ou leurs lecteurs. Une extension stable doit donc posséder son propre
adaptateur et non recevoir seulement un domaine injecté dans un moteur générique.

## Minimum exigé pour la branche stable

- au moins deux catalogues utiles et propres au site ;
- pagination et recherche adaptées à ses vraies routes ;
- extraction distincte du titre, synopsis, affiche, genres, année et statut ;
- saisons, langues et épisodes selon le modèle réel du site ;
- lecteurs et en-têtes HTTP propres à chaque hébergeur ;
- fonctions `categories`, `getMainPage`, `search`, `load` et `loadLinks` ;
- parseur de fiche non dupliqué entre deux extensions ;
- test syntaxique, index, taille et SHA-256 en CI.

Une fonction générique peut fournir les primitives HTTP, HTML, JSON, chiffrement
ou résolution d'hébergeurs. Elle ne doit jamais inventer la structure métier d'un
site ni masquer une liste vide comme un succès.

## Cycle de maintenance

1. vérifier les extensions stables dans l'application ;
2. corriger le moteur natif si un besoin sain manque ;
3. réparer une petite série d'extensions expérimentales avec des adaptateurs
   spécifiques ;
4. promouvoir uniquement après catalogue, recherche, fiche et lecture réels ;
5. recommencer.
