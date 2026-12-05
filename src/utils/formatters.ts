export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

export function formatPackageLabel(unit?: string, packageSize?: string): string {
  return [unit, packageSize].filter(Boolean).join(' ');
}
