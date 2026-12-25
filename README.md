<p align="center"><img src="img/banniere.svg" alt="Auto Manag KVES : la paperasse d'auto-entrepreneur, simplifiée" width="100%"></p>

# Auto Manag KVES · page vitrine

Page de présentation de **Auto Manag KVES**, publiée avec GitHub Pages. Le code de l'application est dans un autre dépôt.

<p align="center"><a href="https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/"><img src="img/apercu.jpg" alt="Aperçu de la vitrine Auto Manag KVES" width="720"></a></p>

<p align="center"><a href="https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/"><b>▶ Voir la vitrine</b></a> · <a href="https://auto-manag-kves.github.io/Auto-Manag-KVES/"><b>Ouvrir l'application</b></a> · <a href="https://github.com/DarkAngelDaoud/Auto-Manag-KVES">Code de l'application</a></p>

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
| `.github/workflows/statistiques.yml` | Met à jour `data.json` plusieurs fois par jour depuis GoatCounter |
| `.github/workflows/codeql.yml` | Analyse de sécurité automatique du code |

## Statistiques de visites

Le compteur GoatCounter ne dépose aucun cookie et ne stocke pas d'adresse IP en clair. Le workflow récupère les chiffres, les chiffre (PBKDF2-SHA256 600 000 itérations, puis AES-256-GCM) et n'enregistre que la version chiffrée : le dépôt reste public sans exposer les chiffres.

Deux secrets sont nécessaires dans **Settings > Secrets and variables > Actions** :

- `GOATCOUNTER_TOKEN` : clé d'API GoatCounter (lecture des statistiques) ;
- `STATS_PASSPHRASE` : phrase secrète d'au moins 12 caractères, la même que celle à taper dans le tableau de bord.

Le suivi par canal se fait en ajoutant `?ref=NOM` à l'adresse (voir `LISEZ-MOI.txt`).

## Les applications KVES

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/"><img src="https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/img/apercu.jpg" alt="Aperçu de Auto Manag KVES" width="100%"></a>
      <p><b>Auto Manag KVES</b><br>Factures PDF, plafond et déclarations de l'auto-entrepreneur marocain.</p>
      <p><a href="https://auto-manag-kves.github.io/Auto-Manag-KVES/"><b>▶ Ouvrir</b></a> · <a href="https://darkangeldaoud.github.io/KVES-Auto-Manag-Vitrine/">Vitrine</a> · <a href="https://github.com/DarkAngelDaoud/Auto-Manag-KVES">Code</a></p>
    </td>
    <td width="33%" valign="top">
      <a href="https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/"><img src="https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/img/apercu.jpg" alt="Aperçu de Coach-Mass KVES" width="100%"></a>
      <p><b>Coach-Mass KVES</b><br>Séances guidées à la voix, repas et suivi, à la maison et sans matériel.</p>
      <p><a href="https://coach-mass-kves.github.io/Coach-Mass-KVES/"><b>▶ Ouvrir</b></a> · <a href="https://darkangeldaoud.github.io/KVES-Coach-Mass-Vitrine/">Vitrine</a> · <a href="https://github.com/DarkAngelDaoud/Coach-Mass-KVES">Code</a></p>
    </td>
    <td width="33%" valign="top">
      <a href="https://darkangeldaoud.github.io/badgequest-offline/"><img src="https://darkangeldaoud.github.io/badgequest-offline/docs/apercu.jpg" alt="Aperçu de BadgeQuest Offline" width="100%"></a>
      <p><b>BadgeQuest Offline</b><br>Quêtes, chrono et suivi pour gagner les badges GitHub honnêtement.</p>
      <p><a href="https://darkangeldaoud.github.io/badgequest-offline/"><b>▶ Ouvrir</b></a> · <a href="https://github.com/DarkAngelDaoud/badgequest-offline">Code</a></p>
    </td>
  </tr>
</table>

<p align="center">Toutes les présentations : <a href="https://github.com/DarkAngelDaoud">profil KVES Services &amp; Tech</a></p>

## Sécurité et licence

Voir [SECURITY.md](SECURITY.md) pour signaler un problème. Code, textes, images et logos : © KVES Services & Tech, tous droits réservés (voir [LICENSE](LICENSE)).
