# Créer une extension sans rendre le site générique

La création mécanique est simple ; la partie exigeante reste la compréhension du site.
Le générateur prépare le contrat Endless Sea sans prétendre deviner les routes,
sélecteurs, API, saisons ou lecteurs.

```bash
python3 tools/create_extension.py \
  --name "Mon Site" \
  --base "https://example.org" \
  --lang fr \
  --types MOVIE,SERIES \
  --search HTML
```

Pour une recherche particulière telle que celle de Beeg :

```bash
python3 tools/create_extension.py \
  --name "Mon Site" \
  --base "https://example.org" \
  --search WEBSOCKET
```

Le brouillon est créé dans `drafts/<site>/` avec :

- manifeste minimal ;
- cinq fonctions obligatoires ;
- réglage de domaine ;
- profil du site et liste de validation ;
- permission WebSocket seulement si elle est demandée.

## Promotion

Un brouillon n'est jamais ajouté automatiquement à `index.json`. Il faut d'abord :

1. reproduire les catalogues réels du site ;
2. reproduire sa recherche réelle (HTML, API ou WebSocket) ;
3. écrire son parseur de fiche spécifique ;
4. vérifier saisons et épisodes ;
5. résoudre au moins un lecteur réel ;
6. déclarer les hôtes secondaires ;
7. vérifier les réglages de personnalisation ;
8. passer la validation et les tests dans l'application.

Pour une source qui expose de nombreuses rubriques, ajouter de préférence un réglage
`MULTI_LIST` nommé `hidden_catalogs`. `categories()` doit alors retirer les titres
sélectionnés sans modifier leurs clés ni fabriquer de routes. L'audit
`node tools/audit_catalogs.js` indique quelles extensions proposent déjà ce réglage.

Le générateur réduit les erreurs de structure, mais ne remplace jamais l'analyse du site.
