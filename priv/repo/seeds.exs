# Exercise catalog. Idempotent: running it again updates the translations.
# Muscle groups and equipment are stable codes, translated by clients.
alias Swooll.Repo
alias Swooll.Training.Exercise

for {slug, muscle_group, equipment, en, pt, es} <- [
      {"bench-press", "chest", "barbell", "Bench press", "Supino reto", "Press de banca"},
      {"incline-dumbbell-press", "chest", "dumbbell", "Incline dumbbell press",
       "Supino inclinado com halteres", "Press inclinado con mancuernas"},
      {"machine-fly", "chest", "machine", "Machine fly", "Crucifixo na máquina",
       "Aperturas en máquina"},
      {"cable-crossover", "chest", "cable", "Cable crossover", "Crossover", "Cruce de poleas"},
      {"dips", "chest", "bodyweight", "Dips", "Paralelas", "Fondos en paralelas"},
      {"pull-up", "back", "bodyweight", "Pull-up", "Barra fixa", "Dominadas"},
      {"lat-pulldown", "back", "cable", "Lat pulldown", "Puxada frontal", "Jalón al pecho"},
      {"barbell-row", "back", "barbell", "Barbell row", "Remada curvada", "Remo con barra"},
      {"seated-cable-row", "back", "cable", "Seated cable row", "Remada baixa",
       "Remo sentado en polea"},
      {"deadlift", "back", "barbell", "Deadlift", "Levantamento terra", "Peso muerto"},
      {"back-squat", "legs", "barbell", "Back squat", "Agachamento livre",
       "Sentadilla con barra"},
      {"leg-press", "legs", "machine", "Leg press", "Leg press", "Prensa de piernas"},
      {"leg-extension", "legs", "machine", "Leg extension", "Cadeira extensora",
       "Extensión de piernas"},
      {"lying-leg-curl", "legs", "machine", "Lying leg curl", "Mesa flexora",
       "Curl femoral tumbado"},
      {"stiff-leg-deadlift", "legs", "barbell", "Stiff-leg deadlift", "Stiff",
       "Peso muerto con piernas rígidas"},
      {"standing-calf-raise", "legs", "machine", "Standing calf raise", "Panturrilha em pé",
       "Elevación de talones de pie"},
      {"hip-thrust", "glutes", "barbell", "Hip thrust", "Elevação pélvica", "Empuje de cadera"},
      {"bulgarian-split-squat", "glutes", "dumbbell", "Bulgarian split squat",
       "Agachamento búlgaro", "Sentadilla búlgara"},
      {"overhead-press", "shoulders", "barbell", "Overhead press", "Desenvolvimento militar",
       "Press militar"},
      {"lateral-raise", "shoulders", "dumbbell", "Lateral raise", "Elevação lateral",
       "Elevaciones laterales"},
      {"face-pull", "shoulders", "cable", "Face pull", "Face pull", "Face pull"},
      {"barbell-curl", "biceps", "barbell", "Barbell curl", "Rosca direta", "Curl con barra"},
      {"hammer-curl", "biceps", "dumbbell", "Hammer curl", "Rosca martelo", "Curl martillo"},
      {"triceps-rope-pushdown", "triceps", "cable", "Triceps rope pushdown", "Tríceps corda",
       "Extensión de tríceps con cuerda"},
      {"skull-crusher", "triceps", "barbell", "Skull crusher", "Tríceps testa", "Press francés"},
      {"lying-leg-raise", "abs", "bodyweight", "Lying leg raise", "Abdominal infra",
       "Elevación de piernas tumbado"},
      {"plank", "abs", "bodyweight", "Plank", "Prancha", "Plancha"}
    ] do
  Repo.insert!(
    %Exercise{
      slug: slug,
      muscle_group: muscle_group,
      equipment: equipment,
      names: %{"en" => en, "pt-BR" => pt, "es" => es}
    },
    on_conflict: {:replace, [:names, :muscle_group, :equipment]},
    conflict_target: :slug
  )
end
