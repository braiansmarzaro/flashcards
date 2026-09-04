import { correction, word } from "./card-factory";

export const b1Cards = [
  word("B1", 1, "enjeu", "Ce que l'on peut gagner ou perdre dans une situation."),
  word("B1", 2, "démarche", "Manière organisée d'agir pour atteindre un objectif."),
  word("B1", 3, "améliorer", "Rendre quelque chose meilleur ou plus satisfaisant."),
  word("B1", 4, "vraisemblable", "Qui paraît pouvoir être vrai."),
  word("B1", 5, "mener", "Diriger une action ou la conduire jusqu'à son terme."),
  word("B1", 6, "aperçu", "Vue rapide ou connaissance partielle de quelque chose."),
  word("B1", 7, "bouleverser", "Changer profondément une situation ou troubler fortement quelqu'un."),
  word("B1", 8, "néanmoins", "Malgré ce qui vient d'être dit."),
  correction("B1", 9, "Si j'aurais le temps, je viendrais.", "Si j'avais le temps, je viendrais.", "Après « si » dans cette hypothèse, on emploie l'imparfait, puis le conditionnel dans la conséquence."),
  correction("B1", 10, "Malgré qu'il est tard, nous continuons.", "Bien qu'il soit tard, nous continuons.", "« Bien que » introduit ici la concession et demande le subjonctif."),
];