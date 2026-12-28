# Résultats de recherche qui ne sont pas des fiches

Certains moteurs de sites renvoient d'abord une taxonomie : chaîne, genre,
interprète ou studio. Une extension ne doit pas présenter ces éléments comme
des films et ne doit pas envoyer leur URL à `load()`.

Un résultat JavaScript peut déclarer :

```js
{
  id: "tag:example",
  url: "https://example.org/tag/example",
  title: "Example",
  type: "MOVIE",
  resultKind: "PERFORMER",
  actionQuery: "tag:example"
}
```

Valeurs de `resultKind` : `MEDIA`, `CHANNEL`, `GENRE`, `PERFORMER`, `STUDIO`.
`MEDIA` reste la valeur par défaut, donc les extensions existantes ne changent
pas de comportement.

Pour une facette, `actionQuery` est une valeur opaque et bornée. Lorsque
l'utilisateur choisit le résultat, l'application la renvoie uniquement à la
même extension. La fonction `search()` doit alors reconnaître cette valeur et
rendre les vraies fiches du catalogue filtré.

Exemple :

```js
async function search(query, page) {
  if (query.startsWith("tag:")) {
    return videosForTag(query.slice(4), page);
  }
  return searchNativeTaxonomy(query);
}
```

Ne pas utiliser une facette sans `actionQuery`. L'application la rabaisse en
résultat média afin qu'un script incomplet ne puisse créer une navigation
bloquée.
