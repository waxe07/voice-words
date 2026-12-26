import julia from '../assets/julia.webp';

export const IMAGES: Record<string, string> = { julia };
export const HEIGHTS: Record<string, number> = {};

export function avatar(id: string, size: number) {
  const node = document.createElement('div');
  node.className = 'avatar';
  node.style.cssText = `width:${size}px;height:${size}px;background-image:url(${IMAGES[id]})`;
  return node;
}
