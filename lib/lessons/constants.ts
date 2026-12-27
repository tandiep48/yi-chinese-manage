export const LESSON_CONSTANTS = {
  // Each color is the measured background of that level's cover image
  // (hsk_images/hsk<n>.png), so the artwork blends into its card. lessonColor is the
  // same for the level's lesson pictures (the median over lesson_images/H<n>/).
  // On a dark color the banner text is white.
  HSK_LEVELS: [
    { key: "HSK1", level: 1, label: "HSK 1", color: "#cfcfcf", lessonColor: "#cfcfce" },
    { key: "HSK2", level: 2, label: "HSK 2", color: "#b8e9c4", lessonColor: "#b7ecc5" },
    { key: "HSK3", level: 3, label: "HSK 3", color: "#83cee7", lessonColor: "#86d5f2" },
    { key: "HSK4", level: 4, label: "HSK 4", color: "#f6c960", lessonColor: "#f7c757" },
    { key: "HSK5", level: 5, label: "HSK 5", color: "#fdad57", lessonColor: "#fcad57" },
    { key: "HSK6", level: 6, label: "HSK 6", color: "#e75048", lessonColor: "#ed564c" },
    { key: "HSK7", level: 7, label: "HSK 7", color: "#9761bc", lessonColor: "#9162b8", dark: true },
    { key: "HSK8", level: 8, label: "HSK 8", color: "#3f57a5", lessonColor: "#3f56a1", dark: true },
    { key: "HSK9", level: 9, label: "HSK 9", color: "#8a2f49", lessonColor: "#872f48", dark: true },
  ],
  LESSONS_PER_LEVEL: 8,
  PARTS_PER_LESSON: 3,
  // Sentences drawn at random for one translation drill.
  TRANSLATION_DECK_SIZE: 15
};
