export const trackById = <T extends { id: number }>(_: number, item: T): number => item.id;

export const trackByIndex = (index: number): number => index;

export const trackByCartItemId = (_: number, item: { id: number }): number => item.id;

export const trackByBrandId = (_: number, brand: { id: number }): number => brand.id;
