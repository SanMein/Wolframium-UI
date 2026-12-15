// Сценарий визуальной регрессии для разрешений 1440px и 390px
export const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 }
];

export const PROFILE_MATRIX = [
  "wolframium:dark",
  "wolframium:light",
  "uranium:dark",
  "uranium:light",
  "aurum:dark",
  "aurum:light",
  "argentum:dark",
  "argentum:light",
  "cuprum:dark",
  "cuprum:light"
];

console.log(`Матрица визуального контроля: ${VIEWPORTS.length} разрешения × ${PROFILE_MATRIX.length} профилей = ${VIEWPORTS.length * PROFILE_MATRIX.length} состояний.`);
