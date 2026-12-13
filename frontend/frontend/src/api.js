// Gateway root. Every call goes through the API Gateway.
export const API_ROOT = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

/** Product pictures are stored as "/api/products/images/x.png" (served via the gateway) or a full https link. */
export function imageSrc(url) {
  if (!url) return null;
  return url.startsWith("/") ? `${API_ROOT}${url}` : url;
}

/** All pictures of a product in display order. Falls back to the single imageUrl for products without a gallery. */
export function galleryOf(product) {
  if (product?.images?.length) return product.images;
  return product?.imageUrl ? [product.imageUrl] : [];
}

/** fetch wrapper: returns parsed JSON (or null), throws Error(message) with a readable message. */
export async function api(path, options = {}) {
  const isForm = options.body instanceof FormData;
  let res;
  try {
    res = await fetch(`${API_ROOT}${path}`, {
      ...options,
      // For file uploads the browser must set the multipart boundary itself
      headers: isForm ? { ...options.headers } : { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new Error(`Cannot reach the server at ${API_ROOT}. Is the API Gateway (port 8080) running?`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data;
}

export const rupees = (n) =>
  `₹${Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
