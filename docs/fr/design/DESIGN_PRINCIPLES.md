# 🧠 Principes du core

## 1. Runtime déterministe

Le CLI est entièrement déterministe :

* aucun backtracking
* aucune ambiguïté dans le parsing
* résolution en un seul passage

---

## 2. Trois temps distincts

L’utilisation du core suit trois temps, toujours dans cet ordre :

* **construction** : `CLI.init()` exécute les builders puis assemble le core, de façon synchrone (`CLI.ts`)
* **enregistrement des hooks** : `cli.hooks()` expose l’API d’enregistrement des hooks
* **exécution** : `cli.run()` initialise les composants, déroule les phases du runtime, puis exécute l’action

Les hooks sont **enregistrés** au deuxième temps et **exécutés** pendant le troisième, chacun dans sa phase.

Chaque temps possède ses propres règles et limites strictes.

---

## 3. Immutabilité du runtime

* Chaque phase du runtime construit un **draft mutable**, exposé uniquement au hook de cette phase
* Une fois la phase terminée, ses facts sont **figés** et ne peuvent plus être modifiés
* Le runtime final, assemblé à la fin du cycle, est entièrement figé (`80-RuntimeManager.ts`)
* L’état applicatif (`app`) appartient à l’application : le core ne le fige jamais

---

## 4. Explicite plutôt que magique

* Aucun comportement implicite
* Aucune résolution cachée
* Tout est déclaré et prévisible

---

## 5. Extensibilité par conception

* Le core est minimal et strict
* Les comportements sont étendus via les hooks et les tools
* Aucune logique métier n’est codée en dur

---

## 6. Modèle de parsing à token unique

* Une valeur de flag s’écrit dans le même token : `--flag=value`
* Les flags courts acceptent les groupes : `-abc`, `-abf=value`
* Aucun parsing multi-tokens
* Une erreur de parsing ne bloque pas immédiatement : elle est enregistrée comme avertissement, puis le runtime s’arrête avec un message d’usage avant l’exécution de l’action (`ParserHelpers.ts`, `70-ModulesManager.ts`)

---

## 7. Une seule instance par process

* Un seul cycle d’initialisation par module CLI chargé
* Aucune recréation d’instance ni remise à zéro du runtime
* Des exécutions indépendantes utilisent des process indépendants

(`CLI.ts`)

---

## 8. Déclarations fermées

* Settings, modules/actions, flags, events, channels, stages, globals et textes sont déclarés avant la construction du core
* Les dictionnaires et index de déclarations sont figés à l’initialisation
* Aucune déclaration ne peut être ajoutée pendant le runtime
* Les données dynamiques relèvent de l’application (actions et état `app`)

(`CLI.ts`)

---

## 9. Erreurs à deux régimes

* **CoreError** (arrêt immédiat, synchrone) lorsque le système d’events n’est pas utilisable :
  * avant la création de `EventsManager`
  * pendant la construction synchrone (`CLI.init()`)
  * lorsque l’émission d’un event terminal échoue elle-même
* **Event terminal** partout ailleurs : il est levé, puis émis par `CLI.run()`, et le process se termine avec le code de sortie 1

(`CLI.ts`, `lib/helpers/CoreError.ts`, `01-EventsManager.ts`)

---

## Résumé

Le core est conçu pour être :

* prévisible
* extensible
* strictement encadré

Pour les détails d’implémentation, se référer à la documentation des composants.

---
