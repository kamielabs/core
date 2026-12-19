# Politique de contribution

Les pull requests publiques ne sont pas acceptées pour le moment.

À ce stade, le projet est encore en phase de stabilisation active et reste maintenu uniquement par son auteur.

Les issues peuvent être utilisées pour échanger, mais les contributions de code sont actuellement fermées.

## Commentaires et marqueurs

Le code de Core utilise quatre marqueurs de commentaire, faits pour être vus en couleur dans l'éditeur (le JSDoc, lui, s'affiche en gris discret) :

- `NOTE:` : un fait utile à connaître ;
- `WARNING:` : un piège ou une conséquence qui ne se voit pas ;
- `TODO:` : un manque connu ;
- `FIX:` : un bug connu.

Règles :

- Un marqueur peut répéter le JSDoc, exprès, pour mettre une information en avant.
- Un marqueur doit être vrai à chaque commit : un changement de code qui le contredit le corrige dans le même commit.
- Un `TODO:` ou un élément « réservé » dit aussi ce qui se passe aujourd'hui et pourquoi ce n'est pas encore utilisé.
- Un marqueur traité est supprimé.
