<p align="center"><img src="img/banniere.svg" alt="Auto Manag KVES : la paperasse d'auto-entrepreneur, simplifiée" width="100%"></p>

# Auto Manag KVES · page vitrine

Page de présentation de **Auto Manag KVES**, publiée avec GitHub Pages : <https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/>

L'application elle-même est dans le dépôt [Auto-Manag-KVES](https://github.com/DarkAngelDaoud/Auto-Manag-KVES) et s'utilise ici : <https://auto-manag-kves.github.io/Auto-Manag-KVES/>

## Contenu

| Fichier | Rôle |
|---|---|
| `index.html`, `style.css`, `anim.js` | La page vitrine |
| `img/`, `video/` | Captures, logos et vidéo de présentation |
| `video/mode-emploi/`, `videos.js` | Galerie de vidéos verticales (FR / arabe), au même format que la vitrine Coach-Mass |
| `outils/preparer-video.sh` | Convertit une nouvelle vidéo au format de la galerie (720×1280, vignette 540×960) |
| `sitemap.xml` | Plan du site pour les moteurs de recherche |
| `tableau-de-bord.html`, `tdb.js`, `tdb.css` | Tableau de bord des visites, **protégé par une phrase secrète** |
| `data.json` | Statistiques de visites **chiffrées** (illisibles sans la phrase secrète) |
| `.github/workflows/statistiques.yml` | Met à jour `data.json` toutes les 6 heures depuis GoatCounter |
| `.github/workflows/codeql.yml` | Analyse de sécurité automatique du code |

## Statistiques de visites

Le compteur GoatCounter ne dépose aucun cookie et ne stocke pas d'adresse IP en clair. Le workflow récupère les chiffres, les chiffre (PBKDF2-SHA256 600 000 itérations, puis AES-256-GCM) et n'enregistre que la version chiffrée : le dépôt reste public sans exposer les chiffres.

Deux secrets sont nécessaires dans **Settings > Secrets and variables > Actions** :

- `GOATCOUNTER_TOKEN` : clé d'API GoatCounter (lecture des statistiques) ;
- `STATS_PASSPHRASE` : phrase secrète d'au moins 12 caractères, la même que celle à taper dans le tableau de bord.

Le suivi par canal se fait en ajoutant `?ref=NOM` à l'adresse (voir `LISEZ-MOI.txt`).

## Sécurité et licence

Voir [SECURITY.md](SECURITY.md) pour signaler un problème. Code, textes, images et logos : © KVES Services & Tech, tous droits réservés (voir [LICENSE](LICENSE)).
