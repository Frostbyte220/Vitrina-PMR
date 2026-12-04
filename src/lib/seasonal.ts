/**
 * Возвращает true, если активен временный новогодний дизайн (с 1 декабря по 5 января включительно).
 */
export function isNewYearThemeActive(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 0 = январь, 11 = декабрь
  const day = now.getDate();
  return month === 11 || (month === 0 && day <= 5);
}
