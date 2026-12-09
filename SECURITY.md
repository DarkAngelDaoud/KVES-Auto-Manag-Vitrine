# Politique de sécurité · KVES-Auto-Manag-Vitrine

© KVES

## Signaler une faille
Sur GitHub : onglet **Security** du dépôt > **Report a vulnerability** (signalement privé). Merci de ne pas publier la faille avant sa correction, et de préciser la page concernée, le navigateur et les étapes pour la reproduire.

## Ce qui protège ce dépôt
- Politique de sécurité de contenu (CSP) stricte : seuls les scripts du site et le compteur GoatCounter sont autorisés sur la vitrine, et aucun script externe sur le tableau de bord.
- Statistiques publiées uniquement sous forme chiffrée (`data.json`) ; la phrase secrète et la clé GoatCounter restent dans les secrets GitHub, jamais dans le code.
- Analyse CodeQL à chaque modification et chaque semaine, mises à jour des actions GitHub suivies par Dependabot, détection des secrets et protection à l'envoi activées.

## Limites connues
- Les versions de `data.json` antérieures au chiffrement (8 et 9 décembre 2026) restent lisibles dans l'historique git.
- Une phrase secrète « mémorisée » sur un appareil est conservée dans le stockage local de ce navigateur : n'utilise cette option que sur ton propre téléphone ou ordinateur.
