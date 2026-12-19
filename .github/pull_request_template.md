## Object de la modification

<!-- Résumer le changement et son objectif en quelques lignes. -->

## Suivi

- Issue liée :
- Dépôt / composant concerné :
- Agent ou auteur :
- Relecteur indépendant sollicité :

## Périmètre et risques

- [ ] Le diff reste limité à l'objectif annoncé.
- [ ] Les effets sur les données, le stockage, les PWA et les utilisateurs sont décrits si concernés.
- [ ] Un plan de sauvegarde et de retour arrière est indiqué pour toute modification de données ou de comportement en production.
- [ ] Aucun secret, jeton, mot de passe, clé privée ou donnée personnelle n'est ajouté au dépôt, aux logs ou aux artefacts.

## Vérifications

- [ ] Les tests adaptés au dépôt ont été exécutés; commandes et résultats sont indiqués ci-dessous.
- [ ] Les workflows GitHub Actions pertinents sont terminés avec succès.
- [ ] Les erreurs, tests non exécutés et limites sont explicitement signalés.
- [ ] Les liens, documents et textes affichés ont été vérifiés si concernés.

Résultats / preuves :

## Sécurité, signature et livraison

- [ ] Aucun changement de signature ou de clé n'est effectué par un agent; toute signature requise reste sous le contrôle exclusif du propriétaire.
- [ ] Aucun déploiement, publication, migration ou transfert externe n'est déclenché sans autorisation spécifique.
- [ ] Les dépendances et permissions de workflow restent limitées au strict nécessaire.

## Revue et fusion

- [ ] Les avis indépendants exigés par la procédure applicable ont été demandés et reçus; auteur, relecteurs et commits relus sont identifiés.
- [ ] Les discussions de revue sont résolues et les approbations portent sur le dernier commit.
- [ ] Tous les contrôles obligatoires sont verts.
- [ ] Toute approbation spécifique du propriétaire requise par la procédure est obtenue.

Ne pas considérer une notification comme un accusé de réception, ni une demande de revue comme un avis rendu. Ne pas fusionner tant que les exigences applicables ne sont pas satisfaites.

## Contrôles propres à la vitrine

- [ ] Build / liens / ressources statiques vérifiés.
- [ ] Les workflows de publication ou statistiques ne reçoivent que les permissions nécessaires.
- [ ] Aucun secret GoatCounter ou autre secret n'apparaît dans le diff ou les logs.
